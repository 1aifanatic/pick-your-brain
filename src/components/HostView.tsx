"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  Copy,
  Check,
  MonitorPlay,
  ShieldAlert,
  Loader2,
  Share2,
  FileText,
  Keyboard,
  Filter,
  Radio,
  Play,
  Star,
  Download,
  EyeOff,
  Eye,
  QrCode,
  Layers,
  LayoutGrid,
  SkipForward,
  KeyRound,
  CalendarPlus,
} from "lucide-react";
import type { Question, QuestionStatus, RevealMode, RoomState } from "@/lib/types";
import {
  api,
  useClientId,
  saveHostedRoom,
  getHostedRooms,
  isHostLinkAcked,
  ackHostLink,
} from "@/lib/client";
import { downloadRoomIcs } from "@/lib/ics";
import { exportRoomPdf } from "@/lib/pdfExport";
import { cn } from "@/lib/cn";
import { QuestionCard } from "./QuestionCard";
import { QrPanel } from "./QrPanel";
import { RoomBadge, formatScheduled } from "./RoomBadge";

// Database read replicas lag a freshly-created room by a couple seconds; tolerate a
// few consecutive 404s before declaring the room missing.
const NOT_FOUND_THRESHOLD = 4;

export function HostView({ code, hostToken }: { code: string; hostToken: string | null }) {
  const router = useRouter();
  const clientId = useClientId();
  const [state, setState] = useState<RoomState | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [misses, setMisses] = useState(0);
  const [origin, setOrigin] = useState(() =>
    typeof window !== "undefined" ? window.location.origin : "",
  );
  const [copied, setCopied] = useState<"join" | "screen" | "summary" | "host" | null>(null);
  const [filter, setFilter] = useState<"all" | "active" | "answered">("all");
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showQr, setShowQr] = useState(true);
  const [recoveredToken, setRecoveredToken] = useState<string | null>(null);
  const [recoveryChecked, setRecoveryChecked] = useState(false);
  const [showSaveLink, setShowSaveLink] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && !origin) {
      setOrigin(window.location.origin);
    }
  }, [origin]);

  // A host who bookmarked /r/CODE/host without the ?h= token is not necessarily
  // locked out: if this browser opened the room before, the token is still in
  // localStorage. Recover it rather than showing the "this is the host link" wall.
  useEffect(() => {
    if (hostToken) {
      setRecoveryChecked(true);
      return;
    }
    setRecoveredToken(getHostedRooms().find((r) => r.code === code)?.hostToken ?? null);
    setRecoveryChecked(true);
  }, [hostToken, code]);

  const token = hostToken ?? recoveredToken;

  // The link is the only credential, so nag once per room until it's saved.
  useEffect(() => {
    if (token && !isHostLinkAcked(code)) setShowSaveLink(true);
  }, [token, code]);

  const fetchRoom = useCallback(async () => {
    try {
      const data = await api<RoomState>(
        `/api/rooms/${code}?client=${clientId || "host"}`,
      );
      setState(data);
      setMisses(0);
      setNotFound(false);

      if (token && data.room) {
        saveHostedRoom({
          code,
          title: data.room.title || "Team Q&A",
          hostToken: token,
          createdAt: new Date().toISOString(),
        });
      }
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
  }, [code, clientId, token]);

  useEffect(() => {
    fetchRoom();
    const id = setInterval(fetchRoom, 2000);
    return () => clearInterval(id);
  }, [fetchRoom]);

  async function setStatus(id: string, status: QuestionStatus) {
    // Spotlighting a question in one-by-one mode implies revealing it.
    // Otherwise the big screen would star something the room can't see.
    const alsoReveal =
      status === "starred" && (state?.room.revealMode ?? "all") === "one";
    // optimistic
    setState((prev) =>
      prev
        ? {
            ...prev,
            questions: prev.questions.map((q) =>
              q.id === id ? { ...q, status, revealed: alsoReveal || q.revealed } : q,
            ),
          }
        : prev,
    );
    try {
      await api(`/api/rooms/${code}/questions/${id}/status`, {
        method: "PATCH",
        headers: { "x-host-token": token ?? "" },
        body: JSON.stringify({ status }),
      });
      if (alsoReveal) await reveal(id, true);
    } catch {
      await fetchRoom();
    }
  }

  /** Flip the whole room between "everything on the board" and "curtain down". */
  async function setRevealMode(mode: RevealMode) {
    setState((prev) =>
      prev ? { ...prev, room: { ...prev.room, revealMode: mode } } : prev,
    );
    try {
      await api(`/api/rooms/${code}`, {
        method: "PATCH",
        headers: { "x-host-token": token ?? "" },
        body: JSON.stringify({ revealMode: mode }),
      });
    } catch {
      /* reconciled by the next poll */
    }
    await fetchRoom();
  }

  /** Push a question to the big screen (or pull it back). id = null → all of them. */
  async function reveal(id: string | null, revealed: boolean) {
    setState((prev) =>
      prev
        ? {
            ...prev,
            questions: prev.questions.map((q) =>
              id === null || q.id === id ? { ...q, revealed } : q,
            ),
          }
        : prev,
    );
    try {
      await api(`/api/rooms/${code}/reveal`, {
        method: "POST",
        headers: { "x-host-token": token ?? "" },
        body: JSON.stringify(id ? { questionId: id, revealed } : { revealed }),
      });
    } catch {
      await fetchRoom();
    }
  }

  async function setRoomStatus(status: "live" | "paused" | "archived") {
    setState((prev) =>
      prev ? { ...prev, room: { ...prev.room, status } } : prev,
    );
    try {
      await api(`/api/rooms/${code}`, {
        method: "PATCH",
        headers: { "x-host-token": token ?? "" },
        body: JSON.stringify({ status }),
      });
      await fetchRoom();
    } catch {
      await fetchRoom();
    }
  }

  async function copy(text: string, which: "join" | "screen" | "summary" | "host") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  }

  const room = state?.room;
  const questions = state?.questions ?? [];

  // Reveal state. `questions` arrives pre-sorted (starred, then most-upvoted),
  // so the head of the hidden queue is the natural "next up".
  const revealMode: RevealMode = room?.revealMode ?? "all";
  const activeQuestions = questions.filter((q) => q.status !== "answered");
  const revealedCount = activeQuestions.filter((q) => q.revealed).length;
  const hiddenQueue = activeQuestions.filter((q) => !q.revealed);
  const nextUp = hiddenQueue[0];

  const filteredQuestions = questions.filter((q) => {
    if (filter === "active") return q.status !== "answered";
    if (filter === "answered") return q.status === "answered";
    return true;
  });

  // Keyboard navigation for host
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) return;

      if ((e.key === "r" || e.key === "R") && revealMode === "one") {
        e.preventDefault();
        if (nextUp) reveal(nextUp.id, true);
        return;
      }

      if (filteredQuestions.length === 0) return;

      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => (i + 1 >= filteredQuestions.length ? 0 : i + 1));
      } else if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => (i <= 0 ? filteredQuestions.length - 1 : i - 1));
      } else if (e.key === "s" || e.key === " ") {
        if (selectedIndex >= 0 && selectedIndex < filteredQuestions.length) {
          e.preventDefault();
          const target = filteredQuestions[selectedIndex];
          setStatus(target.id, target.status === "starred" ? "open" : "starred");
        }
      } else if (e.key === "a" || e.key === "Enter") {
        if (selectedIndex >= 0 && selectedIndex < filteredQuestions.length) {
          e.preventDefault();
          const target = filteredQuestions[selectedIndex];
          setStatus(target.id, target.status === "answered" ? "open" : "answered");
        }
      } else if (e.key === "?") {
        setShowShortcuts((s) => !s);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [filteredQuestions, selectedIndex, revealMode, nextUp]);

  function exportSummary() {
    if (!state) return;
    const answered = questions.filter((q) => q.status === "answered");
    const open = questions.filter((q) => q.status !== "answered");

    const text = [
      `# 📋 Q&A Summary: ${room?.title || "Team Q&A"} (Room: ${code})`,
      `Date: ${new Date().toLocaleDateString()} | Total questions: ${questions.length} | Answered: ${answered.length}\n`,
      `## ✅ Answered (${answered.length})`,
      answered.length === 0
        ? "_No questions answered yet._"
        : answered
            .map(
              (q, i) =>
                `${i + 1}. **"${q.body}"** · ${q.nickname || "Anonymous"} (👍 ${q.upvotes} votes)`,
            )
            .join("\n"),
      `\n## 💬 Unanswered / Open (${open.length})`,
      open.length === 0
        ? "_All questions were answered!_"
        : open
            .map(
              (q, i) =>
                `${i + 1}. **"${q.body}"** · ${q.nickname || "Anonymous"} (👍 ${q.upvotes} votes)`,
            )
            .join("\n"),
      `\n---\n_Generated by Pick Your Brain_`,
    ].join("\n");

    copy(text, "summary");
  }

  if (recoveryChecked && !token) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <ShieldAlert className="h-12 w-12 text-accent" />
        <h1 className="mt-4 font-display text-3xl font-bold text-ink">
          This is the host link
        </h1>
        <p className="mt-2 max-w-md text-ink-soft">
          You need the full host link (with the secret key) to control this room,
          and this browser has never opened it. Open the participant view instead.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            onClick={() => router.push(`/r/${code}`)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-pill bg-accent px-5 py-2.5 font-semibold text-white shadow-md transition hover:-translate-y-0.5"
          >
            Join as participant
          </button>
          <button
            onClick={() => router.push("/")}
            className="inline-flex cursor-pointer items-center gap-2 rounded-pill border-2 border-primary px-5 py-2.5 font-semibold text-primary transition hover:bg-primary hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Home
          </button>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <p className="font-display text-2xl font-bold text-ink">Room not found</p>
        <button
          onClick={() => router.push("/")}
          className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-pill bg-accent px-5 py-2.5 font-semibold text-white shadow-md"
        >
          <ArrowLeft className="h-4 w-4" /> Back home
        </button>
      </div>
    );
  }

  if ((loading && !state && !notFound) || !recoveryChecked) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const joinUrl = origin ? `${origin}/r/${code}` : `/r/${code}`;
  const screenUrl = origin ? `${origin}/r/${code}/screen` : `/r/${code}/screen`;
  // The real host URL is copied verbatim; the on-screen version hides the token
  // so the dashboard stays safe to share a screen with.
  const hostUrl = `${origin || ""}/r/${code}/host?h=${token ?? ""}`;
  const maskedHostUrl = `${origin || ""}/r/${code}/host?h=${"•".repeat(10)}`;

  function addToCalendar() {
    if (!room?.scheduledFor) return;
    downloadRoomIcs({
      code,
      title: room.title || "Team Q&A",
      scheduledFor: room.scheduledFor,
      hostUrl,
      joinUrl,
      screenUrl,
    });
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.push("/")}
          className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-ink-soft transition hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Home
        </button>

        <button
          onClick={() => setShowShortcuts((s) => !s)}
          className="mb-4 inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1 text-xs font-semibold text-ink-soft hover:text-ink transition"
        >
          <Keyboard className="h-3.5 w-3.5" />
          Shortcuts
        </button>
      </div>

      {/* The host link is the only credential this room has. Nag once, then
          let the host dismiss it for good. */}
      {showSaveLink && (
        <div className="mb-6 rounded-card border-2 border-accent/40 bg-accent/5 p-4 shadow-sm animate-pop-in">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-base font-bold text-ink">
                Save this host link. It&apos;s the only way back in.
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                There are no accounts, so the link in your address bar is your password.
                Put it in your calendar invite or send it to yourself. If you lose it,
                nobody can recover this room, and anyone who has it can control it.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => copy(hostUrl, "host")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-2 rounded-pill px-4 py-2 text-sm font-bold shadow-xs transition hover:-translate-y-0.5",
                    copied === "host"
                      ? "bg-primary text-white"
                      : "bg-accent text-white hover:bg-accent/90",
                  )}
                >
                  {copied === "host" ? (
                    <>
                      <Check className="h-4 w-4" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" /> Copy host link
                    </>
                  )}
                </button>

                {room?.scheduledFor && (
                  <button
                    onClick={addToCalendar}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-pill border border-border bg-surface px-4 py-2 text-sm font-bold text-ink shadow-xs transition hover:border-primary hover:-translate-y-0.5"
                    title="Downloads a private calendar event holding your host link"
                  >
                    <CalendarPlus className="h-4 w-4 text-primary" /> Add to my calendar
                  </button>
                )}

                <button
                  onClick={() => {
                    ackHostLink(code);
                    setShowSaveLink(false);
                  }}
                  className="cursor-pointer rounded-pill px-3 py-2 text-sm font-semibold text-ink-soft transition hover:text-ink"
                >
                  I&apos;ve saved it
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showShortcuts && (
        <div className="mb-6 rounded-xl border border-border bg-surface p-4 shadow-sm text-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-ink flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-primary" /> Presenter Keyboard Shortcuts
            </span>
            <button
              onClick={() => setShowShortcuts(false)}
              className="text-xs text-ink-soft hover:text-ink"
            >
              ✕ Close
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-ink-soft">
            <div><kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-ink">J</kbd> / <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-ink">↓</kbd> Next question</div>
            <div><kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-ink">K</kbd> / <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-ink">↑</kbd> Prev question</div>
            <div><kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-ink">S</kbd> / <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-ink">Space</kbd> Star / Spotlight</div>
            <div><kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-ink">A</kbd> / <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-ink">Enter</kbd> Mark answered</div>
            <div><kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-ink">R</kbd> Reveal next (one-by-one mode)</div>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">
            {room?.title ?? "Team Q&A"}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {room && <RoomBadge room={room} />}
            {room?.scheduledFor && (
              <span className="text-sm font-semibold text-ink-soft">
                {formatScheduled(room.scheduledFor)}
              </span>
            )}
            <span className="text-ink-soft">Host control room</span>
          </div>
        </div>

        {/* Action Buttons: Download PDF & Copy Markdown Summary */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => state && exportRoomPdf(state)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-pill bg-primary px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-primary/90 hover:-translate-y-0.5"
            title="Download formatted session report as PDF"
          >
            <Download className="h-4 w-4" /> Download PDF
          </button>

          <button
            onClick={exportSummary}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-pill border px-4 py-2 text-sm font-bold shadow-xs transition hover:-translate-y-0.5",
              copied === "summary"
                ? "border-accent bg-accent text-white"
                : "border-border bg-surface text-ink hover:border-primary",
            )}
          >
            {copied === "summary" ? (
              <>
                <Check className="h-4 w-4" /> Copied!
              </>
            ) : (
              <>
                <FileText className="h-4 w-4 text-primary" /> Copy Markdown
              </>
            )}
          </button>
        </div>
      </div>

      {room?.status === "scheduled" && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-card border border-primary/30 bg-primary/5 p-4">
          <p className="flex-1 text-sm text-ink">
            This room is open for early questions. Start it to take them live on the big screen.
          </p>
          <button
            onClick={() => setRoomStatus("live")}
            className="inline-flex cursor-pointer items-center gap-2 rounded-pill bg-accent px-5 py-2.5 font-bold text-white shadow-md transition hover:-translate-y-0.5"
          >
            <Play className="h-4 w-4 fill-white" /> Start event now
          </button>
        </div>
      )}
      {room?.status === "live" && (
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={() => setRoomStatus("archived")}
            className="inline-flex cursor-pointer items-center gap-2 rounded-pill border-2 border-border bg-surface px-4 py-2 text-sm font-semibold text-ink-soft transition hover:border-destructive hover:text-destructive"
          >
            End &amp; archive room
          </button>
        </div>
      )}

      {/* Big-screen reveal switch: drip the questions out one at a time, or
          let the whole board run live. */}
      <section className="mt-6 rounded-card border border-border bg-surface p-4 shadow-md sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-ink">
              Big-screen reveal
            </h2>
            <p className="mt-0.5 text-sm text-ink-soft">
              {revealMode === "one"
                ? `${revealedCount} on screen · ${hiddenQueue.length} waiting behind the curtain`
                : "Every question hits the board the moment it lands."}
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-pill bg-muted p-1">
            <button
              onClick={() => setRevealMode("all")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-pill px-3 py-1.5 text-xs font-bold transition",
                revealMode === "all"
                  ? "bg-surface text-ink shadow-xs"
                  : "text-ink-soft hover:text-ink",
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> All at once
            </button>
            <button
              onClick={() => setRevealMode("one")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-pill px-3 py-1.5 text-xs font-bold transition",
                revealMode === "one"
                  ? "bg-surface text-ink shadow-xs"
                  : "text-ink-soft hover:text-ink",
              )}
            >
              <Layers className="h-3.5 w-3.5" /> One by one
            </button>
          </div>
        </div>

        {revealMode === "one" && (
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <button
              onClick={() => nextUp && reveal(nextUp.id, true)}
              disabled={!nextUp}
              className="inline-flex cursor-pointer items-center gap-2 rounded-pill bg-accent px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
            >
              <SkipForward className="h-4 w-4 fill-white" /> Reveal next
            </button>

            {nextUp ? (
              <p className="min-w-0 flex-1 truncate text-sm text-ink-soft">
                Next up:{" "}
                <span className="font-semibold text-ink">
                  &ldquo;{nextUp.body}&rdquo;
                </span>{" "}
                · {nextUp.upvotes} vote{nextUp.upvotes === 1 ? "" : "s"}
              </p>
            ) : (
              <p className="min-w-0 flex-1 text-sm text-ink-soft">
                {activeQuestions.length === 0
                  ? "No questions yet. The curtain stays down."
                  : "Everything is on the board. New questions land hidden."}
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                onClick={() => reveal(null, true)}
                disabled={hiddenQueue.length === 0}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-2 text-xs font-bold text-ink transition hover:border-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Eye className="h-3.5 w-3.5 text-primary" /> Reveal all
              </button>
              <button
                onClick={() => reveal(null, false)}
                disabled={revealedCount === 0}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-2 text-xs font-bold text-ink transition hover:border-destructive hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40"
              >
                <EyeOff className="h-3.5 w-3.5" /> Hide all
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Share panel */}
        <aside className="rounded-card border border-border bg-surface p-5 shadow-md">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-soft/80">
              Room QR Code
            </span>
            <button
              type="button"
              onClick={() => setShowQr((s) => !s)}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-primary hover:text-ink transition"
            >
              {showQr ? (
                <>
                  <EyeOff className="h-3 w-3" /> Hide QR
                </>
              ) : (
                <>
                  <Eye className="h-3 w-3" /> Show QR
                </>
              )}
            </button>
          </div>

          {showQr ? (
            <div className="flex justify-center animate-pop-in">
              <QrPanel url={joinUrl} code={code} caption="Scan to ask" />
            </div>
          ) : (
            <div
              onClick={() => setShowQr(true)}
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border py-6 text-center hover:border-primary hover:bg-muted/40 transition"
            >
              <QrCode className="h-8 w-8 text-primary mb-1" />
              <span className="text-xs font-bold text-ink">Click to show QR</span>
            </div>
          )}

          <div className="mt-5 space-y-3">
            <CopyRow
              label="Join link"
              value={joinUrl}
              copied={copied === "join"}
              onCopy={() => copy(joinUrl, "join")}
            />
            <CopyRow
              label="Big screen"
              value={screenUrl}
              copied={copied === "screen"}
              onCopy={() => copy(screenUrl, "screen")}
            />
            <CopyRow
              label="Host link (keep private)"
              value={hostUrl}
              display={maskedHostUrl}
              copied={copied === "host"}
              onCopy={() => copy(hostUrl, "host")}
            />

            {room?.scheduledFor && (
              <button
                onClick={addToCalendar}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-pill border border-border bg-surface px-4 py-2.5 text-sm font-bold text-ink transition hover:border-primary hover:-translate-y-0.5"
                title="Downloads a private calendar event holding your host link"
              >
                <CalendarPlus className="h-4 w-4 text-primary" /> Add to my calendar
              </button>
            )}

            <a
              href={`/r/${code}/screen`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex cursor-pointer items-center justify-center gap-2 rounded-pill bg-primary px-4 py-2.5 font-semibold text-white shadow-md transition hover:-translate-y-0.5"
            >
              <MonitorPlay className="h-4 w-4" /> Open big screen
            </a>
          </div>
        </aside>

        {/* Question queue */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                {questions.length} question{questions.length === 1 ? "" : "s"}
              </h2>
            </div>

            {/* Filter pills */}
            <div className="flex items-center gap-1 rounded-pill bg-muted p-1">
              <button
                onClick={() => setFilter("all")}
                className={cn(
                  "cursor-pointer rounded-pill px-3 py-1 text-xs font-bold transition",
                  filter === "all"
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-soft hover:text-ink",
                )}
              >
                All ({questions.length})
              </button>
              <button
                onClick={() => setFilter("active")}
                className={cn(
                  "cursor-pointer rounded-pill px-3 py-1 text-xs font-bold transition",
                  filter === "active"
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-soft hover:text-ink",
                )}
              >
                Active ({questions.filter((q) => q.status !== "answered").length})
              </button>
              <button
                onClick={() => setFilter("answered")}
                className={cn(
                  "cursor-pointer rounded-pill px-3 py-1 text-xs font-bold transition",
                  filter === "answered"
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-soft hover:text-ink",
                )}
              >
                Answered ({questions.filter((q) => q.status === "answered").length})
              </button>
            </div>
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="rounded-card border-2 border-dashed border-border bg-surface/60 px-6 py-14 text-center">
              <p className="font-display text-lg font-semibold text-ink">
                {filter === "answered" ? "No answered questions yet" : "Waiting for questions"}
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                {filter === "answered"
                  ? "Mark questions as answered when presenting."
                  : "Share the code or QR. They'll land here in real time."}
              </p>
            </div>
          ) : (
            filteredQuestions.map((q: Question, idx: number) => (
              <div
                key={q.id}
                className={cn(
                  "rounded-card transition-all duration-150",
                  selectedIndex === idx && "ring-4 ring-primary/40",
                )}
                onClick={() => setSelectedIndex(idx)}
              >
                <QuestionCard
                  question={q}
                  variant="host"
                  onStatus={setStatus}
                  revealMode={revealMode}
                  onReveal={reveal}
                />
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}

function CopyRow({
  label,
  value,
  copied,
  onCopy,
  display,
}: {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
  /** Shown instead of `value` (e.g. a token-masked URL). `value` is still copied. */
  display?: string;
}) {
  return (
    <div>
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-soft/70">
        {label}
      </div>
      <div className="flex items-center gap-2 rounded-xl border border-border bg-bg px-3 py-2">
        <span className="min-w-0 flex-1 truncate text-sm text-ink">
          {display ?? value}
        </span>
        <button
          onClick={onCopy}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold transition",
            copied ? "bg-primary text-white" : "bg-muted text-ink hover:bg-primary-soft",
          )}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

