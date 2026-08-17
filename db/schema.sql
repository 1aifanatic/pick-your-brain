-- Pick Your Brain: D1 schema
-- Rooms, questions, upvotes and reactions for live team Q&A.
-- Keep this file in sync with src/lib/db/d1Repo.ts.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,                 -- internal nanoid
  code TEXT NOT NULL UNIQUE,           -- short 6-char join code (A-Z0-9, no ambig)
  title TEXT NOT NULL DEFAULT 'Team Q&A',
  host_token TEXT NOT NULL,            -- secret host credential (carried in ?h=)
  status TEXT NOT NULL DEFAULT 'live', -- scheduled | live | paused | archived
  scheduled_for TEXT,                  -- ISO datetime for a future event (nullable)
  reveal_mode TEXT NOT NULL DEFAULT 'all', -- all | one (big-screen reveal switch)
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  body TEXT NOT NULL,
  nickname TEXT,                       -- nullable = anonymous
  status TEXT NOT NULL DEFAULT 'open', -- open | starred | answered
  revealed INTEGER NOT NULL DEFAULT 0, -- 1 = pushed to the big screen in reveal_mode 'one'
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

-- One vote per (question, client). clientId is generated client-side and kept
-- in localStorage so a participant can toggle their own vote and we avoid
-- accidental double counts, without requiring accounts.
CREATE TABLE IF NOT EXISTS upvotes (
  question_id TEXT NOT NULL,
  client_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (question_id, client_id),
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

-- Ephemeral fire-and-forget emoji reactions that fuel the big-screen storms.
-- Polled by recency; old rows pruned by a best-effort cleanup on read.
CREATE TABLE IF NOT EXISTS reactions (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  emoji TEXT NOT NULL,                 -- the emoji character fired
  client_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_questions_room ON questions(room_id);
CREATE INDEX IF NOT EXISTS idx_questions_room_status ON questions(room_id, status);
CREATE INDEX IF NOT EXISTS idx_upvotes_question ON upvotes(question_id);
CREATE INDEX IF NOT EXISTS idx_reactions_room ON reactions(room_id, created_at);
