// Shared domain + API contract types. The backend (src/lib/db, src/app/api)
// and the frontend (src/app pages, src/components) both import from here so the
// contract is enforced by TypeScript, not by prose.

export type RoomStatus = "scheduled" | "live" | "paused" | "archived";
export type QuestionStatus = "open" | "starred" | "answered";

/** How the big screen shows the queue.
 *  - "all": every question is on the board (default, original behaviour)
 *  - "one": the curtain is down, so only questions the host has revealed show up */
export type RevealMode = "all" | "one";

export interface Room {
  code: string;
  title: string;
  status: RoomStatus;
  scheduledFor: string | null; // ISO datetime for a future event; null = immediate
  revealMode: RevealMode;
}

export interface Question {
  id: string;
  body: string;
  nickname: string | null; // null = anonymous
  status: QuestionStatus;
  upvotes: number;
  mine: boolean; // whether this client has upvoted
  revealed: boolean; // pushed to the big screen; only meaningful when revealMode = "one"
  createdAt: string; // ISO timestamp
}

export interface Reaction {
  id: string;
  emoji: string;
  createdAt: string; // ISO timestamp
}

/** GET /api/rooms/:code: the single poll response that drives every view. */
export interface RoomState {
  room: Room;
  questions: Question[];
  recentReactions: Reaction[]; // ~last 20s, for storm rendering
}

/** POST /api/rooms: host creates a room. */
export interface CreateRoomResponse {
  code: string;
  title: string;
  hostToken: string;
  status: RoomStatus;
  scheduledFor: string | null;
  joinUrl: string; // participant
  screenUrl: string; // big-screen projection
  hostUrl: string; // host control (carries hostToken)
}

/** PATCH /api/rooms/:code body (host only, x-host-token header) */
export interface UpdateRoomBody {
  status?: RoomStatus;
  scheduledFor?: string | null;
  title?: string;
  revealMode?: RevealMode;
}

/** POST /api/rooms/:code/reveal body (host only, x-host-token header).
 *  Omit questionId to apply to every question in the room (reveal all / hide all). */
export interface RevealBody {
  questionId?: string;
  revealed: boolean;
}

/** POST /api/rooms/:code/reveal response */
export interface RevealResponse {
  revealed: boolean;
  updated: number; // how many questions changed
}

/** POST /api/rooms/:code/questions body */
export interface NewQuestionBody {
  body: string;
  nickname?: string;
  clientId: string;
}

/** POST /api/rooms/:code/reactions body */
export interface NewReactionBody {
  emoji: string;
  clientId: string;
}

/** POST .../upvote response (toggle) */
export interface UpvoteResponse {
  upvotes: number;
  mine: boolean;
}

/** PATCH .../status body (host only, x-host-token header) */
export interface StatusBody {
  status: QuestionStatus;
}

/** The emoji set participants can fire as reactions. Emojis here are expressive
 *  reaction content (the signature element), NOT UI icons. */
export const REACTION_EMOJIS = ["👏", "❤️", "😂", "🔥", "🙌", "💡"] as const;
