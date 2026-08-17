"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Send, ArrowLeft, Loader2, MessageCircleQuestion, CheckCircle2, Search, Flame, Sparkles, UserCheck, Layers } from "lucide-react";
import type { Question, RoomState } from "@/lib/types";
import { api, useClientId, trackMyQuestion, getMyQuestionIds, triggerHaptic } from "@/lib/client";
import { cn } from "@/lib/cn";
import { QuestionCard } from "./QuestionCard";
import { ReactionBar } from "./ReactionBar";
import { EmojiStorm } from "./EmojiStorm";
import { RoomBadge, EarlyQuestionsHint, formatScheduled } from "./RoomBadge";
import { InteractiveMascot } from "./InteractiveMascot";

const MAX = 500;
// Database read replicas can lag a write by a couple seconds, so a freshly-created
// room may 404 on the first poll(s). Treat 404 as transient for this many
// consecutive polls before declaring the room genuinely missing.
const NOT_FOUND_THRESHOLD = 4;

export function RoomView({ code }: { code: string }) {
  const router = useRouter();
  const clientId = useClientId();
  const [state, setState] = useState<RoomState | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [nick, setNick] = useState("");
  const [sending, setSending] = useState(false);
  const [submittedToast, setSubmittedToast] = useState(false);
  const [tab, setTab] = useState<"top" | "newest" | "mine">("top");
  const [searchQuery, setSearchQuery] = useState("");
  const [myAuthoredIds, setMyAuthoredIds] = useState<string[]>([]);
  const [optimistic, setOptimistic] = useState<Record<string, Partial<Question>>>({});

  useEffect(() => {
    setMyAuthoredIds(getMyQuestionIds(code));
  }, [code]);

  const fetchRoom = useCallback(async () => {
    if (!clientId) return;
    try {
      const data = await api<RoomState>(`/api/rooms/${code}?client=${clientId}`);
      setState(data);
      setOptimistic({});
      setMisses(0);
      setNotFound(false);
    } catch (e) {
      if (String(e).startsWith("404")) {
        setMisses((m) => {
          const n = m + 1;
          if (n >= NOT_FOUND_THRESHOLD) setNotFound(true);
          return n;
        });
      }
    } finally {
      setLoading(false);
    }
  }, [code, clientId]);

  const [misses, setMisses] = useState(0);

  useEffect(() => {
    if (!clientId) return;
    fetchRoom();
    const id = setInterval(fetchRoom, 2000);
    return () => clearInterval(id);
  }, [clientId, fetchRoom]);

  async function submit() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const res = await api<{ id?: string }>(`/api/rooms/${code}/questions`, {
        method: "POST",
        body: JSON.stringify({ body, nickname: nick.trim() || undefined, clientId }),
      });
      if (res?.id) {
        trackMyQuestion(code, res.id);
        setMyAuthoredIds(getMyQuestionIds(code));
      }
      setDraft("");
      triggerHaptic(25);
      setSubmittedToast(true);
      setTimeout(() => setSubmittedToast(false), 3000);
      await fetchRoom();
    } finally {
      setSending(false);
    }
  }

  async function upvote(id: string) {
    triggerHaptic(15);
    const q = merged().find((x) => x.id === id);
    const wasMine = q?.mine ?? false;
    // optimistic
    setOptimistic((prev) => ({
      ...prev,
      [id]: {
        mine: !wasMine,
        upvotes: (q?.upvotes ?? 0) + (wasMine ? -1 : 1),
      },
    }));
    try {
      await api(`/api/rooms/${code}/questions/${id}/upvote`, {
        method: "POST",
        body: JSON.stringify({ clientId }),
      });
    } catch {
      /* reconcile on next poll */
    }
  }

  async function fire(emoji: string) {
    triggerHaptic(15);
    api(`/api/rooms/${code}/reactions`, {
      method: "POST",
      body: JSON.stringify({ emoji, clientId }),
    }).catch(() => {});
    await fetchRoom();
  }

  function merged(): Question[] {
    if (!state) return [];
    return state.questions.map((q) =>
      optimistic[q.id] ? { ...q, ...optimistic[q.id] } : q,
    );
  }

  if (loading && !state && !notFound) {
    return (
      <Center>
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </Center>
    );
  }

  if (notFound) {
    return (
      <Center>
        <p className="font-display text-2xl font-bold text-ink">Room not found</p>
        <p className="mt-1 text-ink-soft">
          The code <span className="font-mono font-bold">{code}</span> doesn&apos;t exist.
        </p>
        <button
          onClick={() => router.push("/")}
          className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-pill bg-accent px-5 py-2.5 font-semibold text-white shadow-md transition hover:-translate-y-0.5"
        >
          <ArrowLeft className="h-4 w-4" /> Back home
        </button>
      </Center>
    );
  }

  const room = state?.room;
  const questions = merged();

  // Filtering and sorting questions
  const filteredQuestions = questions
    .filter((q) => {
      if (tab === "mine") {
        return q.mine || myAuthoredIds.includes(q.id);
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return q.body.toLowerCase().includes(query) || (q.nickname && q.nickname.toLowerCase().includes(query));
      }
      return true;
    })
    .sort((a, b) => {
      if (tab === "newest") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      // default "top"
      if (b.upvotes !== a.upvotes) {
        return b.upvotes - a.upvotes;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 pb-40 pt-6 sm:px-6">
      <EmojiStorm reactions={state?.recentReactions ?? []} />

      <header className="relative z-10 mb-5">
        <button
          onClick={() => router.push("/")}
          className="mb-3 inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-ink-soft transition hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Home
        </button>
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            {room?.title ?? "Team Q&A"}
          </h1>
          <InteractiveMascot size={42} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {room && <RoomBadge room={room} />}
          <span className="text-sm text-ink-soft">
            Room code{" "}
            <span className="rounded-md bg-muted px-2 py-0.5 font-mono font-bold tracking-widest text-ink">
              {code}
            </span>
          </span>
          {room?.scheduledFor && (
            <span className="text-sm font-semibold text-ink-soft">
              {formatScheduled(room.scheduledFor)}
            </span>
          )}
        </div>
        {room && <div className="mt-2"><EarlyQuestionsHint room={room} /></div>}
        {room?.revealMode === "one" && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-dashed border-border bg-surface/70 px-3 py-2 text-xs font-semibold text-ink-soft">
            <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <span>
              Your host is revealing questions on the big screen one at a time.
              Upvote to push one to the front of the queue.
            </span>
          </div>
        )}
      </header>

      {/* Submission Success Toast */}
      {submittedToast && (
        <div className="relative z-20 mb-4 flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white shadow-lg animate-pop-in">
          <CheckCircle2 className="h-5 w-5" />
          <span>Your question is live on the board!</span>
        </div>
      )}

      {/* Ask box: only when the room is accepting questions */}
      {room && room.status !== "live" && room.status !== "scheduled" ? (
        <section className="relative z-10 mb-6 rounded-card border border-border bg-surface/70 p-5 text-center text-ink-soft shadow-sm">
          This room isn&apos;t accepting questions right now.
        </section>
      ) : (
      <section className="relative z-10 mb-6 rounded-card border border-border bg-surface p-4 shadow-md sm:p-5">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
          placeholder="Ask a question…"
          rows={3}
          className="w-full resize-none rounded-xl border border-border bg-bg p-3 text-base text-ink outline-none transition focus:border-primary focus:ring-4 focus:ring-ring/30"
        />
        <div className="mt-3 flex items-center gap-3">
          <input
            value={nick}
            onChange={(e) => setNick(e.target.value.slice(0, 30))}
            placeholder="Nickname (optional)"
            className="w-40 rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink outline-none transition focus:border-primary focus:ring-4 focus:ring-ring/30"
          />
          <div className="ml-auto text-xs tabular-nums text-ink-soft">
            {draft.length}/{MAX}
          </div>
          <button
            onClick={submit}
            disabled={!draft.trim() || sending}
            className="inline-flex cursor-pointer items-center gap-2 rounded-pill bg-accent px-5 py-2.5 font-semibold text-white shadow-md transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send
          </button>
        </div>
      </section>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="relative z-10 mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-pill bg-muted p-1">
          <button
            onClick={() => setTab("top")}
            className={cn(
              "flex items-center gap-1.5 cursor-pointer rounded-pill px-3 py-1.5 text-xs font-bold transition",
              tab === "top"
                ? "bg-surface text-ink shadow-xs"
                : "text-ink-soft hover:text-ink",
            )}
          >
            <Flame className="h-3.5 w-3.5 text-accent" />
            Top ({questions.length})
          </button>
          <button
            onClick={() => setTab("newest")}
            className={cn(
              "flex items-center gap-1.5 cursor-pointer rounded-pill px-3 py-1.5 text-xs font-bold transition",
              tab === "newest"
                ? "bg-surface text-ink shadow-xs"
                : "text-ink-soft hover:text-ink",
            )}
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Newest
          </button>
          <button
            onClick={() => setTab("mine")}
            className={cn(
              "flex items-center gap-1.5 cursor-pointer rounded-pill px-3 py-1.5 text-xs font-bold transition",
              tab === "mine"
                ? "bg-surface text-ink shadow-xs"
                : "text-ink-soft hover:text-ink",
            )}
          >
            <UserCheck className="h-3.5 w-3.5" />
            My Questions ({questions.filter((q) => q.mine || myAuthoredIds.includes(q.id)).length})
          </button>
        </div>

        {questions.length >= 4 && (
          <div className="relative flex items-center">
            <Search className="absolute left-3 h-3.5 w-3.5 text-ink-soft" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions…"
              className="w-full rounded-pill border border-border bg-surface pl-8 pr-3 py-1.5 text-xs text-ink placeholder:text-ink-soft/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30 sm:w-44"
            />
          </div>
        )}
      </div>

      {/* Questions List */}
      <section className="relative z-10 flex flex-1 flex-col gap-3">
        {filteredQuestions.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-card border-2 border-dashed border-border bg-surface/60 px-6 py-16 text-center">
            <MessageCircleQuestion className="h-10 w-10 text-primary/60" />
            <p className="mt-3 font-display text-lg font-semibold text-ink">
              {tab === "mine"
                ? "You haven't asked any questions yet"
                : searchQuery
                ? "No matching questions found"
                : "No questions yet"}
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              {tab === "mine"
                ? "Ask a question above to see it here."
                : "Be brave. Ask the first one."}
            </p>
          </div>
        ) : (
          filteredQuestions.map((q) => (
            <QuestionCard key={q.id} question={q} onUpvote={upvote} />
          ))
        )}
      </section>

      {/* Sticky reaction bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/90 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <span className="hidden text-sm font-semibold text-ink-soft sm:block">
            React
          </span>
          <div className="flex-1">
            <ReactionBar onFire={fire} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      {children}
    </div>
  );
}

