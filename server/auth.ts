import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db.ts';

export interface AuthUser {
  id: string;
  email: string;
  email_verified: boolean;
  username: string;
  display_name: string;
  avatar_url: string;
  bio: string;
  role: 'member' | 'moderator' | 'admin';
  is_suspended: boolean;
  created_at: string;
}

export interface AuthedRequest extends Request {
  user?: AuthUser;
  authToken?: string;
}

const SESSION_COOKIE_NAME = 'gla_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

// Real-time SSE notification subscribers mapped by userId
const sseClients = new Map<string, Set<Response>>();

export function registerSseClient(userId: string, res: Response): void {
  let set = sseClients.get(userId);
  if (!set) {
    set = new Set();
    sseClients.set(userId, set);
  }
  set.add(res);
}

export function unregisterSseClient(userId: string, res: Response): void {
  const set = sseClients.get(userId);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) {
    sseClients.delete(userId);
  }
}

export function pushNotificationEvent(userId: string, payload: unknown): void {
  const set = sseClients.get(userId);
  if (!set) return;
  const serialized = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of set) {
    res.write(serialized);
  }
}

export function createNotification(params: {
  recipientId: string;
  actorId: string;
  type: 'like' | 'comment' | 'reply' | 'follow' | 'publish';
  projectId?: string | null;
  commentId?: string | null;
  message: string;
}): void {
  if (params.recipientId === params.actorId) return;
  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO notifications (id, recipient_id, actor_id, type, project_id, comment_id, message)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    params.recipientId,
    params.actorId,
    params.type,
    params.projectId ?? null,
    params.commentId ?? null,
    params.message
  );

  const row = db
    .prepare(`
      SELECT n.*, p.username AS actor_username, p.display_name AS actor_display_name, p.avatar_url AS actor_avatar_url
      FROM notifications n
      JOIN profiles p ON p.id = n.actor_id
      WHERE n.id = ?
    `)
    .get(id);

  if (row) {
    pushNotificationEvent(params.recipientId, row);
  }
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function issueSession(userId: string, req: Request, res: Response): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)'
  ).run(tokenHash, userId, expiresAt);

  setSessionCookie(rawToken, req, res);
  return rawToken;
}

export function setSessionCookie(rawToken: string, req: Request, res: Response): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function extractCookieToken(req: Request): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === SESSION_COOKIE_NAME) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export function extractAuthToken(req: Request): {
  token: string | null;
  source: 'bearer' | 'cookie' | null;
} {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, source: 'bearer' };
  }
  const cookieToken = extractCookieToken(req);
  if (cookieToken) return { token: cookieToken, source: 'cookie' };
  return { token: null, source: null };
}

function mapProfileRow(row: Record<string, unknown>): AuthUser {
  return {
    id: String(row.id),
    email: String(row.email),
    email_verified: Boolean(row.email_verified),
    username: String(row.username),
    display_name: String(row.display_name),
    avatar_url: String(row.avatar_url || ''),
    bio: String(row.bio || ''),
    role: (row.role as AuthUser['role']) || 'member',
    is_suspended: Boolean(row.is_suspended),
    created_at: String(row.created_at),
  };
}

export function attachOptionalUser(
  req: AuthedRequest,
  _res: Response,
  next: NextFunction
): void {
  const { token } = extractAuthToken(req);
  if (!token) {
    next();
    return;
  }

  const tokenHash = hashToken(token);
  const row = db
    .prepare(`
      SELECT p.*, s.expires_at
      FROM sessions s
      JOIN profiles p ON p.id = s.user_id
      WHERE s.token_hash = ?
    `)
    .get(tokenHash) as (Record<string, unknown> & { expires_at?: string }) | undefined;

  if (row && row.expires_at && new Date(row.expires_at).getTime() > Date.now()) {
    const user = mapProfileRow(row);
    if (!user.is_suspended) {
      req.user = user;
      req.authToken = token;
    }
  }
  next();
}

export function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): void {
  const { token, source } = extractAuthToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  // CSRF defense on cookie-authenticated mutations
  if (
    source === 'cookie' &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)
  ) {
    const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '')
      .toString()
      .split(',')[0]
      .trim();
    let originMatches = false;
    if (origin && host) {
      try {
        originMatches = new URL(origin).host === host;
      } catch {
        originMatches = false;
      }
    }
    if (!hasCustomHeader && !originMatches) {
      res.status(403).json({ error: 'Cross-site mutation check failed' });
      return;
    }
  }

  const tokenHash = hashToken(token);
  const row = db
    .prepare(`
      SELECT p.*, s.expires_at
      FROM sessions s
      JOIN profiles p ON p.id = s.user_id
      WHERE s.token_hash = ?
    `)
    .get(tokenHash) as (Record<string, unknown> & { expires_at?: string }) | undefined;

  if (!row || !row.expires_at || new Date(row.expires_at).getTime() <= Date.now()) {
    res.status(401).json({ error: 'Session expired or invalid' });
    return;
  }

  const user = mapProfileRow(row);
  if (user.is_suspended) {
    res.status(403).json({ error: 'This account is suspended' });
    return;
  }

  req.user = user;
  req.authToken = token;
  next();
}

export function requireAdmin(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): void {
  requireAuth(req, res, () => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Administrator privileges required' });
      return;
    }
    next();
  });
}

// Simple per-user sliding window spam protection for comments & reports
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}
