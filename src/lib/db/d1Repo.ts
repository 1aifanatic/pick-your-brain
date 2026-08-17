/**
 * Cloudflare D1 repository. Active on Workers when the DB binding is present
 * (see getRepo() in ./index.ts). Mirrors memRepo's behaviour against D1.
 */
import type { Repo, RoomRow } from "./types";
import type {
  AddQuestionInput,
  CreateRoomInput,
  ToggleResult,
  UpdateRoomInput,
} from "./types";
import type { Question, QuestionStatus, RoomState } from "@/lib/types";
import { newId, newRoomCode, newToken } from "@/lib/ids";
import { sortQuestions, toReaction, toRoom } from "./types";
import { SCHEMA_SQL } from "./schema";

type D1PreparedStatement = {
  bind: (...values: unknown[]) => D1PreparedStatement;
  all: <T = unknown>() => Promise<{ results: T[] }>;
  first: <T = unknown>() => Promise<T | null>;
  run: () => Promise<unknown>;
};

export type D1Database = {
  prepare: (sql: string) => D1PreparedStatement;
  batch: (statements: D1PreparedStatement[]) => Promise<unknown[]>;
};

const bootstrapped = new WeakSet<D1Database>();
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function isRoomExpired(createdAt?: string | null): boolean {
  if (!createdAt) return false;
  const t = new Date(createdAt).getTime();
  if (Number.isNaN(t)) return false;
  return Date.now() - t > THIRTY_DAYS_MS;
}

export function makeD1Repo(db: D1Database): Repo {
  async function get<T>(sql: string, params: unknown[] = []) {
    return (await db.prepare(sql).bind(...params).first<T>()) ?? null;
  }
  async function all<T>(sql: string, params: unknown[] = []) {
    const r = await db.prepare(sql).bind(...params).all<T>();
    return r.results;
  }
  async function run(sql: string, params: unknown[] = []) {
    await db.prepare(sql).bind(...params).run();
  }

    async function ensureBootstrapped() {
      if (bootstrapped.has(db)) return;
      // SCHEMA_SQL is fully idempotent (CREATE ... IF NOT EXISTS).
      await db.batch(
        SCHEMA_SQL.split(/;\s*\n/)
          .map((s) => s.trim())
          .filter((s) => s.length > 0 && !/^PRAGMA/i.test(s))
          .map((stmt) => db.prepare(`${stmt};`)),
      );
      // Self-healing migrations for DBs created before a column existed. Each is
      // independently guarded so one already-applied ALTER can't skip the rest.
      try {
        await run("ALTER TABLE rooms ADD COLUMN scheduled_for TEXT");
      } catch {
        /* column already present */
      }
      try {
        await run("ALTER TABLE rooms ADD COLUMN reveal_mode TEXT NOT NULL DEFAULT 'all'");
      } catch {
        /* column already present */
      }
      try {
        await run("ALTER TABLE questions ADD COLUMN revealed INTEGER NOT NULL DEFAULT 0");
      } catch {
        /* column already present */
      }
      // best-effort prune of stale reactions
      try {
        await run("DELETE FROM reactions WHERE created_at < datetime('now','-5 minutes')");
      } catch {
        /* non-fatal */
      }
      bootstrapped.add(db);
    }

  return {
    async createRoom(input: CreateRoomInput) {
      await ensureBootstrapped();
      const id = newId();
      const code = newRoomCode();
      const hostToken = newToken();
      const status: RoomRow["status"] =
        input.scheduledFor && new Date(input.scheduledFor).getTime() > Date.now()
          ? "scheduled"
          : "live";
      await run(
        `INSERT INTO rooms (id, code, title, host_token, status, scheduled_for) VALUES (?, ?, ?, ?, ?, ?)`,
        [id, code, input.title, hostToken, status, input.scheduledFor],
      );
      return {
        code,
        title: input.title,
        hostToken,
        status,
        scheduledFor: input.scheduledFor,
      };
    },

    async getRoom(code: string) {
      await ensureBootstrapped();
      const room = await get<RoomRow>("SELECT * FROM rooms WHERE code = ?", [code]);
      if (!room) return null;
      if (room.status !== "archived" && isRoomExpired(room.created_at)) {
        room.status = "archived";
        run("UPDATE rooms SET status = 'archived' WHERE id = ?", [room.id]).catch(() => {});
      }
      return room;
    },

    async getRoomState(code: string, clientId: string): Promise<RoomState | null> {
      await ensureBootstrapped();
      const room = await get<RoomRow>("SELECT * FROM rooms WHERE code = ?", [code]);
      if (!room) return null;
      if (room.status !== "archived" && isRoomExpired(room.created_at)) {
        room.status = "archived";
        run("UPDATE rooms SET status = 'archived' WHERE id = ?", [room.id]).catch(() => {});
      }

      const rows = await all<{
        id: string;
        body: string;
        nickname: string | null;
        status: QuestionStatus;
        revealed: number | null;
        created_at: string;
        upvotes: number;
        mine: number;
      }>(
        `SELECT q.id, q.body, q.nickname, q.status, q.revealed, q.created_at,
                COUNT(u.question_id) AS upvotes,
                MAX(CASE WHEN u.client_id = ? THEN 1 ELSE 0 END) AS mine
         FROM questions q
         LEFT JOIN upvotes u ON u.question_id = q.id
         WHERE q.room_id = ?
         GROUP BY q.id`,
        [clientId, room.id],
      );
      const questions: Question[] = rows.map((r) => ({
        id: r.id,
        body: r.body,
        nickname: r.nickname,
        status: r.status,
        upvotes: Number(r.upvotes),
        mine: Boolean(r.mine),
        revealed: Boolean(r.revealed),
        createdAt: r.created_at,
      }));

      const reactions = await all<{ id: string; emoji: string; created_at: string }>(
        `SELECT id, emoji, created_at FROM reactions
         WHERE room_id = ? AND created_at >= datetime('now','-20 seconds')
         ORDER BY created_at DESC LIMIT 40`,
        [room.id],
      );

      return {
        room: toRoom(room),
        questions: sortQuestions(questions),
        recentReactions: reactions.map((r) =>
          toReaction({ id: r.id, room_id: room.id, emoji: r.emoji, client_id: null, created_at: r.created_at }),
        ),
      };
    },

    async addQuestion(code: string, input: AddQuestionInput) {
      await ensureBootstrapped();
      const room = await get<RoomRow>(
        "SELECT * FROM rooms WHERE code = ? AND status IN ('live','scheduled')",
        [code],
      );
      if (!room || isRoomExpired(room.created_at)) return null;
      const id = newId();
      await run(
        `INSERT INTO questions (id, room_id, body, nickname, status) VALUES (?, ?, ?, ?, 'open')`,
        [id, room.id, input.body, input.nickname],
      );
      return id;
    },

    async toggleUpvote(code: string, questionId: string, clientId: string) {
      await ensureBootstrapped();
      const room = await get<{ id: string }>("SELECT id FROM rooms WHERE code = ?", [code]);
      if (!room) return null;
      const q = await get<{ id: string }>(
        "SELECT id FROM questions WHERE id = ? AND room_id = ?",
        [questionId, room.id],
      );
      if (!q) return null;
      const existing = await get<{ question_id: string }>(
        "SELECT question_id FROM upvotes WHERE question_id = ? AND client_id = ?",
        [questionId, clientId],
      );
      if (existing) {
        await run("DELETE FROM upvotes WHERE question_id = ? AND client_id = ?", [
          questionId,
          clientId,
        ]);
      } else {
        await run("INSERT INTO upvotes (question_id, client_id) VALUES (?, ?)", [
          questionId,
          clientId,
        ]);
      }
      const count = await get<{ c: number }>(
        "SELECT COUNT(*) AS c FROM upvotes WHERE question_id = ?",
        [questionId],
      );
      const result: ToggleResult = {
        upvotes: Number(count?.c ?? 0),
        mine: !existing,
      };
      return result;
    },

    async addReaction(code: string, emoji: string, clientId: string) {
      await ensureBootstrapped();
      const room = await get<{ id: string }>("SELECT id FROM rooms WHERE code = ?", [code]);
      if (!room) return null;
      const id = newId();
      await run(
        "INSERT INTO reactions (id, room_id, emoji, client_id) VALUES (?, ?, ?, ?)",
        [id, room.id, emoji, clientId],
      );
      return id;
    },

    async updateQuestionStatus(questionId: string, status: QuestionStatus) {
      await ensureBootstrapped();
      const res = await run(
        "UPDATE questions SET status = ? WHERE id = ?",
        [status, questionId],
      ).then(
        () => true,
        () => false,
      );
      if (!res) return false;
      const updated = await get<{ id: string }>(
        "SELECT id FROM questions WHERE id = ? AND status = ?",
        [questionId, status],
      );
      return Boolean(updated);
    },

    async updateRoom(code: string, input: UpdateRoomInput) {
      await ensureBootstrapped();
      const room = await get<RoomRow>("SELECT * FROM rooms WHERE code = ?", [code]);
      if (!room) return null;
      const sets: string[] = [];
      const params: unknown[] = [];
      if (input.status) {
        sets.push("status = ?");
        params.push(input.status);
      }
      if (input.scheduledFor !== undefined) {
        sets.push("scheduled_for = ?");
        params.push(input.scheduledFor);
      }
      if (input.title) {
        sets.push("title = ?");
        params.push(input.title);
      }
      if (input.revealMode) {
        sets.push("reveal_mode = ?");
        params.push(input.revealMode);
      }
      if (sets.length > 0) {
        params.push(code);
        await run(`UPDATE rooms SET ${sets.join(", ")} WHERE code = ?`, params);
      }
      return get<RoomRow>("SELECT * FROM rooms WHERE code = ?", [code]);
    },

    async setRevealed(code: string, questionId: string | null, revealed: boolean) {
      await ensureBootstrapped();
      const room = await get<{ id: string }>("SELECT id FROM rooms WHERE code = ?", [code]);
      if (!room) return null;
      const flag = revealed ? 1 : 0;
      if (questionId) {
        await run("UPDATE questions SET revealed = ? WHERE id = ? AND room_id = ?", [
          flag,
          questionId,
          room.id,
        ]);
      } else {
        await run("UPDATE questions SET revealed = ? WHERE room_id = ?", [flag, room.id]);
      }
      const count = await get<{ c: number }>(
        "SELECT COUNT(*) AS c FROM questions WHERE room_id = ? AND revealed = ?",
        [room.id, flag],
      );
      return Number(count?.c ?? 0);
    },
  };
}
