/**
 * Embedded copy of db/schema.sql. Kept in sync with the SQL file used by Wrangler
 * D1. Run once per Worker isolate by d1Repo (idempotent CREATE TABLE IF NOT EXISTS).
 */
export const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL DEFAULT 'Team Q&A',
  host_token TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'live',
  scheduled_for TEXT,
  reveal_mode TEXT NOT NULL DEFAULT 'all',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  body TEXT NOT NULL,
  nickname TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  revealed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS upvotes (
  question_id TEXT NOT NULL,
  client_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (question_id, client_id),
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reactions (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  emoji TEXT NOT NULL,
  client_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_questions_room ON questions(room_id);
CREATE INDEX IF NOT EXISTS idx_questions_room_status ON questions(room_id, status);
CREATE INDEX IF NOT EXISTS idx_upvotes_question ON upvotes(question_id);
CREATE INDEX IF NOT EXISTS idx_reactions_room ON reactions(room_id, created_at);
`;
