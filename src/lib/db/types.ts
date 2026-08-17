import type {
  Question,
  QuestionStatus,
  Reaction,
  RevealMode,
  Room,
  RoomState,
} from "@/lib/types";

/** Raw D1 row shapes. */
export interface RoomRow {
  id: string;
  code: string;
  title: string;
  host_token: string;
  status: Room["status"];
  scheduled_for: string | null;
  reveal_mode: RevealMode | null; // null on rows written before the column existed
  created_at: string;
}

export interface QuestionRow {
  id: string;
  room_id: string;
  body: string;
  nickname: string | null;
  status: QuestionStatus;
  revealed: number; // 0 | 1
  created_at: string;
}

export interface ReactionRow {
  id: string;
  room_id: string;
  emoji: string;
  client_id: string | null;
  created_at: string;
}

export interface CreateRoomInput {
  title: string;
  scheduledFor: string | null;
}

export interface AddQuestionInput {
  body: string;
  nickname: string | null;
}

export interface ToggleResult {
  upvotes: number;
  mine: boolean;
}

export interface UpdateRoomInput {
  status?: Room["status"];
  scheduledFor?: string | null;
  title?: string;
  revealMode?: RevealMode;
}

/**
 * Storage-agnostic repository. Implemented twice: D1 for production (d1Repo)
 * and an in-memory store for local `next dev` (memRepo).
 */
export interface Repo {
  createRoom(input: CreateRoomInput): Promise<{
    code: string;
    title: string;
    hostToken: string;
    status: Room["status"];
    scheduledFor: string | null;
  }>;
  getRoom(code: string): Promise<RoomRow | null>;
  /** Full room state for polling: questions sorted, upvotes counted, mine set. */
  getRoomState(code: string, clientId: string): Promise<RoomState | null>;
  addQuestion(code: string, input: AddQuestionInput): Promise<string | null>;
  toggleUpvote(
    code: string,
    questionId: string,
    clientId: string,
  ): Promise<ToggleResult | null>;
  addReaction(
    code: string,
    emoji: string,
    clientId: string,
  ): Promise<string | null>;
  updateQuestionStatus(
    questionId: string,
    status: QuestionStatus,
  ): Promise<boolean>;
  /** Host-only room updates: status (start/pause/etc.), scheduledFor, title, revealMode. */
  updateRoom(code: string, input: UpdateRoomInput): Promise<RoomRow | null>;
  /** Host-only: push a question onto (or pull it off) the big screen. Pass a
   *  null questionId to apply to every question in the room. Returns how many
   *  rows the room actually has that now carry `revealed`, or null if no room. */
  setRevealed(
    code: string,
    questionId: string | null,
    revealed: boolean,
  ): Promise<number | null>;
}

/** Sort order: starred first, then open by upvotes desc then oldest-first,
 *  answered last. Pure so both repos share it. */
export function sortQuestions(qs: Question[]): Question[] {
  const rank: Record<QuestionStatus, number> = {
    starred: 0,
    open: 1,
    answered: 2,
  };
  return [...qs].sort((a, b) => {
    if (rank[a.status] !== rank[b.status]) {
      return rank[a.status] - rank[b.status];
    }
    if (a.status === "open" || a.status === "starred") {
      if (b.upvotes !== a.upvotes) return b.upvotes - a.upvotes;
    }
    return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
  });
}

export function toReaction(r: ReactionRow): Reaction {
  return { id: r.id, emoji: r.emoji, createdAt: r.created_at };
}

export function toRoom(r: RoomRow): Room {
  return {
    code: r.code,
    title: r.title,
    status: r.status,
    scheduledFor: r.scheduled_for,
    // Rooms created before the reveal switch shipped have no column value and
    // must keep behaving exactly as they did: everything on the board.
    revealMode: r.reveal_mode === "one" ? "one" : "all",
  };
}
