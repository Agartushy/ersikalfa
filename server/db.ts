import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { SEED_PROFILES, SEED_PROJECTS } from './seedData.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(path.resolve(UPLOADS_DIR, 'avatars'), { recursive: true });
fs.mkdirSync(path.resolve(UPLOADS_DIR, 'thumbnails'), { recursive: true });

export const db = new DatabaseSync(path.resolve(DATA_DIR, 'grand_line.db'));
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password: string, saltHex?: string): string {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHex, 'hex');
  if (derivedBuf.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      email_verified INTEGER NOT NULL DEFAULT 0,
      verification_token TEXT,
      reset_token TEXT,
      reset_expires_at TEXT,
      username TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      avatar_url TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'moderator', 'admin')),
      is_suspended INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      author_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      html_code TEXT NOT NULL DEFAULT '',
      css_code TEXT NOT NULL DEFAULT '',
      js_code TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Educational Examples',
      tags TEXT NOT NULL DEFAULT '[]',
      cover_url TEXT NOT NULL DEFAULT '',
      visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
      is_featured INTEGER NOT NULL DEFAULT 0,
      views_count INTEGER NOT NULL DEFAULT 0,
      likes_count INTEGER NOT NULL DEFAULT 0,
      bookmarks_count INTEGER NOT NULL DEFAULT 0,
      comments_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS project_likes (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (project_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS project_bookmarks (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (project_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS project_views_log (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      viewed_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS project_comments (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      author_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      parent_id TEXT REFERENCES project_comments(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      likes_count INTEGER NOT NULL DEFAULT 0,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS comment_likes (
      id TEXT PRIMARY KEY,
      comment_id TEXT NOT NULL REFERENCES project_comments(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (comment_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS follows (
      id TEXT PRIMARY KEY,
      follower_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      following_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (follower_id, following_id),
      CHECK (follower_id <> following_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      recipient_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      actor_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK (type IN ('like', 'comment', 'reply', 'follow', 'publish')),
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      comment_id TEXT REFERENCES project_comments(id) ON DELETE CASCADE,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('public', 'private')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS collection_items (
      id TEXT PRIMARY KEY,
      collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      added_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (collection_id, project_id)
    );

    CREATE TABLE IF NOT EXISTS learning_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      lesson_id TEXT NOT NULL,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, lesson_id)
    );

    CREATE TABLE IF NOT EXISTS code_snippets (
      id TEXT PRIMARY KEY,
      author_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      html_code TEXT NOT NULL DEFAULT '',
      css_code TEXT NOT NULL DEFAULT '',
      js_code TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '[]',
      visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('public', 'private')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      reporter_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL CHECK (target_type IN ('project', 'comment', 'user')),
      target_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
      reviewed_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      name TEXT PRIMARY KEY,
      description TEXT NOT NULL DEFAULT ''
    );
  `);

  const defaultCategories = [
    ['Personal Websites', 'Personal developer bios, link pages, and digital gardens'],
    ['Anime Websites', 'Anime-inspired fan sites, character tributes, and visual experiences'],
    ['Portfolios', 'Creative showcases, case-study layouts, and CV pages'],
    ['Landing Pages', 'Product launches, hero sections, and marketing templates'],
    ['Forms', 'Accessible inputs, multi-step signups, and validation patterns'],
    ['UI Components', 'Cards, navigation bars, modals, and reusable CSS components'],
    ['Experiments', 'Canvas graphics, animations, and interactive prototypes'],
    ['Educational Examples', 'Focused HTML/CSS/JS lessons and reference demonstrations'],
  ];

  const insertCat = db.prepare(
    'INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)'
  );
  for (const [name, desc] of defaultCategories) {
    insertCat.run(name, desc);
  }

  const profileCount = db.prepare('SELECT COUNT(*) AS count FROM profiles').get() as {
    count: number;
  };
  if (profileCount.count === 0) {
    const insertProfile = db.prepare(`
      INSERT INTO profiles (
        id, email, password_hash, email_verified, username, display_name, avatar_url, bio, role
      ) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?)
    `);
    for (const p of SEED_PROFILES) {
      // Mentor showcase profiles use locked random hashes (not password-loginable directly)
      const lockedHash = hashPassword(crypto.randomBytes(32).toString('hex'));
      insertProfile.run(
        p.id,
        p.email,
        lockedHash,
        p.username,
        p.display_name,
        p.avatar_url,
        p.bio,
        p.role
      );
    }

    const insertProject = db.prepare(`
      INSERT INTO projects (
        id, author_id, title, description, html_code, css_code, js_code,
        category, tags, cover_url, visibility, is_featured, views_count, likes_count, bookmarks_count, comments_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const proj of SEED_PROJECTS) {
      insertProject.run(
        proj.id,
        proj.author_id,
        proj.title,
        proj.description,
        proj.html_code,
        proj.css_code,
        proj.js_code,
        proj.category,
        JSON.stringify(proj.tags),
        proj.cover_url,
        proj.visibility,
        proj.is_featured ? 1 : 0,
        proj.views_count,
        0,
        0,
        0
      );
    }

    // Seed organic mentor interactions (likes, follows, comments) so rankings & threads work out of the box
    const likePairs: [string, string][] = [
      ['22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111102'],
      ['22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111103'],
      ['22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111104'],
      ['22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101'],
      ['22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111104'],
      ['22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101'],
      ['22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111103'],
    ];
    const insertLike = db.prepare(
      'INSERT OR IGNORE INTO project_likes (id, project_id, user_id) VALUES (?, ?, ?)'
    );
    const incLike = db.prepare(
      'UPDATE projects SET likes_count = likes_count + 1 WHERE id = ?'
    );
    for (const [pid, uid] of likePairs) {
      insertLike.run(crypto.randomUUID(), pid, uid);
      incLike.run(pid);
    }

    const insertFollow = db.prepare(
      'INSERT OR IGNORE INTO follows (id, follower_id, following_id) VALUES (?, ?, ?)'
    );
    insertFollow.run(
      crypto.randomUUID(),
      '11111111-1111-4111-8111-111111111102',
      '11111111-1111-4111-8111-111111111101'
    );
    insertFollow.run(
      crypto.randomUUID(),
      '11111111-1111-4111-8111-111111111103',
      '11111111-1111-4111-8111-111111111101'
    );
    insertFollow.run(
      crypto.randomUUID(),
      '11111111-1111-4111-8111-111111111101',
      '11111111-1111-4111-8111-111111111102'
    );

    const commentId1 = '33333333-3333-4333-8333-333333333301';
    const insertComment = db.prepare(`
      INSERT INTO project_comments (id, project_id, author_id, parent_id, body, likes_count)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertComment.run(
      commentId1,
      '22222222-2222-4222-8222-222222222201',
      '11111111-1111-4111-8111-111111111102',
      null,
      'Clean semantic structure on the crew grid. Try opening it in the Playground and testing mobile widths.',
      2
    );
    insertComment.run(
      '33333333-3333-4333-8333-333333333302',
      '22222222-2222-4222-8222-222222222201',
      '11111111-1111-4111-8111-111111111101',
      commentId1,
      'Appreciate it Zoro! Keeping the markup minimal makes CSS Grid effortless.',
      1
    );
    db.prepare('UPDATE projects SET comments_count = 2 WHERE id = ?').run(
      '22222222-2222-4222-8222-222222222201'
    );
  }
}
