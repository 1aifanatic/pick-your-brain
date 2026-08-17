"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Maximize, Minimize, QrCode, Sparkles, Star, User, ArrowBigUp, Radio, EyeOff, Eye, Layers } from "lucide-react";
import type { RoomState, Question } from "@/lib/types";
import { api, useClientId } from "@/lib/client";
import { QuestionCard } from "./QuestionCard";
import { EmojiStorm } from "./EmojiStorm";
import { QrPanel } from "./QrPanel";
import { formatScheduled } from "./RoomBadge";
import { AmbientStageParticles } from "./AmbientStageParticles";
import { InteractiveMascot } from "./InteractiveMascot";
import { cn } from "@/lib/cn";

// Database read replicas lag a freshly-created room by a couple seconds; tolerate a
// few consecutive 404s before declaring the room missing.
const NOT_FOUND_THRESHOLD = 4;

export function ScreenView({ code }: { code: string }) {
  const router = useRouter();
  const clientId = useClientId();
  const [state, setState] = useState<RoomState | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [misses, setMisses] = useState(0);
  const [origin, setOrigin] = useState(() =>
    typeof window !== "undefined" ? window.location.origin : "",
  );
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [showQr, setShowQr] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && !origin) {
      setOrigin(window.location.origin);
    }
  }, [origin]);

  const fetchRoom = useCallback(async () => {
    try {
      const data = await api<RoomState>(
        `/api/rooms/${code}?client=${clientId || "screen"}`,
      );
      setState(data);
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

  useEffect(() => {
    fetchRoom();
    const id = setInterval(fetchRoom, 1500);
    return () => clearInterval(id);
  }, [fetchRoom]);

  // Fullscreen helper and keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      } else if (e.key === "q" || e.key === "Q") {
        setQrModalOpen((prev) => !prev);
      } else if (e.key === "h" || e.key === "H") {
        setShowQr((prev) => !prev);
      } else if (e.key === "Escape" && qrModalOpen) {
        setQrModalOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [qrModalOpen]);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }

  if (loading && !state && !notFound) {
    return (
      <div className="stage-dark flex min-h-dvh items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-white/70" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="stage-dark flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <p className="font-display text-4xl font-bold text-white">Room not found</p>
        <button
          onClick={() => router.push("/")}
          className="mt-8 cursor-pointer rounded-pill bg-accent px-6 py-3 font-semibold text-white shadow-lg"
        >
          Back home
        </button>
      </div>
    );
  }

  const room = state?.room;
  const questions = state?.questions ?? [];
  const activeQuestions = questions.filter((q) => q.status !== "answered");
  // One-by-one mode: the curtain is down and only what the host has revealed
  // reaches the projector. "All at once" is the original behaviour.
  const revealMode = room?.revealMode ?? "all";
  const openQuestions =
    revealMode === "one" ? activeQuestions.filter((q) => q.revealed) : activeQuestions;
  const hiddenCount = activeQuestions.length - openQuestions.length;
  const starredQuestion = openQuestions.find((q) => q.status === "starred");
  const upcomingQuestions = starredQuestion
    ? openQuestions.filter((q) => q.id !== starredQuestion.id).slice(0, 3)
    : openQuestions.slice(0, 4);

  return (
    <div className="stage-dark relative min-h-dvh w-full overflow-hidden">
      {/* Ambient Cosmic Particles */}
      <AmbientStageParticles
        excitementLevel={Math.min(5, Math.max(1, Math.round((state?.recentReactions.length ?? 0) / 2.5)))}
      />
      <EmojiStorm reactions={state?.recentReactions ?? []} />

      {/* Expandable Fullscreen QR Overlay with Laser Scanner Bloom */}
      {qrModalOpen && (
        <div
          onClick={() => setQrModalOpen(false)}
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-black/85 p-6 backdrop-blur-lg transition-all duration-300 animate-pop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-w-lg flex-col items-center rounded-3xl bg-surface p-8 text-center shadow-2xl overflow-hidden"
          >
            <span className="mb-2 text-xs font-bold uppercase tracking-widest text-primary">
              Scan to join Q&amp;A
            </span>
            <h2 className="font-display text-3xl font-bold text-ink mb-6">
              {room?.title ?? "Team Q&A"}
            </h2>
            <div className="relative rounded-2xl border-4 border-primary/20 bg-white p-4 shadow-inner overflow-hidden">
              <QrPanel url={origin ? `${origin}/r/${code}` : `/r/${code}`} code={code} size={230} />
              {/* High-tech scanning laser line */}
              <div className="pointer-events-none absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-accent to-transparent shadow-[0_0_12px_#ea580c] animate-laser" />
            </div>
            <div className="mt-6 flex flex-col items-center gap-1">
              <span className="text-sm font-medium text-ink-soft">Or visit on any browser:</span>
              <span className="font-mono text-xl font-bold text-primary">
                {origin ? `${origin.replace(/^https?:\/\//, "")}/r/${code}` : `/r/${code}`}
              </span>
            </div>
            <button
              onClick={() => setQrModalOpen(false)}
              className="mt-6 rounded-pill bg-muted px-6 py-2 text-sm font-bold text-ink hover:bg-border transition"
            >
              Close (Esc)
            </button>
          </div>
        </div>
      )}

      <div className="relative z-10 mx-auto flex min-h-dvh max-w-6xl flex-col px-6 py-8 sm:px-10 sm:py-12">
        {/* Header with Live Status & Crowd Excitement Meter */}
        <header className="mb-8 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 inline-flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-pill bg-white/10 px-3 py-1 text-sm font-bold uppercase tracking-wider text-white/90">
                {room?.status === "live" ? (
                  <>
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
                    </span>
                    Live now
                  </>
                ) : (
                  <>
                    <span className="h-2.5 w-2.5 rounded-full bg-white/70" />
                    Starts {formatScheduled(room?.scheduledFor ?? null) ?? "soon"}
                  </>
                )}
              </div>

              <span className="text-xs font-semibold text-white/70">
                {openQuestions.length} question{openQuestions.length === 1 ? "" : "s"}
              </span>

              {hiddenCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-pill border border-dashed border-white/30 px-3 py-1 text-xs font-bold text-white/70">
                  <Layers className="h-3.5 w-3.5 text-accent" />
                  {hiddenCount} behind the curtain
                </span>
              )}

              {/* Crowd Excitement Equalizer Wave */}
              <div className="flex items-center gap-1 rounded-pill bg-white/10 px-3 py-1 text-xs font-bold text-white/80">
                <span className="text-[10px] uppercase tracking-wider text-accent-soft mr-1">Crowd Wave</span>
                <div className="flex items-end gap-0.5 h-3.5">
                  <span
                    style={{ height: `${Math.max(25, Math.min(100, (state?.recentReactions.length ?? 0) * 18))}%` }}
                    className="w-1 rounded-full bg-accent transition-all duration-300 animate-pulse"
                  />
                  <span
                    style={{ height: `${Math.max(40, Math.min(100, (state?.recentReactions.length ?? 0) * 26))}%` }}
                    className="w-1 rounded-full bg-accent-soft transition-all duration-300"
                  />
                  <span
                    style={{ height: `${Math.max(20, Math.min(100, (state?.recentReactions.length ?? 0) * 14))}%` }}
                    className="w-1 rounded-full bg-star transition-all duration-300"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <InteractiveMascot size={48} />
              <h1 className="font-display text-4xl font-bold text-white sm:text-6xl">
                {room?.title ?? "Team Q&A"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {showQr ? (
              <div className="relative group">
                <div
                  onClick={() => setQrModalOpen(true)}
                  className="cursor-pointer bg-white/95 rounded-2xl p-3 shadow-xl transition hover:scale-105 hover:bg-white"
                  title="Click to enlarge QR code (or press Q)"
                >
                  <QrPanel
                    url={origin ? `${origin}/r/${code}` : `/r/${code}`}
                    code={code}
                    size={120}
                    caption="Scan to join"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowQr(false)}
                  className="absolute -top-2 -right-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-ink/90 text-white shadow-md transition hover:bg-destructive hover:scale-110"
                  title="Hide QR code (press H)"
                  aria-label="Hide QR code"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowQr(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white shadow-md backdrop-blur transition hover:bg-white/20 hover:scale-105"
                title="Show QR code (press H)"
              >
                <QrCode className="h-4 w-4 text-accent" />
                <span>Show QR</span>
              </button>
            )}

            <button
              onClick={toggleFullscreen}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white"
              title="Toggle Fullscreen (F)"
            >
              {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {/* Questions & Spotlight Area */}
        <main className="relative flex flex-1 flex-col justify-center gap-6">
          {openQuestions.length === 0 && hiddenCount > 0 ? (
            /* CURTAIN: questions are in, the host just hasn't shown them yet. */
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="flex items-end gap-2">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    style={{ animationDelay: `${i * 160}ms` }}
                    className="h-3 w-3 animate-bounce rounded-full bg-accent"
                  />
                ))}
              </div>
              <p className="mt-8 font-display text-5xl font-bold text-white/90 sm:text-7xl">
                {hiddenCount} question{hiddenCount === 1 ? "" : "s"} waiting
              </p>
              <p className="mt-4 text-2xl text-white/70">
                Your host is revealing them one at a time.
              </p>
              <p className="mt-8 text-xl text-white/50">
                Keep asking with code{" "}
                <span className="rounded-lg bg-white/15 px-3 py-1 font-mono font-bold tracking-[0.3em] text-white/80">
                  {code}
                </span>
              </p>
            </div>
          ) : openQuestions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="font-display text-5xl font-bold text-white/90 sm:text-7xl">
                {room?.status === "scheduled"
                  ? "Early questions appear here"
                  : "Questions appear here"}
              </p>
              <p className="mt-4 text-2xl text-white/70">
                Scan the QR or use code{" "}
                <span className="rounded-lg bg-white/15 px-3 py-1 font-mono font-bold tracking-[0.3em] text-white">
                  {code}
                </span>
              </p>
            </div>
          ) : starredQuestion ? (
            /* SPOTLIGHT MODE: Featured question gets massive center-stage presence + golden aura shimmer */
            <div className="flex flex-col gap-6">
              <div className="relative w-full rounded-3xl border-3 border-star bg-surface p-8 sm:p-10 shadow-2xl ring-8 ring-star/30 transition-all duration-300 animate-pop-in animate-shimmer-pulse">
                <div className="mb-4 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 rounded-pill bg-star px-4 py-1.5 text-sm font-bold text-white shadow-md uppercase tracking-wider">
                    <Star className="h-4 w-4 fill-white animate-spin-slow" />
                    Now Answering
                  </span>
                  <div className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2 font-display text-2xl font-bold text-white shadow-md">
                    <ArrowBigUp className="h-7 w-7 fill-white" />
                    <span>{starredQuestion.upvotes}</span>
                  </div>
                </div>

                <p className="font-display text-3xl font-bold leading-snug text-ink sm:text-5xl">
                  {starredQuestion.body}
                </p>

                <div className="mt-6 flex items-center gap-2 text-base font-semibold text-ink-soft">
                  <User className="h-5 w-5 text-primary" />
                  <span>Asked by {starredQuestion.nickname ?? "Anonymous"}</span>
                </div>
              </div>

              {/* Up Next Queue */}
              {upcomingQuestions.length > 0 && (
                <div>
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/70">
                    <Radio className="h-3.5 w-3.5" />
                    Up Next on the Board
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {upcomingQuestions.map((q) => (
                      <div
                        key={q.id}
                        className="rounded-2xl border border-white/10 bg-white/95 p-4 text-ink shadow-md"
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-ink-soft mb-1.5">
                          <span>{q.nickname ?? "Anonymous"}</span>
                          <span className="inline-flex items-center gap-1 font-display text-accent font-bold">
                            <ArrowBigUp className="h-4 w-4 fill-accent" /> {q.upvotes}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-sm font-medium text-ink">{q.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* STANDARD GRID MODE */
            <div className="flex flex-col gap-4">
              {upcomingQuestions.map((q, i) => (
                <div
                  key={q.id}
                  className={cn(
                    "animate-pop-in transition-transform duration-200",
                    i === 0 && "scale-[1.01]",
                  )}
                >
                  <QuestionCard question={q} variant="screen" />
                </div>
              ))}
            </div>
          )}
        </main>

        <footer className="mt-8 flex items-center justify-between text-sm text-white/50">
          <span>Pick Your Brain</span>
          <span>Press <kbd className="rounded bg-white/20 px-1.5 py-0.5 text-xs text-white">F</kbd> for fullscreen · <kbd className="rounded bg-white/20 px-1.5 py-0.5 text-xs text-white">Q</kbd> for QR</span>
        </footer>
      </div>
    </div>
  );
}

