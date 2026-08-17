/**
 * In-memory repository: the fallback for `next dev` when no D1 binding is
 * present. Functionally identical to d1Repo so the app behaves the same locally.
 */
import type {
  AddQuestionInput,
  CreateRoomInput,
  Repo,
  RoomRow,
  ToggleResult,
  UpdateRoomInput,
} from "./types";
import type { QuestionStatus, RoomState } from "@/lib/types";
import { newId, newRoomCode, newToken } from "@/lib/ids";
import { sortQuestions, toReaction, toRoom } from "./types";

interface MemQuestion {
  id: string;
  roomId: string;
  body: string;
  nickname: string | null;
  status: QuestionStatus;
  revealed: boolean;
  createdAt: string; // ISO
}
interface MemReaction {
  id: string;
  roomId: string;
  emoji: string;
  clientId: string | null;
  createdAt: string;
}

function nowIso() {
  return new Date().toISOString();
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function isRoomExpired(createdAt?: string | null): boolean {
  if (!createdAt) return false;
  const t = new Date(createdAt).getTime();
  if (Number.isNaN(t)) return false;
  return Date.now() - t > THIRTY_DAYS_MS;
}

export const memRepo: Repo = (() => {
  const rooms = new Map<string, RoomRow>(); // keyed by code
  const roomIds = new Map<string, string>(); // id -> code
  const questions = new Map<string, MemQuestion>(); // keyed by id
  const upvotes = new Map<string, Set<string>>(); // questionId -> Set<clientId>
  const reactions: MemReaction[] = [];

  return {
    async createRoom(input: CreateRoomInput) {
      const code = newRoomCode();
      const id = newId();
      const status: RoomRow["status"] =
        input.scheduledFor && new Date(input.scheduledFor).getTime() > Date.now()
          ? "scheduled"
          : "live";
      const row: RoomRow = {
        id,
        code,
        title: input.title,
        host_token: newToken(),
        status,
        scheduled_for: input.scheduledFor,
        reveal_mode: "all",
        created_at: nowIso(),
      };
      rooms.set(code, row);
      roomIds.set(id, code);
      return {
        code,
        title: row.title,
        hostToken: row.host_token,
        status: row.status,
        scheduledFor: row.scheduled_for,
      };
    },

    async getRoom(code: string) {
      const room = rooms.get(code) ?? null;
      if (room && room.status !== "archived" && isRoomExpired(room.created_at)) {
        room.status = "archived";
      }
      return room;
    },

    async getRoomState(code: string, clientId: string): Promise<RoomState | null> {
      const room = rooms.get(code);
      if (!room) return null;
      if (room.status !== "archived" && isRoomExpired(room.created_at)) {
        room.status = "archived";
      }
      const qs = [...questions.values()]
        .filter((q) => q.roomId === room.id)
        .map((q) => ({
          id: q.id,
          body: q.body,
          nickname: q.nickname,
          status: q.status,
          upvotes: upvotes.get(q.id)?.size ?? 0,
          mine: upvotes.get(q.id)?.has(clientId) ?? false,
          revealed: q.revealed,
          createdAt: q.createdAt,
        }));
      const cutoff = Date.now() - 20_000;
      const recent = reactions
        .filter((r) => r.roomId === room.id && Date.parse(r.createdAt) >= cutoff)
        .slice(-40)
        .reverse()
        .map((r) => ({ id: r.id, emoji: r.emoji, createdAt: r.createdAt }));
      return {
        room: toRoom(room),
        questions: sortQuestions(qs),
        recentReactions: recent,
      };
    },

    async addQuestion(code: string, input: AddQuestionInput) {
      const room = rooms.get(code);
      if (!room || (room.status !== "live" && room.status !== "scheduled") || isRoomExpired(room.created_at)) return null;
      const id = newId();
      questions.set(id, {
        id,
        roomId: room.id,
        body: input.body,
        nickname: input.nickname,
        status: "open",
        revealed: false,
        createdAt: nowIso(),
      });
      return id;
    },

    async toggleUpvote(code: string, questionId: string, clientId: string) {
      const room = rooms.get(code);
      const q = questions.get(questionId);
      if (!room || !q || q.roomId !== room.id) return null;
      let set = upvotes.get(questionId);
      if (!set) {
        set = new Set();
        upvotes.set(questionId, set);
      }
      if (set.has(clientId)) set.delete(clientId);
      else set.add(clientId);
      const result: ToggleResult = { upvotes: set.size, mine: set.has(clientId) };
      return result;
    },

    async addReaction(code: string, emoji: string, clientId: string) {
      const room = rooms.get(code);
      if (!room) return null;
      const id = newId();
      reactions.push({
        id,
        roomId: room.id,
        emoji,
        clientId,
        createdAt: nowIso(),
      });
      // best-effort prune
      const cutoff = Date.now() - 5 * 60_000;
      for (let i = reactions.length - 1; i >= 0; i--) {
        if (Date.parse(reactions[i].createdAt) < cutoff) reactions.splice(i, 1);
      }
      return id;
    },

    async updateQuestionStatus(questionId: string, status: QuestionStatus) {
      const q = questions.get(questionId);
      if (!q) return false;
      q.status = status;
      return true;
    },

    async updateRoom(code: string, input: UpdateRoomInput) {
      const room = rooms.get(code);
      if (!room) return null;
      if (input.status) room.status = input.status;
      if (input.scheduledFor !== undefined) room.scheduled_for = input.scheduledFor;
      if (input.title) room.title = input.title;
      if (input.revealMode) room.reveal_mode = input.revealMode;
      return room;
    },

    async setRevealed(code: string, questionId: string | null, revealed: boolean) {
      const room = rooms.get(code);
      if (!room) return null;
      const inRoom = [...questions.values()].filter((q) => q.roomId === room.id);
      for (const q of inRoom) {
        if (!questionId || q.id === questionId) q.revealed = revealed;
      }
      return inRoom.filter((q) => q.revealed === revealed).length;
    },
  };
})();
