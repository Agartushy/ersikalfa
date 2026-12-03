import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import {
  db,
  hashPassword,
  initDatabase,
  UPLOADS_DIR,
  verifyPassword,
} from './server/db.ts';
import {
  attachOptionalUser,
  clearSessionCookie,
  createNotification,
  hashToken,
  issueSession,
  registerSseClient,
  requireAdmin,
  requireAuth,
  unregisterSseClient,
  checkRateLimit,
  type AuthedRequest,
} from './server/auth.ts';

initDatabase();

const app = express();
const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

const ALLOWED_CATEGORIES = new Set([
  'Personal Websites',
  'Anime Websites',
  'Portfolios',
  'Landing Pages',
  'Forms',
  'UI Components',
  'Experiments',
  'Educational Examples',
]);

function parseTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((t) => String(t).trim().toLowerCase())
      .filter((t) => t.length > 0 && t.length <= 28)
      .slice(0, 8);
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parseTags(parsed);
    } catch {
      return raw
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length > 0 && t.length <= 28)
        .slice(0, 8);
    }
  }
  return [];
}

function formatProjectRow(row: Record<string, unknown>, viewerId?: string) {
  const tags = parseTags(row.tags);
  let viewerLiked = false;
  let viewerBookmarked = false;
  if (viewerId) {
    viewerLiked = Boolean(
      db
        .prepare(
          'SELECT 1 FROM project_likes WHERE project_id = ? AND user_id = ?'
        )
        .get(String(row.id), viewerId)
    );
    viewerBookmarked = Boolean(
      db
        .prepare(
          'SELECT 1 FROM project_bookmarks WHERE project_id = ? AND user_id = ?'
        )
        .get(String(row.id), viewerId)
    );
  }

  return {
    id: String(row.id),
    author_id: String(row.author_id),
    title: String(row.title),
    description: String(row.description || ''),
    html_code: String(row.html_code || ''),
    css_code: String(row.css_code || ''),
    js_code: String(row.js_code || ''),
    category: String(row.category),
    tags,
    cover_url: String(row.cover_url || ''),
    visibility: String(row.visibility) as 'public' | 'private',
    is_featured: Boolean(row.is_featured),
    views_count: Number(row.views_count || 0),
    likes_count: Number(row.likes_count || 0),
    bookmarks_count: Number(row.bookmarks_count || 0),
    comments_count: Number(row.comments_count || 0),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    author: {
      id: String(row.author_id),
      username: String(row.author_username || ''),
      display_name: String(row.author_display_name || ''),
      avatar_url: String(row.author_avatar_url || ''),
    },
    viewer_liked: viewerLiked,
    viewer_bookmarked: viewerBookmarked,
  };
}

function getSafeImageExt(buf: Buffer, declaredMime: string): string | null {
  // Verify magic bytes rather than trusting extension/header alone
  if (
    buf.length >= 3 &&
    buf[0] === 0xff &&
    buf[1] === 0xd8 &&
    buf[2] === 0xff &&
    declaredMime === 'image/jpeg'
  ) {
    return 'jpg';
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    declaredMime === 'image/png'
  ) {
    return 'png';
  }
  if (
    buf.length >= 6 &&
    buf.subarray(0, 3).toString('ascii') === 'GIF' &&
    declaredMime === 'image/gif'
  ) {
    return 'gif';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP' &&
    declaredMime === 'image/webp'
  ) {
    return 'webp';
  }
  return null;
}

// Serve uploaded images safely with path confinement
app.get('/uploads/:bucket/:filename', (req, res) => {
  const bucket = req.params.bucket;
  const filename = req.params.filename;
  if (bucket !== 'avatars' && bucket !== 'thumbnails') {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|gif|webp)$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename' });
    return;
  }
  const baseDir = path.resolve(UPLOADS_DIR, bucket);
  const resolved = path.resolve(baseDir, filename);
  if (!resolved.startsWith(baseDir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.sendFile(resolved);
});

function getGeminiApiKey(): string | undefined {
  return (
    process.env.AI_MENTOR_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    undefined
  );
}

// ----------------------------------------------------------------------------
// HEALTH & CAPABILITIES
// ----------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  const adminRow = db
    .prepare("SELECT COUNT(*) AS count FROM profiles WHERE role = 'admin'")
    .get() as { count: number };
  res.json({
    ok: true,
    supabaseConfigured: Boolean(
      process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY
    ),
    geminiConfigured: Boolean(getGeminiApiKey()),
    hasAdmin: adminRow.count > 0,
  });
});

app.get('/api/media/inventory', (_req, res) => {
  const publicDir = path.resolve(process.cwd(), 'public');
  const results: {
    images: { filename: string; path: string; format: string; url: string; sizeBytes: number }[];
    videos: { filename: string; path: string; format: string; url: string; sizeBytes: number }[];
    audio: { filename: string; path: string; format: string; url: string; sizeBytes: number }[];
  } = { images: [], videos: [], audio: [] };

  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.resolve(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        const rel = path.relative(publicDir, fullPath).split(path.sep);
        const url = '/' + rel.map((seg) => encodeURIComponent(seg)).join('/');
        const format = path.extname(entry.name).slice(1).toLowerCase();
        const sizeBytes = fs.statSync(fullPath).size;
        const item = {
          filename: entry.name,
          path: `public/${rel.join('/')}`,
          format,
          url,
          sizeBytes,
        };
        if (/^(jpg|jpeg|png|webp|gif)$/i.test(format)) {
          results.images.push(item);
        } else if (/^(mp4|webm|mov|m4v)$/i.test(format)) {
          results.videos.push(item);
        } else if (/^(mp3|wav|ogg|m4a|flac)$/i.test(format)) {
          results.audio.push(item);
        }
      }
    }
  };

  walk(publicDir);
  results.images.sort((a, b) => a.filename.localeCompare(b.filename));
  results.videos.sort((a, b) => a.filename.localeCompare(b.filename));
  results.audio.sort((a, b) => a.filename.localeCompare(b.filename));
  res.json(results);
});

// ----------------------------------------------------------------------------
// AUTHENTICATION ROUTES
// ----------------------------------------------------------------------------
app.post('/api/auth/register', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const username = String(req.body?.username || '').trim().toLowerCase();
  const displayName = String(req.body?.display_name || '').trim();
  const avatarUrl = String(req.body?.avatar_url || '').trim();
  const bio = String(req.body?.bio || '').trim().slice(0, 400);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters.' });
    return;
  }
  if (!/^[a-z0-9_]{3,32}$/.test(username)) {
    res.status(400).json({
      error: 'Username must be 3–32 characters (lowercase letters, numbers, underscores).',
    });
    return;
  }
  if (displayName.length < 1 || displayName.length > 64) {
    res.status(400).json({ error: 'Display name is required (max 64 characters).' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM profiles WHERE email = ? OR username = ?')
    .get(email, username);
  if (existing) {
    res.status(409).json({ error: 'Email or username is already registered.' });
    return;
  }

  const safeAvatar =
    avatarUrl.startsWith('/gallery/') || avatarUrl.startsWith('/uploads/')
      ? avatarUrl
      : '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg';

  const id = crypto.randomUUID();
  const passwordHash = hashPassword(password);
  const verificationToken = crypto.randomBytes(24).toString('hex');

  db.prepare(`
    INSERT INTO profiles (
      id, email, password_hash, email_verified, verification_token,
      username, display_name, avatar_url, bio, role
    ) VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, 'member')
  `).run(
    id,
    email,
    passwordHash,
    verificationToken,
    username,
    displayName,
    safeAvatar,
    bio
  );

  const token = issueSession(id, req, res);
  const userRow = db
    .prepare(
      'SELECT id, email, email_verified, username, display_name, avatar_url, bio, role, is_suspended, created_at FROM profiles WHERE id = ?'
    )
    .get(id) as Record<string, unknown>;

  res.status(201).json({
    token,
    user: {
      ...userRow,
      email_verified: Boolean(userRow.email_verified),
      is_suspended: Boolean(userRow.is_suspended),
    },
    verificationToken,
  });
});

app.post('/api/auth/login', (req, res) => {
  const identifier = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!identifier || !password) {
    res.status(400).json({ error: 'Email/username and password are required.' });
    return;
  }

  const row = db
    .prepare('SELECT * FROM profiles WHERE email = ? OR username = ?')
    .get(identifier, identifier) as Record<string, unknown> | undefined;

  if (!row || !verifyPassword(password, String(row.password_hash))) {
    res.status(401).json({ error: 'Invalid credentials.' });
    return;
  }

  if (row.is_suspended) {
    res.status(403).json({ error: 'Account suspended by moderation.' });
    return;
  }

  const token = issueSession(String(row.id), req, res);
  res.json({
    token,
    user: {
      id: String(row.id),
      email: String(row.email),
      email_verified: Boolean(row.email_verified),
      username: String(row.username),
      display_name: String(row.display_name),
      avatar_url: String(row.avatar_url || ''),
      bio: String(row.bio || ''),
      role: String(row.role),
      is_suspended: Boolean(row.is_suspended),
      created_at: String(row.created_at),
    },
  });
});

app.post('/api/auth/logout', attachOptionalUser, (req: AuthedRequest, res) => {
  if (req.authToken) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(
      hashToken(req.authToken)
    );
  }
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.get('/api/auth/session', attachOptionalUser, (req: AuthedRequest, res) => {
  if (!req.user) {
    res.json({ user: null, token: null });
    return;
  }
  res.json({ user: req.user, token: req.authToken ?? null });
});

app.post('/api/auth/verify-email', (req, res) => {
  const token = String(req.body?.token || '').trim();
  if (!token) {
    res.status(400).json({ error: 'Verification token required.' });
    return;
  }
  const row = db
    .prepare('SELECT id FROM profiles WHERE verification_token = ?')
    .get(token) as { id: string } | undefined;
  if (!row) {
    res.status(400).json({ error: 'Invalid or already used verification token.' });
    return;
  }
  db.prepare(
    'UPDATE profiles SET email_verified = 1, verification_token = NULL, updated_at = datetime(\'now\') WHERE id = ?'
  ).run(row.id);
  res.json({ ok: true });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const row = db
    .prepare('SELECT id FROM profiles WHERE email = ?')
    .get(email) as { id: string } | undefined;
  if (!row) {
    res.json({
      ok: true,
      message: 'If that email exists, a reset token has been generated.',
    });
    return;
  }
  const resetToken = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + 1000 * 60 * 15).toISOString();
  db.prepare(
    'UPDATE profiles SET reset_token = ?, reset_expires_at = ? WHERE id = ?'
  ).run(resetToken, expiresAt, row.id);
  res.json({
    ok: true,
    message: 'Password reset token generated.',
    resetToken,
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const token = String(req.body?.token || '').trim();
  const newPassword = String(req.body?.password || '');
  if (!token || newPassword.length < 8) {
    res.status(400).json({
      error: 'Valid reset token and password (min 8 chars) required.',
    });
    return;
  }
  const row = db
    .prepare('SELECT id, reset_expires_at FROM profiles WHERE reset_token = ?')
    .get(token) as { id: string; reset_expires_at: string | null } | undefined;

  if (
    !row ||
    !row.reset_expires_at ||
    new Date(row.reset_expires_at).getTime() <= Date.now()
  ) {
    res.status(400).json({ error: 'Reset token is invalid or expired.' });
    return;
  }

  db.prepare(
    'UPDATE profiles SET password_hash = ?, reset_token = NULL, reset_expires_at = NULL, updated_at = datetime(\'now\') WHERE id = ?'
  ).run(hashPassword(newPassword), row.id);
  res.json({ ok: true });
});

// ----------------------------------------------------------------------------
// UPLOADS (Avatars & Project Thumbnails)
// ----------------------------------------------------------------------------
app.post('/api/upload', requireAuth, (req: AuthedRequest, res) => {
  const bucket = String(req.body?.bucket || '');
  const dataUrl = String(req.body?.dataUrl || '');
  if (bucket !== 'avatars' && bucket !== 'thumbnails') {
    res.status(400).json({ error: 'Invalid upload bucket.' });
    return;
  }
  const match = dataUrl.match(
    /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) {
    res.status(400).json({
      error: 'Upload must be a valid JPEG, PNG, WebP, or GIF image.',
    });
    return;
  }
  const mime = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    res.status(400).json({ error: 'Image must be smaller than 5 MB.' });
    return;
  }
  const ext = getSafeImageExt(buffer, mime);
  if (!ext) {
    res.status(400).json({ error: 'File contents do not match declared MIME type.' });
    return;
  }

  const filename = `${req.user!.id}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const bucketDir = path.resolve(UPLOADS_DIR, bucket);
  const destPath = path.resolve(bucketDir, filename);
  if (!destPath.startsWith(bucketDir + path.sep)) {
    res.status(400).json({ error: 'Invalid destination path.' });
    return;
  }

  fs.writeFileSync(destPath, buffer);
  res.status(201).json({ url: `/uploads/${bucket}/${filename}` });
});

// ----------------------------------------------------------------------------
// PROFILES, CREATORS & FOLLOWS
// ----------------------------------------------------------------------------
app.patch('/api/profiles/me', requireAuth, (req: AuthedRequest, res) => {
  const displayName = String(req.body?.display_name ?? req.user!.display_name).trim();
  const bio = String(req.body?.bio ?? req.user!.bio).trim().slice(0, 400);
  const avatarUrl = String(req.body?.avatar_url ?? req.user!.avatar_url).trim();

  if (displayName.length < 1 || displayName.length > 64) {
    res.status(400).json({ error: 'Display name must be 1–64 characters.' });
    return;
  }
  const safeAvatar =
    avatarUrl.startsWith('/gallery/') ||
    avatarUrl.startsWith('/uploads/') ||
    avatarUrl === ''
      ? avatarUrl
      : req.user!.avatar_url;

  db.prepare(
    "UPDATE profiles SET display_name = ?, bio = ?, avatar_url = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(displayName, bio, safeAvatar, req.user!.id);

  const updated = db
    .prepare(
      'SELECT id, email, email_verified, username, display_name, avatar_url, bio, role, is_suspended, created_at FROM profiles WHERE id = ?'
    )
    .get(req.user!.id) as Record<string, unknown>;

  res.json({
    user: {
      ...updated,
      email_verified: Boolean(updated.email_verified),
      is_suspended: Boolean(updated.is_suspended),
    },
  });
});

app.get('/api/creators', attachOptionalUser, (req: AuthedRequest, res) => {
  const sort = String(req.query.sort || 'reputation');
  const rows = db
    .prepare(`
      SELECT
        p.id, p.username, p.display_name, p.avatar_url, p.bio, p.role, p.created_at,
        (SELECT COUNT(*) FROM projects pr WHERE pr.author_id = p.id AND pr.visibility = 'public') AS projects_count,
        (SELECT COALESCE(SUM(pr.likes_count), 0) FROM projects pr WHERE pr.author_id = p.id AND pr.visibility = 'public') AS total_likes,
        (SELECT COALESCE(SUM(pr.views_count), 0) FROM projects pr WHERE pr.author_id = p.id AND pr.visibility = 'public') AS total_views,
        (SELECT COUNT(*) FROM follows f WHERE f.following_id = p.id) AS followers_count,
        (SELECT COUNT(*) FROM project_comments c WHERE c.author_id = p.id AND c.is_deleted = 0) AS comments_count
      FROM profiles p
      WHERE p.is_suspended = 0
    `)
    .all() as Record<string, unknown>[];

  const mapped = rows.map((r) => {
    const projectsCount = Number(r.projects_count || 0);
    const totalLikes = Number(r.total_likes || 0);
    const totalViews = Number(r.total_views || 0);
    const followersCount = Number(r.followers_count || 0);
    const commentsCount = Number(r.comments_count || 0);
    const activityScore =
      totalLikes * 3 + projectsCount * 5 + followersCount * 4 + commentsCount * 2;
    const isFollowing = req.user
      ? Boolean(
          db
            .prepare(
              'SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?'
            )
            .get(req.user.id, String(r.id))
        )
      : false;

    return {
      id: String(r.id),
      username: String(r.username),
      display_name: String(r.display_name),
      avatar_url: String(r.avatar_url || ''),
      bio: String(r.bio || ''),
      created_at: String(r.created_at),
      projects_count: projectsCount,
      total_likes: totalLikes,
      total_views: totalViews,
      followers_count: followersCount,
      comments_count: commentsCount,
      activity_score: activityScore,
      is_following: isFollowing,
    };
  });

  mapped.sort((a, b) => {
    if (sort === 'newest') {
      return b.created_at.localeCompare(a.created_at);
    }
    if (sort === 'likes') {
      return b.total_likes - a.total_likes;
    }
    if (sort === 'followers') {
      return b.followers_count - a.followers_count;
    }
    if (sort === 'projects') {
      return b.projects_count - a.projects_count;
    }
    return b.activity_score - a.activity_score;
  });

  res.json({ creators: mapped });
});

app.get('/api/profiles/:username', attachOptionalUser, (req: AuthedRequest, res) => {
  const username = String(req.params.username).toLowerCase();
  const profile = db
    .prepare(
      'SELECT id, username, display_name, avatar_url, bio, role, is_suspended, created_at FROM profiles WHERE username = ?'
    )
    .get(username) as Record<string, unknown> | undefined;

  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  const profileId = String(profile.id);
  const isOwner = req.user?.id === profileId;

  const projectRows = db
    .prepare(
      `
      SELECT pr.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url
      FROM projects pr
      JOIN profiles p ON p.id = pr.author_id
      WHERE pr.author_id = ? ${isOwner ? '' : "AND pr.visibility = 'public'"}
      ORDER BY pr.created_at DESC
    `
    )
    .all(profileId) as Record<string, unknown>[];

  const snippetRows = db
    .prepare(
      `
      SELECT * FROM code_snippets
      WHERE author_id = ? ${isOwner ? '' : "AND visibility = 'public'"}
      ORDER BY updated_at DESC
    `
    )
    .all(profileId) as Record<string, unknown>[];

  const followers = db
    .prepare(`
      SELECT p.id, p.username, p.display_name, p.avatar_url, p.bio
      FROM follows f
      JOIN profiles p ON p.id = f.follower_id
      WHERE f.following_id = ?
      ORDER BY f.created_at DESC
    `)
    .all(profileId);

  const following = db
    .prepare(`
      SELECT p.id, p.username, p.display_name, p.avatar_url, p.bio
      FROM follows f
      JOIN profiles p ON p.id = f.following_id
      WHERE f.follower_id = ?
      ORDER BY f.created_at DESC
    `)
    .all(profileId);

  const totalLikes = projectRows.reduce(
    (sum, r) => sum + Number(r.likes_count || 0),
    0
  );
  const totalViews = projectRows.reduce(
    (sum, r) => sum + Number(r.views_count || 0),
    0
  );
  const completedLessons = db
    .prepare('SELECT lesson_id, completed_at FROM learning_progress WHERE user_id = ?')
    .all(profileId);

  const recentComments = db
    .prepare(`
      SELECT c.id, c.body, c.created_at, pr.id AS project_id, pr.title AS project_title
      FROM project_comments c
      JOIN projects pr ON pr.id = c.project_id
      WHERE c.author_id = ? AND c.is_deleted = 0 AND pr.visibility = 'public'
      ORDER BY c.created_at DESC
      LIMIT 15
    `)
    .all(profileId);

  const collections = db
    .prepare(
      `SELECT * FROM collections WHERE owner_id = ? ${
        isOwner ? '' : "AND visibility = 'public'"
      } ORDER BY updated_at DESC`
    )
    .all(profileId);

  const isFollowing = req.user
    ? Boolean(
        db
          .prepare(
            'SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?'
          )
          .get(req.user.id, profileId)
      )
    : false;

  res.json({
    profile: {
      id: profileId,
      username: String(profile.username),
      display_name: String(profile.display_name),
      avatar_url: String(profile.avatar_url || ''),
      bio: String(profile.bio || ''),
      role: String(profile.role),
      created_at: String(profile.created_at),
      is_following: isFollowing,
      stats: {
        projects_count: projectRows.length,
        total_likes: totalLikes,
        total_views: totalViews,
        followers_count: followers.length,
        following_count: following.length,
        completed_lessons: completedLessons.length,
      },
    },
    projects: projectRows.map((r) => formatProjectRow(r, req.user?.id)),
    snippets: snippetRows.map((s) => ({
      ...s,
      tags: parseTags(s.tags),
    })),
    followers,
    following,
    completedLessons,
    recentComments,
    collections,
  });
});

app.post('/api/profiles/:id/follow', requireAuth, (req: AuthedRequest, res) => {
  const targetId = String(req.params.id);
  if (targetId === req.user!.id) {
    res.status(400).json({ error: 'You cannot follow your own account.' });
    return;
  }
  const target = db
    .prepare('SELECT id FROM profiles WHERE id = ? AND is_suspended = 0')
    .get(targetId);
  if (!target) {
    res.status(404).json({ error: 'Creator not found.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?')
    .get(req.user!.id, targetId) as { id: string } | undefined;

  if (existing) {
    db.prepare('DELETE FROM follows WHERE id = ?').run(existing.id);
    res.json({ following: false });
    return;
  }

  db.prepare(
    'INSERT INTO follows (id, follower_id, following_id) VALUES (?, ?, ?)'
  ).run(crypto.randomUUID(), req.user!.id, targetId);

  createNotification({
    recipientId: targetId,
    actorId: req.user!.id,
    type: 'follow',
    message: `${req.user!.display_name} started following you`,
  });

  res.json({ following: true });
});

// ----------------------------------------------------------------------------
// PROJECTS, LIKES, BOOKMARKS, VIEWS
// ----------------------------------------------------------------------------
app.get('/api/projects', attachOptionalUser, (req: AuthedRequest, res) => {
  const category = String(req.query.category || '').trim();
  const tag = String(req.query.tag || '').trim().toLowerCase();
  const search = String(req.query.search || '').trim().toLowerCase();
  const authorId = String(req.query.authorId || '').trim();
  const featured = req.query.featured === 'true';
  const feed = String(req.query.feed || '');
  const sort = String(req.query.sort || 'newest');
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(40, Math.max(1, Number(req.query.limit || 24)));

  const whereParts: string[] = [];
  const params: (string | number)[] = [];

  if (req.user && authorId === req.user.id) {
    whereParts.push('pr.author_id = ?');
    params.push(authorId);
  } else if (authorId) {
    whereParts.push("pr.author_id = ? AND pr.visibility = 'public'");
    params.push(authorId);
  } else {
    whereParts.push("pr.visibility = 'public'");
  }

  if (category && category !== 'All') {
    whereParts.push('pr.category = ?');
    params.push(category);
  }
  if (featured) {
    whereParts.push('pr.is_featured = 1');
  }
  if (tag) {
    whereParts.push('LOWER(pr.tags) LIKE ?');
    params.push(`%"${tag}"%`);
  }
  if (search) {
    whereParts.push(
      '(LOWER(pr.title) LIKE ? OR LOWER(pr.description) LIKE ? OR LOWER(pr.tags) LIKE ? OR LOWER(p.display_name) LIKE ?)'
    );
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }
  if (feed === 'following' && req.user) {
    whereParts.push(
      'pr.author_id IN (SELECT following_id FROM follows WHERE follower_id = ?)'
    );
    params.push(req.user.id);
  }

  let orderSql = 'pr.created_at DESC';
  if (sort === 'likes') orderSql = 'pr.likes_count DESC, pr.created_at DESC';
  else if (sort === 'views') orderSql = 'pr.views_count DESC, pr.created_at DESC';
  else if (sort === 'popular')
    orderSql = '(pr.likes_count * 4 + pr.bookmarks_count * 3 + pr.views_count) DESC';

  const whereClause = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '';
  const totalRow = db
    .prepare(
      `SELECT COUNT(*) AS count FROM projects pr JOIN profiles p ON p.id = pr.author_id ${whereClause}`
    )
    .get(...params) as { count: number };

  const offset = (page - 1) * limit;
  const rows = db
    .prepare(`
      SELECT pr.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url
      FROM projects pr
      JOIN profiles p ON p.id = pr.author_id
      ${whereClause}
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?
    `)
    .all(...params, limit, offset) as Record<string, unknown>[];

  res.json({
    projects: rows.map((r) => formatProjectRow(r, req.user?.id)),
    total: totalRow.count,
    page,
    limit,
  });
});

app.get('/api/projects/:id', attachOptionalUser, (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const row = db
    .prepare(`
      SELECT pr.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url, p.bio AS author_bio
      FROM projects pr
      JOIN profiles p ON p.id = pr.author_id
      WHERE pr.id = ?
    `)
    .get(id) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const isOwnerOrAdmin =
    req.user &&
    (req.user.id === String(row.author_id) || req.user.role === 'admin');

  if (String(row.visibility) === 'private' && !isOwnerOrAdmin) {
    res.status(403).json({ error: 'This project is private.' });
    return;
  }

  if (req.user) {
    db.prepare(
      'INSERT INTO project_views_log (id, project_id, user_id) VALUES (?, ?, ?)'
    ).run(crypto.randomUUID(), id, req.user.id);
  }

  const relatedRows = db
    .prepare(`
      SELECT pr.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url
      FROM projects pr
      JOIN profiles p ON p.id = pr.author_id
      WHERE pr.id <> ? AND pr.visibility = 'public' AND pr.category = ?
      ORDER BY pr.likes_count DESC
      LIMIT 3
    `)
    .all(id, String(row.category)) as Record<string, unknown>[];

  const isFollowingAuthor = req.user
    ? Boolean(
        db
          .prepare(
            'SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?'
          )
          .get(req.user.id, String(row.author_id))
      )
    : false;

  const project = formatProjectRow(row, req.user?.id);
  res.json({
    project: {
      ...project,
      author: {
        ...project.author,
        bio: String(row.author_bio || ''),
        is_following: isFollowingAuthor,
      },
    },
    related: relatedRows.map((r) => formatProjectRow(r, req.user?.id)),
  });
});

app.post('/api/projects/:id/view', attachOptionalUser, (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const proj = db
    .prepare('SELECT id, visibility, author_id FROM projects WHERE id = ?')
    .get(id) as { id: string; visibility: string; author_id: string } | undefined;
  if (!proj) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  if (proj.visibility === 'private' && req.user?.id !== proj.author_id) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  db.prepare('UPDATE projects SET views_count = views_count + 1 WHERE id = ?').run(id);
  const updated = db
    .prepare('SELECT views_count FROM projects WHERE id = ?')
    .get(id) as { views_count: number };
  res.json({ views_count: updated.views_count });
});

app.post('/api/projects', requireAuth, (req: AuthedRequest, res) => {
  const title = String(req.body?.title || '').trim();
  const description = String(req.body?.description || '').trim().slice(0, 1000);
  const htmlCode = String(req.body?.html_code || '');
  const cssCode = String(req.body?.css_code || '');
  const jsCode = String(req.body?.js_code || '');
  const category = String(req.body?.category || 'Educational Examples').trim();
  const tags = parseTags(req.body?.tags);
  const coverUrl = String(req.body?.cover_url || '').trim();
  const visibility =
    req.body?.visibility === 'private' ? 'private' : 'public';

  if (title.length < 2 || title.length > 120) {
    res.status(400).json({ error: 'Project title must be 2–120 characters.' });
    return;
  }
  if (!ALLOWED_CATEGORIES.has(category)) {
    res.status(400).json({ error: 'Invalid project category.' });
    return;
  }
  if (!htmlCode.trim()) {
    res.status(400).json({ error: 'HTML source code is required to publish.' });
    return;
  }

  const safeCover =
    coverUrl.startsWith('/gallery/') || coverUrl.startsWith('/uploads/')
      ? coverUrl
      : '/gallery/One%20Piece.jpg';

  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO projects (
      id, author_id, title, description, html_code, css_code, js_code,
      category, tags, cover_url, visibility
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user!.id,
    title,
    description,
    htmlCode,
    cssCode,
    jsCode,
    category,
    JSON.stringify(tags),
    safeCover,
    visibility
  );

  if (visibility === 'public') {
    const followers = db
      .prepare('SELECT follower_id FROM follows WHERE following_id = ?')
      .all(req.user!.id) as { follower_id: string }[];
    for (const f of followers) {
      createNotification({
        recipientId: f.follower_id,
        actorId: req.user!.id,
        type: 'publish',
        projectId: id,
        message: `${req.user!.display_name} published "${title}"`,
      });
    }
  }

  const created = db
    .prepare(`
      SELECT pr.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url
      FROM projects pr JOIN profiles p ON p.id = pr.author_id
      WHERE pr.id = ?
    `)
    .get(id) as Record<string, unknown>;

  res.status(201).json({ project: formatProjectRow(created, req.user!.id) });
});

app.patch('/api/projects/:id', requireAuth, (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const existing = db
    .prepare('SELECT * FROM projects WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  if (String(existing.author_id) !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'You do not have permission to edit this project.' });
    return;
  }

  const title = String(req.body?.title ?? existing.title).trim();
  const description = String(req.body?.description ?? existing.description)
    .trim()
    .slice(0, 1000);
  const htmlCode = String(req.body?.html_code ?? existing.html_code);
  const cssCode = String(req.body?.css_code ?? existing.css_code);
  const jsCode = String(req.body?.js_code ?? existing.js_code);
  const category = String(req.body?.category ?? existing.category).trim();
  const tags =
    req.body?.tags !== undefined ? parseTags(req.body.tags) : parseTags(existing.tags);
  const visibility =
    req.body?.visibility === 'private'
      ? 'private'
      : req.body?.visibility === 'public'
        ? 'public'
        : String(existing.visibility);
  const coverUrl = String(req.body?.cover_url ?? existing.cover_url).trim();
  const safeCover =
    coverUrl.startsWith('/gallery/') || coverUrl.startsWith('/uploads/')
      ? coverUrl
      : String(existing.cover_url);

  if (title.length < 2 || title.length > 120) {
    res.status(400).json({ error: 'Project title must be 2–120 characters.' });
    return;
  }
  if (!ALLOWED_CATEGORIES.has(category)) {
    res.status(400).json({ error: 'Invalid category.' });
    return;
  }

  db.prepare(`
    UPDATE projects
    SET title = ?, description = ?, html_code = ?, css_code = ?, js_code = ?,
        category = ?, tags = ?, cover_url = ?, visibility = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    title,
    description,
    htmlCode,
    cssCode,
    jsCode,
    category,
    JSON.stringify(tags),
    safeCover,
    visibility,
    id
  );

  const updated = db
    .prepare(`
      SELECT pr.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url
      FROM projects pr JOIN profiles p ON p.id = pr.author_id
      WHERE pr.id = ?
    `)
    .get(id) as Record<string, unknown>;

  res.json({ project: formatProjectRow(updated, req.user!.id) });
});

app.delete('/api/projects/:id', requireAuth, (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const existing = db
    .prepare('SELECT author_id FROM projects WHERE id = ?')
    .get(id) as { author_id: string } | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  if (existing.author_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'You do not have permission to delete this project.' });
    return;
  }
  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/projects/:id/like', requireAuth, (req: AuthedRequest, res) => {
  const projectId = String(req.params.id);
  const project = db
    .prepare('SELECT id, author_id, title, visibility FROM projects WHERE id = ?')
    .get(projectId) as
    | { id: string; author_id: string; title: string; visibility: string }
    | undefined;

  if (!project || (project.visibility === 'private' && project.author_id !== req.user!.id)) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM project_likes WHERE project_id = ? AND user_id = ?')
    .get(projectId, req.user!.id) as { id: string } | undefined;

  if (existing) {
    db.prepare('DELETE FROM project_likes WHERE id = ?').run(existing.id);
    db.prepare(
      'UPDATE projects SET likes_count = MAX(0, likes_count - 1) WHERE id = ?'
    ).run(projectId);
  } else {
    db.prepare(
      'INSERT INTO project_likes (id, project_id, user_id) VALUES (?, ?, ?)'
    ).run(crypto.randomUUID(), projectId, req.user!.id);
    db.prepare('UPDATE projects SET likes_count = likes_count + 1 WHERE id = ?').run(
      projectId
    );
    createNotification({
      recipientId: project.author_id,
      actorId: req.user!.id,
      type: 'like',
      projectId,
      message: `${req.user!.display_name} liked "${project.title}"`,
    });
  }

  const row = db
    .prepare('SELECT likes_count FROM projects WHERE id = ?')
    .get(projectId) as { likes_count: number };
  res.json({ liked: !existing, likes_count: row.likes_count });
});

app.post('/api/projects/:id/bookmark', requireAuth, (req: AuthedRequest, res) => {
  const projectId = String(req.params.id);
  const project = db
    .prepare('SELECT id, author_id, visibility FROM projects WHERE id = ?')
    .get(projectId) as
    | { id: string; author_id: string; visibility: string }
    | undefined;

  if (!project || (project.visibility === 'private' && project.author_id !== req.user!.id)) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const existing = db
    .prepare(
      'SELECT id FROM project_bookmarks WHERE project_id = ? AND user_id = ?'
    )
    .get(projectId, req.user!.id) as { id: string } | undefined;

  if (existing) {
    db.prepare('DELETE FROM project_bookmarks WHERE id = ?').run(existing.id);
    db.prepare(
      'UPDATE projects SET bookmarks_count = MAX(0, bookmarks_count - 1) WHERE id = ?'
    ).run(projectId);
  } else {
    db.prepare(
      'INSERT INTO project_bookmarks (id, project_id, user_id) VALUES (?, ?, ?)'
    ).run(crypto.randomUUID(), projectId, req.user!.id);
    db.prepare(
      'UPDATE projects SET bookmarks_count = bookmarks_count + 1 WHERE id = ?'
    ).run(projectId);
  }

  const row = db
    .prepare('SELECT bookmarks_count FROM projects WHERE id = ?')
    .get(projectId) as { bookmarks_count: number };
  res.json({ bookmarked: !existing, bookmarks_count: row.bookmarks_count });
});

// ----------------------------------------------------------------------------
// COMMENTS & REPLIES
// ----------------------------------------------------------------------------
app.get('/api/projects/:id/comments', attachOptionalUser, (req: AuthedRequest, res) => {
  const projectId = String(req.params.id);
  const sort = String(req.query.sort || 'newest');
  const orderSql =
    sort === 'likes'
      ? 'c.likes_count DESC, c.created_at ASC'
      : sort === 'oldest'
        ? 'c.created_at ASC'
        : 'c.created_at DESC';

  const rows = db
    .prepare(`
      SELECT c.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url
      FROM project_comments c
      JOIN profiles p ON p.id = c.author_id
      WHERE c.project_id = ? AND c.is_deleted = 0
      ORDER BY ${orderSql}
    `)
    .all(projectId) as Record<string, unknown>[];

  const comments = rows.map((r) => {
    const viewerLiked = req.user
      ? Boolean(
          db
            .prepare(
              'SELECT 1 FROM comment_likes WHERE comment_id = ? AND user_id = ?'
            )
            .get(String(r.id), req.user.id)
        )
      : false;
    return {
      id: String(r.id),
      project_id: String(r.project_id),
      author_id: String(r.author_id),
      parent_id: r.parent_id ? String(r.parent_id) : null,
      body: String(r.body),
      likes_count: Number(r.likes_count || 0),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
      viewer_liked: viewerLiked,
      author: {
        id: String(r.author_id),
        username: String(r.author_username),
        display_name: String(r.author_display_name),
        avatar_url: String(r.author_avatar_url || ''),
      },
    };
  });

  res.json({ comments });
});

app.post('/api/projects/:id/comments', requireAuth, (req: AuthedRequest, res) => {
  if (!checkRateLimit(`comment:${req.user!.id}`, 10, 60_000)) {
    res.status(429).json({
      error: 'Too many comments sent quickly. Please wait a moment.',
    });
    return;
  }

  const projectId = String(req.params.id);
  const body = String(req.body?.body || '').trim();
  const parentId = req.body?.parent_id ? String(req.body.parent_id) : null;

  if (body.length < 1 || body.length > 2000) {
    res.status(400).json({ error: 'Comment must be 1–2000 characters.' });
    return;
  }

  const project = db
    .prepare('SELECT id, author_id, title, visibility FROM projects WHERE id = ?')
    .get(projectId) as
    | { id: string; author_id: string; title: string; visibility: string }
    | undefined;

  if (!project || (project.visibility === 'private' && project.author_id !== req.user!.id)) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  let parentCommentAuthorId: string | null = null;
  if (parentId) {
    const parent = db
      .prepare(
        'SELECT author_id FROM project_comments WHERE id = ? AND project_id = ? AND is_deleted = 0'
      )
      .get(parentId, projectId) as { author_id: string } | undefined;
    if (!parent) {
      res.status(404).json({ error: 'Parent comment not found.' });
      return;
    }
    parentCommentAuthorId = parent.author_id;
  }

  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO project_comments (id, project_id, author_id, parent_id, body)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, projectId, req.user!.id, parentId, body);

  db.prepare(
    'UPDATE projects SET comments_count = comments_count + 1 WHERE id = ?'
  ).run(projectId);

  if (parentCommentAuthorId) {
    createNotification({
      recipientId: parentCommentAuthorId,
      actorId: req.user!.id,
      type: 'reply',
      projectId,
      commentId: id,
      message: `${req.user!.display_name} replied to your comment on "${project.title}"`,
    });
  } else {
    createNotification({
      recipientId: project.author_id,
      actorId: req.user!.id,
      type: 'comment',
      projectId,
      commentId: id,
      message: `${req.user!.display_name} commented on "${project.title}"`,
    });
  }

  const created = db
    .prepare(`
      SELECT c.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url
      FROM project_comments c JOIN profiles p ON p.id = c.author_id
      WHERE c.id = ?
    `)
    .get(id) as Record<string, unknown>;

  res.status(201).json({
    comment: {
      id: String(created.id),
      project_id: String(created.project_id),
      author_id: String(created.author_id),
      parent_id: created.parent_id ? String(created.parent_id) : null,
      body: String(created.body),
      likes_count: 0,
      created_at: String(created.created_at),
      updated_at: String(created.updated_at),
      viewer_liked: false,
      author: {
        id: String(created.author_id),
        username: String(created.author_username),
        display_name: String(created.author_display_name),
        avatar_url: String(created.author_avatar_url || ''),
      },
    },
  });
});

app.patch('/api/comments/:id', requireAuth, (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const body = String(req.body?.body || '').trim();
  if (body.length < 1 || body.length > 2000) {
    res.status(400).json({ error: 'Comment must be 1–2000 characters.' });
    return;
  }
  const existing = db
    .prepare('SELECT author_id FROM project_comments WHERE id = ? AND is_deleted = 0')
    .get(id) as { author_id: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Comment not found.' });
    return;
  }
  if (existing.author_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  db.prepare(
    "UPDATE project_comments SET body = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(body, id);
  res.json({ ok: true, body });
});

app.delete('/api/comments/:id', requireAuth, (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const existing = db
    .prepare('SELECT author_id, project_id FROM project_comments WHERE id = ? AND is_deleted = 0')
    .get(id) as { author_id: string; project_id: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Comment not found.' });
    return;
  }
  if (existing.author_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  db.prepare('UPDATE project_comments SET is_deleted = 1 WHERE id = ?').run(id);
  db.prepare(
    'UPDATE projects SET comments_count = MAX(0, comments_count - 1) WHERE id = ?'
  ).run(existing.project_id);
  res.json({ ok: true });
});

app.post('/api/comments/:id/like', requireAuth, (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const existing = db
    .prepare('SELECT id FROM comment_likes WHERE comment_id = ? AND user_id = ?')
    .get(id, req.user!.id) as { id: string } | undefined;

  if (existing) {
    db.prepare('DELETE FROM comment_likes WHERE id = ?').run(existing.id);
    db.prepare(
      'UPDATE project_comments SET likes_count = MAX(0, likes_count - 1) WHERE id = ?'
    ).run(id);
  } else {
    db.prepare(
      'INSERT INTO comment_likes (id, comment_id, user_id) VALUES (?, ?, ?)'
    ).run(crypto.randomUUID(), id, req.user!.id);
    db.prepare(
      'UPDATE project_comments SET likes_count = likes_count + 1 WHERE id = ?'
    ).run(id);
  }

  const row = db
    .prepare('SELECT likes_count FROM project_comments WHERE id = ?')
    .get(id) as { likes_count: number } | undefined;
  res.json({ liked: !existing, likes_count: row?.likes_count ?? 0 });
});

// ----------------------------------------------------------------------------
// SNIPPETS, COLLECTIONS, PERSONAL LIBRARY & LEARNING PROGRESS
// ----------------------------------------------------------------------------
app.get('/api/snippets', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare('SELECT * FROM code_snippets WHERE author_id = ? ORDER BY updated_at DESC')
    .all(req.user!.id) as Record<string, unknown>[];
  res.json({
    snippets: rows.map((r) => ({ ...r, tags: parseTags(r.tags) })),
  });
});

app.post('/api/snippets', requireAuth, (req: AuthedRequest, res) => {
  const title = String(req.body?.title || '').trim();
  const description = String(req.body?.description || '').trim().slice(0, 500);
  const htmlCode = String(req.body?.html_code || '');
  const cssCode = String(req.body?.css_code || '');
  const jsCode = String(req.body?.js_code || '');
  const tags = parseTags(req.body?.tags);
  const visibility =
    req.body?.visibility === 'public' ? 'public' : 'private';

  if (title.length < 1 || title.length > 120) {
    res.status(400).json({ error: 'Snippet title is required.' });
    return;
  }

  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO code_snippets (
      id, author_id, title, description, html_code, css_code, js_code, tags, visibility
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user!.id,
    title,
    description,
    htmlCode,
    cssCode,
    jsCode,
    JSON.stringify(tags),
    visibility
  );
  const created = db
    .prepare('SELECT * FROM code_snippets WHERE id = ?')
    .get(id) as Record<string, unknown>;
  res.status(201).json({
    snippet: { ...created, tags: parseTags(created.tags) },
  });
});

app.delete('/api/snippets/:id', requireAuth, (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const existing = db
    .prepare('SELECT author_id FROM code_snippets WHERE id = ?')
    .get(id) as { author_id: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Snippet not found.' });
    return;
  }
  if (existing.author_id !== req.user!.id) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  db.prepare('DELETE FROM code_snippets WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.get('/api/library', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;

  const bookmarkedRows = db
    .prepare(`
      SELECT pr.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url
      FROM project_bookmarks b
      JOIN projects pr ON pr.id = b.project_id
      JOIN profiles p ON p.id = pr.author_id
      WHERE b.user_id = ? AND (pr.visibility = 'public' OR pr.author_id = ?)
      ORDER BY b.created_at DESC
    `)
    .all(userId, userId) as Record<string, unknown>[];

  const recentRows = db
    .prepare(`
      SELECT pr.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url, MAX(v.viewed_at) AS last_viewed
      FROM project_views_log v
      JOIN projects pr ON pr.id = v.project_id
      JOIN profiles p ON p.id = pr.author_id
      WHERE v.user_id = ? AND (pr.visibility = 'public' OR pr.author_id = ?)
      GROUP BY pr.id
      ORDER BY last_viewed DESC
      LIMIT 12
    `)
    .all(userId, userId) as Record<string, unknown>[];

  const snippets = db
    .prepare('SELECT * FROM code_snippets WHERE author_id = ? ORDER BY updated_at DESC')
    .all(userId) as Record<string, unknown>[];

  const collections = db
    .prepare('SELECT * FROM collections WHERE owner_id = ? ORDER BY updated_at DESC')
    .all(userId) as Record<string, unknown>[];

  const collectionsWithItems = collections.map((c) => {
    const items = db
      .prepare(`
        SELECT pr.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url
        FROM collection_items ci
        JOIN projects pr ON pr.id = ci.project_id
        JOIN profiles p ON p.id = pr.author_id
        WHERE ci.collection_id = ? AND (pr.visibility = 'public' OR pr.author_id = ?)
        ORDER BY ci.added_at DESC
      `)
      .all(String(c.id), userId) as Record<string, unknown>[];
    return {
      ...c,
      items: items.map((r) => formatProjectRow(r, userId)),
    };
  });

  const completedLessons = db
    .prepare('SELECT lesson_id, completed_at FROM learning_progress WHERE user_id = ?')
    .all(userId);

  res.json({
    bookmarks: bookmarkedRows.map((r) => formatProjectRow(r, userId)),
    recentlyViewed: recentRows.map((r) => formatProjectRow(r, userId)),
    snippets: snippets.map((s) => ({ ...s, tags: parseTags(s.tags) })),
    collections: collectionsWithItems,
    completedLessons,
  });
});

app.post('/api/collections', requireAuth, (req: AuthedRequest, res) => {
  const name = String(req.body?.name || '').trim();
  const description = String(req.body?.description || '').trim().slice(0, 300);
  const visibility =
    req.body?.visibility === 'public' ? 'public' : 'private';
  if (name.length < 1 || name.length > 80) {
    res.status(400).json({ error: 'Collection name must be 1–80 characters.' });
    return;
  }
  const id = crypto.randomUUID();
  db.prepare(
    'INSERT INTO collections (id, owner_id, name, description, visibility) VALUES (?, ?, ?, ?, ?)'
  ).run(id, req.user!.id, name, description, visibility);
  const row = db.prepare('SELECT * FROM collections WHERE id = ?').get(id);
  res.status(201).json({ collection: { ...(row as object), items: [] } });
});

app.post('/api/collections/:id/items', requireAuth, (req: AuthedRequest, res) => {
  const collectionId = String(req.params.id);
  const projectId = String(req.body?.project_id || '');
  const col = db
    .prepare('SELECT owner_id FROM collections WHERE id = ?')
    .get(collectionId) as { owner_id: string } | undefined;
  if (!col || col.owner_id !== req.user!.id) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  db.prepare(
    'INSERT OR IGNORE INTO collection_items (id, collection_id, project_id) VALUES (?, ?, ?)'
  ).run(crypto.randomUUID(), collectionId, projectId);
  res.json({ ok: true });
});

app.delete(
  '/api/collections/:id/items/:projectId',
  requireAuth,
  (req: AuthedRequest, res) => {
    const collectionId = String(req.params.id);
    const projectId = String(req.params.projectId);
    const col = db
      .prepare('SELECT owner_id FROM collections WHERE id = ?')
      .get(collectionId) as { owner_id: string } | undefined;
    if (!col || col.owner_id !== req.user!.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    db.prepare(
      'DELETE FROM collection_items WHERE collection_id = ? AND project_id = ?'
    ).run(collectionId, projectId);
    res.json({ ok: true });
  }
);

app.delete('/api/collections/:id', requireAuth, (req: AuthedRequest, res) => {
  const collectionId = String(req.params.id);
  const col = db
    .prepare('SELECT owner_id FROM collections WHERE id = ?')
    .get(collectionId) as { owner_id: string } | undefined;
  if (!col || col.owner_id !== req.user!.id) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  db.prepare('DELETE FROM collections WHERE id = ?').run(collectionId);
  res.json({ ok: true });
});

app.get('/api/learning-progress', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare('SELECT lesson_id, completed_at FROM learning_progress WHERE user_id = ?')
    .all(req.user!.id);
  res.json({ progress: rows });
});

app.post('/api/learning-progress/toggle', requireAuth, (req: AuthedRequest, res) => {
  const lessonId = String(req.body?.lesson_id || '').trim();
  if (!lessonId) {
    res.status(400).json({ error: 'lesson_id is required.' });
    return;
  }
  const existing = db
    .prepare('SELECT id FROM learning_progress WHERE user_id = ? AND lesson_id = ?')
    .get(req.user!.id, lessonId) as { id: string } | undefined;

  if (existing) {
    db.prepare('DELETE FROM learning_progress WHERE id = ?').run(existing.id);
    res.json({ completed: false });
  } else {
    db.prepare(
      'INSERT INTO learning_progress (id, user_id, lesson_id) VALUES (?, ?, ?)'
    ).run(crypto.randomUUID(), req.user!.id, lessonId);
    res.json({ completed: true });
  }
});

// ----------------------------------------------------------------------------
// NOTIFICATIONS & SSE REAL-TIME STREAM
// ----------------------------------------------------------------------------
app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare(`
      SELECT n.*, p.username AS actor_username, p.display_name AS actor_display_name, p.avatar_url AS actor_avatar_url
      FROM notifications n
      JOIN profiles p ON p.id = n.actor_id
      WHERE n.recipient_id = ?
      ORDER BY n.created_at DESC
      LIMIT 40
    `)
    .all(req.user!.id);
  res.json({ notifications: rows });
});

app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE recipient_id = ?').run(
    req.user!.id
  );
  res.json({ ok: true });
});

app.patch('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
  db.prepare(
    'UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_id = ?'
  ).run(String(req.params.id), req.user!.id);
  res.json({ ok: true });
});

app.get('/api/notifications/stream', requireAuth, (req: AuthedRequest, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const userId = req.user!.id;
  registerSseClient(userId, res);

  const heartbeat = setInterval(() => {
    res.write(': keepalive\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    unregisterSseClient(userId, res);
  });
});

// ----------------------------------------------------------------------------
// CREATOR STUDIO SUMMARY
// ----------------------------------------------------------------------------
app.get('/api/studio/summary', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const projectRows = db
    .prepare(`
      SELECT pr.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url
      FROM projects pr JOIN profiles p ON p.id = pr.author_id
      WHERE pr.author_id = ?
      ORDER BY pr.updated_at DESC
    `)
    .all(userId) as Record<string, unknown>[];

  const followersCount = (
    db
      .prepare('SELECT COUNT(*) AS count FROM follows WHERE following_id = ?')
      .get(userId) as { count: number }
  ).count;

  const recentComments = db
    .prepare(`
      SELECT c.id, c.body, c.created_at, pr.id AS project_id, pr.title AS project_title,
             p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url
      FROM project_comments c
      JOIN projects pr ON pr.id = c.project_id
      JOIN profiles p ON p.id = c.author_id
      WHERE pr.author_id = ? AND c.is_deleted = 0
      ORDER BY c.created_at DESC
      LIMIT 12
    `)
    .all(userId);

  const totalViews = projectRows.reduce((s, r) => s + Number(r.views_count || 0), 0);
  const totalLikes = projectRows.reduce((s, r) => s + Number(r.likes_count || 0), 0);

  res.json({
    stats: {
      total_projects: projectRows.length,
      total_views: totalViews,
      total_likes: totalLikes,
      followers_count: followersCount,
    },
    projects: projectRows.map((r) => formatProjectRow(r, userId)),
    recentComments,
  });
});

// ----------------------------------------------------------------------------
// GLOBAL SEARCH
// ----------------------------------------------------------------------------
app.get('/api/search', attachOptionalUser, (req: AuthedRequest, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim();
  const sort = String(req.query.sort || 'popular');

  if (!q && !category) {
    res.json({ projects: [], users: [], snippets: [] });
    return;
  }

  const like = `%${q}%`;
  let orderSql = 'pr.likes_count DESC, pr.views_count DESC';
  if (sort === 'newest') orderSql = 'pr.created_at DESC';
  else if (sort === 'likes') orderSql = 'pr.likes_count DESC';
  else if (sort === 'views') orderSql = 'pr.views_count DESC';

  const projectRows = db
    .prepare(`
      SELECT pr.*, p.username AS author_username, p.display_name AS author_display_name, p.avatar_url AS author_avatar_url
      FROM projects pr JOIN profiles p ON p.id = pr.author_id
      WHERE pr.visibility = 'public'
        ${category ? 'AND pr.category = ?' : ''}
        ${q ? 'AND (LOWER(pr.title) LIKE ? OR LOWER(pr.description) LIKE ? OR LOWER(pr.tags) LIKE ?)' : ''}
      ORDER BY ${orderSql}
      LIMIT 20
    `)
    .all(
      ...(category ? [category] : []),
      ...(q ? [like, like, like] : [])
    ) as Record<string, unknown>[];

  const users = q
    ? db
        .prepare(`
          SELECT id, username, display_name, avatar_url, bio, created_at
          FROM profiles
          WHERE is_suspended = 0 AND (LOWER(username) LIKE ? OR LOWER(display_name) LIKE ? OR LOWER(bio) LIKE ?)
          LIMIT 12
        `)
        .all(like, like, like)
    : [];

  const snippets = q
    ? (
        db
          .prepare(`
            SELECT s.*, p.username AS author_username, p.display_name AS author_display_name
            FROM code_snippets s JOIN profiles p ON p.id = s.author_id
            WHERE (s.visibility = 'public' ${req.user ? 'OR s.author_id = ?' : ''})
              AND (LOWER(s.title) LIKE ? OR LOWER(s.description) LIKE ? OR LOWER(s.tags) LIKE ?)
            LIMIT 12
          `)
          .all(...(req.user ? [req.user.id] : []), like, like, like) as Record<
          string,
          unknown
        >[]
      ).map((s) => ({ ...s, tags: parseTags(s.tags) }))
    : [];

  res.json({
    projects: projectRows.map((r) => formatProjectRow(r, req.user?.id)),
    users,
    snippets,
  });
});

// ----------------------------------------------------------------------------
// REPORTS & ADMIN MODERATION
// ----------------------------------------------------------------------------
app.post('/api/reports', requireAuth, (req: AuthedRequest, res) => {
  if (!checkRateLimit(`report:${req.user!.id}`, 5, 60_000)) {
    res.status(429).json({ error: 'Report limit reached. Please wait a minute.' });
    return;
  }
  const targetType = String(req.body?.target_type || '');
  const targetId = String(req.body?.target_id || '');
  const reason = String(req.body?.reason || '').trim();

  if (!['project', 'comment', 'user'].includes(targetType)) {
    res.status(400).json({ error: 'Invalid report target type.' });
    return;
  }
  if (!targetId || reason.length < 3 || reason.length > 1000) {
    res.status(400).json({ error: 'Please provide a clear reason (3–1000 characters).' });
    return;
  }

  const id = crypto.randomUUID();
  db.prepare(
    'INSERT INTO reports (id, reporter_id, target_type, target_id, reason) VALUES (?, ?, ?, ?, ?)'
  ).run(id, req.user!.id, targetType, targetId, reason);
  res.status(201).json({ ok: true, id });
});

app.get('/api/admin/bootstrap-status', requireAuth, (req: AuthedRequest, res) => {
  const adminCount = (
    db.prepare("SELECT COUNT(*) AS count FROM profiles WHERE role = 'admin'").get() as {
      count: number;
    }
  ).count;
  res.json({
    hasAdmin: adminCount > 0,
    passcodeConfigured: Boolean(process.env.ADMIN_PASSCODE),
    isAdmin: req.user?.role === 'admin',
  });
});

app.post('/api/admin/claim', requireAuth, (req: AuthedRequest, res) => {
  const providedPasscode = String(req.body?.passcode || '');
  const envPasscode = process.env.ADMIN_PASSCODE;
  const adminCount = (
    db.prepare("SELECT COUNT(*) AS count FROM profiles WHERE role = 'admin'").get() as {
      count: number;
    }
  ).count;

  if (envPasscode) {
    const a = Buffer.from(providedPasscode);
    const b = Buffer.from(envPasscode);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(403).json({ error: 'Invalid administrator passcode.' });
      return;
    }
  } else if (adminCount > 0) {
    res.status(403).json({
      error: 'An administrator has already claimed access on this instance.',
    });
    return;
  }

  db.prepare("UPDATE profiles SET role = 'admin' WHERE id = ?").run(req.user!.id);
  res.json({ ok: true, role: 'admin' });
});

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const stats = {
    total_users: (
      db.prepare('SELECT COUNT(*) AS count FROM profiles').get() as { count: number }
    ).count,
    total_projects: (
      db.prepare('SELECT COUNT(*) AS count FROM projects').get() as { count: number }
    ).count,
    total_comments: (
      db
        .prepare('SELECT COUNT(*) AS count FROM project_comments WHERE is_deleted = 0')
        .get() as { count: number }
    ).count,
    open_reports: (
      db
        .prepare("SELECT COUNT(*) AS count FROM reports WHERE status = 'open'")
        .get() as { count: number }
    ).count,
  };

  const recentUsers = db
    .prepare(
      'SELECT id, email, username, display_name, avatar_url, role, is_suspended, created_at FROM profiles ORDER BY created_at DESC LIMIT 25'
    )
    .all();

  const reports = db
    .prepare(`
      SELECT r.*, p.username AS reporter_username, p.display_name AS reporter_display_name
      FROM reports r
      JOIN profiles p ON p.id = r.reporter_id
      ORDER BY CASE WHEN r.status = 'open' THEN 0 ELSE 1 END, r.created_at DESC
      LIMIT 40
    `)
    .all();

  const recentProjects = db
    .prepare(`
      SELECT pr.id, pr.title, pr.category, pr.visibility, pr.likes_count, pr.views_count, pr.created_at,
             p.username AS author_username, p.display_name AS author_display_name
      FROM projects pr JOIN profiles p ON p.id = pr.author_id
      ORDER BY pr.created_at DESC
      LIMIT 30
    `)
    .all();

  const categories = db.prepare('SELECT * FROM categories ORDER BY name ASC').all();

  res.json({ stats, recentUsers, reports, recentProjects, categories });
});

app.patch('/api/admin/reports/:id', requireAdmin, (req: AuthedRequest, res) => {
  const status = String(req.body?.status || '');
  if (!['open', 'resolved', 'dismissed'].includes(status)) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  db.prepare(
    "UPDATE reports SET status = ?, reviewed_by = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(status, req.user!.id, String(req.params.id));
  res.json({ ok: true });
});

app.patch('/api/admin/users/:id/suspend', requireAdmin, (req: AuthedRequest, res) => {
  const targetId = String(req.params.id);
  if (targetId === req.user!.id) {
    res.status(400).json({ error: 'Cannot suspend your own admin account.' });
    return;
  }
  const suspend = Boolean(req.body?.suspend);
  db.prepare('UPDATE profiles SET is_suspended = ? WHERE id = ?').run(
    suspend ? 1 : 0,
    targetId
  );
  if (suspend) {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetId);
  }
  res.json({ ok: true, is_suspended: suspend });
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const name = String(req.body?.name || '').trim();
  const description = String(req.body?.description || '').trim();
  if (name.length < 2 || name.length > 48) {
    res.status(400).json({ error: 'Category name must be 2–48 characters.' });
    return;
  }
  db.prepare('INSERT OR REPLACE INTO categories (name, description) VALUES (?, ?)').run(
    name,
    description
  );
  res.status(201).json({ ok: true, name, description });
});

// ----------------------------------------------------------------------------
// SERVER-SIDE GEMINI AI CODING ASSISTANT
// ----------------------------------------------------------------------------
async function callGeminiWithRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isTransient = /\b(500|502|503|504|ETIMEDOUT|ECONNRESET|unavailable)\b/i.test(msg);
    if (!isTransient) throw err;
    await new Promise((resolve) => setTimeout(resolve, 600));
    return await fn();
  }
}

app.post('/api/ai/assistant', attachOptionalUser, async (req: AuthedRequest, res) => {
  const prompt = String(req.body?.prompt || '').trim();
  const mentor = String(req.body?.mentor || 'Monkey D. Luffy').trim();
  const codeContext = String(req.body?.codeContext || '').slice(0, 8000);
  const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];

  if (!prompt || prompt.length > 4000) {
    res.status(400).json({ error: 'Please enter a coding question (max 4000 characters).' });
    return;
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    res.status(503).json({
      error:
        'AI Mentor is not configured yet. Add AI_MENTOR_API_KEY in Settings > Secrets to enable live Gemini responses.',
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
          ('role' in m) &&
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

    res.json({
      reply: response.text || 'No response generated.',
      mentor,
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Failed to reach AI model.';
    if (/API_KEY_INVALID|PERMISSION_DENIED|\b400\b|\b403\b/i.test(rawMsg)) {
      res.status(403).json({
        error: 'Gemini API key was rejected. Verify AI_MENTOR_API_KEY in Settings > Secrets.',
      });
      return;
    }
    if (/RESOURCE_EXHAUSTED|\b429\b/i.test(rawMsg)) {
      res.status(429).json({
        error: 'Gemini API rate limit or quota exceeded. Please try again shortly.',
      });
      return;
    }
    res.status(502).json({ error: rawMsg });
  }
});

// ----------------------------------------------------------------------------
// VITE DEV MIDDLEWARE / PRODUCTION STATIC SPA
// ----------------------------------------------------------------------------
async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Grand Line Academy server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
