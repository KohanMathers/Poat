import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { config, paths } from './config.ts';

fs.mkdirSync(config.dataDir, { recursive: true });
fs.mkdirSync(paths.uploads, { recursive: true });
fs.mkdirSync(paths.fonts, { recursive: true });

export const db = new DatabaseSync(paths.db);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name          TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at    INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS designs (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title      TEXT NOT NULL,
    width      REAL NOT NULL,
    height     REAL NOT NULL,
    doc        TEXT NOT NULL,
    thumbnail  TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS designs_by_user ON designs(user_id, updated_at DESC);

  CREATE TABLE IF NOT EXISTS uploads (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    mime       TEXT NOT NULL,
    size       INTEGER NOT NULL,
    width      INTEGER,
    height     INTEGER,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS uploads_by_user ON uploads(user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS fonts (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    family     TEXT NOT NULL,
    file       TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS brand_kits (
    user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    colors     TEXT NOT NULL DEFAULT '[]',
    heading    TEXT,
    body       TEXT,
    logos      TEXT NOT NULL DEFAULT '[]',
    updated_at INTEGER NOT NULL
  );
`);

function addColumn(table: string, column: string, type: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
}
addColumn('designs', 'share_id', 'TEXT');
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS designs_by_share ON designs(share_id) WHERE share_id IS NOT NULL');

db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
