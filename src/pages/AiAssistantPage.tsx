import { useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { MENTORS } from '../data/curriculum';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mentorName?: string;
}

function FormattedReply({ text }: { text?: string }) {
  const safeText = typeof text === 'string' ? text : String(text ?? '');
  const parts = safeText.split(/(```[\s\S]*?```)/g);
  return (
    <div className="space-y-2">
      {parts.map((part, idx) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const inner = part.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '');
          return (
            <pre
              key={idx}
              className="p-3 rounded-xl bg-[#070510] border border-violet-400/25 text-xs font-mono text-cyan-200 overflow-x-auto"
            >
              <code>{inner}</code>
            </pre>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-wrap leading-relaxed">
            {part}
          </p>
        );
      })}
    </div>
  );
}

export function AiAssistantPage() {
  const [selectedMentor, setSelectedMentor] = useState(MENTORS[0]);
  const [prompt, setPrompt] = useState('');
  const [codeContext, setCodeContext] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      mentorName: MENTORS[0].name,
      text: 'Ask me any question about HTML5 landmarks, CSS Grid/Flexbox, responsive design, forms, or JavaScript debugging. Optionally paste your code snippet on the right for targeted feedback.',
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setError(null);
    setLoading(true);

    try {
      const historyPayload = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await apiFetch<{ reply?: string; mentor?: string }>(
        '/api/ai/assistant',
        {
          method: 'POST',
          body: JSON.stringify({
            prompt: trimmed,
            mentor: selectedMentor.name,
            codeContext,
            history: historyPayload,
          }),
        }
      );
      if (typeof res?.reply !== 'string') {
        throw new Error('AI Assistant returned an unexpected response.');
      }
      const replyText = res.reply;
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          mentorName: res.mentor || selectedMentor.name,
          text: replyText,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to reach AI assistant.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[980px] mx-auto px-4 py-8 space-y-5">
      <div className="rounded-2xl glass-panel p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-pink-400 uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Gemini Coding Mentor</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            AI Coding Assistant
          </h1>
          <p className="text-xs sm:text-sm text-violet-200/75 mt-1">
            Select an anime mentor persona and get real coding guidance on HTML, CSS, accessibility, and JavaScript.
          </p>
        </div>

        <div className="flex items-center gap-3 p-3 rounded-xl glass-panel-soft shrink-0">
          <img
            src={selectedMentor.avatar}
            alt={selectedMentor.name}
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-xl object-cover object-top border border-pink-400/40"
          />
          <div>
            <p className="text-xs font-semibold text-white">
              {selectedMentor.name}
            </p>
            <p className="text-[11px] text-cyan-300">{selectedMentor.title}</p>
          </div>
        </div>
      </div>

      {/* Mentor Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {MENTORS.map((m) => {
          const active = m.id === selectedMentor.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMentor(m)}
              className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'glass-panel border-pink-400/60'
                  : 'bg-[#130D24]/65 border-violet-400/15 hover:border-violet-400/35'
              }`}
            >
              <img
                src={m.avatar}
                alt={m.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-lg object-cover object-top shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {m.name}
                </p>
                <p className="text-[10px] text-violet-300/70 truncate">
                  {m.series}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Conversation Panel */}
        <div className="lg:col-span-8 rounded-2xl glass-panel flex flex-col h-[520px] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-violet-400/15 bg-[#130D24]/85 flex items-center gap-2">
            <Bot className="w-4 h-4 text-pink-400" />
            <span className="text-xs font-semibold text-white">
              Active Mentor: {selectedMentor.name}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white'
                      : 'bg-[#0D081D]/90 border border-violet-400/20 text-violet-100'
                  }`}
                >
                  {msg.mentorName && (
                    <p className="text-[11px] font-semibold text-pink-300 mb-1">
                      {msg.mentorName}
                    </p>
                  )}
                  <FormattedReply text={msg.text} />
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs text-cyan-300">Thinking...</div>
            )}
          </div>

          {error && (
            <div className="mx-4 mb-2 px-3 py-2 rounded-lg bg-pink-950/50 border border-pink-500/35 text-xs text-pink-200">
              {error}
            </div>
          )}

          <form
            onSubmit={handleAsk}
            className="p-3 border-t border-violet-400/15 bg-[#130D24]/70 flex items-center gap-2"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={`Ask ${selectedMentor.name} a coding question...`}
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#0D081D] border border-violet-400/25 text-xs sm:text-sm text-white focus:outline-none focus:border-pink-400"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white hover:from-pink-400 hover:to-violet-500 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>

        {/* Optional Code Context Panel */}
        <div className="lg:col-span-4 rounded-2xl glass-panel p-4 space-y-2.5">
          <h2 className="text-xs font-semibold text-cyan-300">
            Optional Code Context
          </h2>
          <p className="text-xs text-violet-200/70 leading-relaxed">
            Paste HTML, CSS, or JavaScript here so the assistant can inspect or debug it alongside your question.
          </p>
          <textarea
            rows={16}
            value={codeContext}
            onChange={(e) => setCodeContext(e.target.value)}
            placeholder="<main>\n  <!-- Paste code here -->\n</main>"
            className="w-full p-3 rounded-xl bg-[#0D081D] border border-violet-400/25 text-xs font-mono text-cyan-100 focus:outline-none focus:border-pink-400"
          />
        </div>
      </div>
    </div>
  );
}
