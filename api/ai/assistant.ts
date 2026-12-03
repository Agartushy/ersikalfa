import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI } from '@google/genai';

type VercelLikeReq = IncomingMessage & {
  body?: unknown;
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function getGeminiApiKey(): string | undefined {
  return (
    process.env.AI_MENTOR_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    undefined
  );
}

async function readRequestBody(req: VercelLikeReq): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      return typeof parsed === 'object' && parsed !== null
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isTransient = /\b(500|502|503|504|ETIMEDOUT|ECONNRESET|unavailable)\b/i.test(
      msg
    );
    if (!isTransient) throw err;
    await new Promise((resolve) => setTimeout(resolve, 600));
    return await fn();
  }
}

export default async function handler(
  req: VercelLikeReq,
  res: ServerResponse
): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    sendJson(res, 405, { error: 'Method not allowed. Use POST /api/ai/assistant.' });
    return;
  }

  const body = await readRequestBody(req);
  const prompt = String(body.prompt || '').trim();
  const mentor = String(body.mentor || 'Monkey D. Luffy').trim();
  const codeContext = String(body.codeContext || '').slice(0, 8000);
  const rawHistory = Array.isArray(body.history) ? body.history : [];

  if (!prompt || prompt.length > 4000) {
    sendJson(res, 400, {
      error: 'Please enter a coding question (max 4000 characters).',
    });
    return;
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    sendJson(res, 503, {
      error:
        'AI Mentor is not configured yet. Add AI_MENTOR_API_KEY (or GEMINI_API_KEY) in environment secrets to enable live Gemini responses.',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = `You are ${mentor}, a senior frontend engineering mentor at Grand Line Academy.
Give accurate, practical, production-grade guidance on HTML5, CSS3, accessibility, responsive layout, and vanilla JavaScript.
Keep a subtle touch of your mentor personality in a brief opening line, then provide crisp, clear technical explanations and clean runnable code blocks. Never invent fake APIs.`;

    const fullMessage = codeContext
      ? `User question:\n${prompt}\n\nCurrent Playground code for context:\n${codeContext}`
      : prompt;

    const chatHistory = rawHistory
      .slice(-10)
      .filter(
        (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
          typeof m === 'object' &&
          m !== null &&
          'role' in m &&
          (m.role === 'user' || m.role === 'assistant') &&
          'text' in m &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .map((m) => ({
        role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
        parts: [{ text: m.text.slice(0, 4000) }],
      }));

    const response = await callGeminiWithRetry(async () => {
      if (chatHistory.length > 0) {
        const chat = ai.chats.create({
          model: 'gemini-4-hydrogen',
          history: chatHistory,
          config: { systemInstruction },
        });
        return await chat.sendMessage({ message: fullMessage });
      }
      return await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: fullMessage,
        config: { systemInstruction },
      });
    });

    sendJson(res, 200, {
      reply: response.text || 'No response generated.',
      mentor,
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Failed to reach AI model.';
    console.error('[api/ai/assistant] Gemini call failed:', rawMsg);
    if (/API_KEY_INVALID|PERMISSION_DENIED|\b400\b|\b403\b/i.test(rawMsg)) {
      sendJson(res, 403, {
        error:
          'Gemini API key was rejected. Verify AI_MENTOR_API_KEY (or GEMINI_API_KEY) in environment secrets.',
      });
      return;
    }
    if (/RESOURCE_EXHAUSTED|\b429\b/i.test(rawMsg)) {
      sendJson(res, 429, {
        error: 'Gemini API rate limit or quota exceeded. Please try again shortly.',
      });
      return;
    }
    sendJson(res, 502, { error: rawMsg });
  }
}
