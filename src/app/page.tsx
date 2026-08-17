"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  QrCode,
  MessageSquarePlus,
  MonitorPlay,
  Loader2,
  Sparkles,
  Heart,
  CalendarClock,
  ChevronDown,
  ArrowRight,
  History,
  Trash2,
  Radio,
} from "lucide-react";
import { api, getHostedRooms, removeHostedRoom, type RecentHostedRoom } from "@/lib/client";
import type { CreateRoomResponse } from "@/lib/types";
import { LiveBoardPreview } from "@/components/LiveBoardPreview";
import { InteractiveMascot } from "@/components/InteractiveMascot";
import { InteractiveMeetingSandbox } from "@/components/InteractiveMeetingSandbox";
import { GithubIcon } from "@/components/GithubIcon";

const REPO_URL = "https://github.com/1aifanatic/pick-your-brain";

export default function HomePage() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [showSched, setShowSched] = useState(false);
  const [eventTitle, setEventTitle] = useState("");
  const [when, setWhen] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [recentRooms, setRecentRooms] = useState<RecentHostedRoom[]>([]);

  useEffect(() => {
    setRecentRooms(getHostedRooms());
  }, []);

  async function create(opts?: { title?: string; scheduledFor?: string }) {
    setCreating(true);
    try {
      const res = await api<CreateRoomResponse>("/api/rooms", {
        method: "POST",
        body: JSON.stringify(opts ?? {}),
      });
      router.push(`/r/${res.code}/host?h=${res.hostToken}`);
    } catch {
      setCreating(false);
    }
  }

  async function schedule() {
    if (!when || creating) return;
    const iso = new Date(when).toISOString();
    if (Number.isNaN(new Date(iso).getTime())) return;
    await create({ title: eventTitle.trim() || undefined, scheduledFor: iso });
  }

  function handleJoin(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const clean = joinCode.trim().replace(/[^a-zA-Z0-9_-]/g, "");
    if (!clean) return;
    router.push(`/r/${clean}`);
  }

  function handleDeleteRecent(code: string, e: React.MouseEvent) {
    e.stopPropagation();
    removeHostedRoom(code);
    setRecentRooms(getHostedRooms());
  }

  function Step({ n, icon, title, body }: { n: string, icon: React.ReactNode, title: string, body: string }) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          {icon}
        </div>
        <h3 className="font-display text-xl font-bold text-ink">{n}. {title}</h3>
        <p className="text-ink-soft leading-relaxed">{body}</p>
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      {/* Top bar */}
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <InteractiveMascot size={36} />
          <span className="font-display text-lg font-bold text-ink">Pick Your Brain</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Quick Join form in header */}
          <form onSubmit={handleJoin} className="relative flex items-center">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Enter room code"
              maxLength={12}
              className="w-36 rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink placeholder:normal-case placeholder:font-normal placeholder:tracking-normal placeholder:text-ink-soft/60 focus:w-44 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30 transition-all sm:w-40 sm:text-sm"
            />
            <button
              type="submit"
              disabled={!joinCode.trim()}
              className="absolute right-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white disabled:opacity-0 transition hover:bg-primary/90"
              aria-label="Join room"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="Pick Your Brain is open source — star it or send a PR"
            className="inline-flex cursor-pointer items-center gap-2 rounded-pill border border-border px-3 py-2 text-sm font-bold text-ink transition hover:border-ink hover:bg-surface"
          >
            <GithubIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Star on GitHub</span>
            <span className="sr-only sm:hidden">Pick Your Brain on GitHub</span>
          </a>

          <button
            onClick={() => create()}
            disabled={creating}
            className="inline-flex cursor-pointer items-center gap-2 rounded-pill border-2 border-primary px-4 py-2 text-sm font-bold text-primary transition hover:bg-primary hover:text-white disabled:opacity-50"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Start a room
          </button>
        </div>
      </header>

      {/* Hero: asymmetric with interactive Brainy Mascot & 3D Stage */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pt-12">
        <div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-pill bg-accent-soft/30 px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Free · No login
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <Sparkles className="h-3 w-3" /> 30-Day Active Rooms
            </span>
          </div>
          <h1 className="mt-4 font-display text-5xl font-bold leading-[1.05] text-ink sm:text-6xl lg:text-7xl">
            Turn boring
            <span className="relative whitespace-nowrap">
              {" "}
              <span className="relative z-10 text-accent">all-hands</span>
              <span className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 bg-primary-soft/40 sm:h-4" />
            </span>{" "}
            into a conversation.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl">
            Your team scans a code, asks anonymous questions, and fires emoji
            reactions. Everything lands live on the big screen, so the good
            questions get answered, not lost in the chat.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
            <button
              onClick={() => create()}
              disabled={creating}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-pill bg-accent px-7 py-3.5 text-base font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Sparkles className="h-5 w-5" />
              )}
              Start a room, it&apos;s free
            </button>

            {/* Direct Join button in Hero for mobile / big screen viewers */}
            <form onSubmit={handleJoin} className="flex w-full sm:w-auto items-center gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Code (e.g. 7X9K)"
                maxLength={12}
                className="flex-1 sm:w-40 rounded-pill border-2 border-border bg-surface px-4 py-3 text-sm font-bold uppercase tracking-wider text-ink placeholder:normal-case placeholder:font-medium placeholder:tracking-normal placeholder:text-ink-soft/60 focus:border-primary focus:outline-none focus:ring-4 focus:ring-ring/30"
              />
              <button
                type="submit"
                disabled={!joinCode.trim()}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-pill bg-primary px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-primary/90 disabled:opacity-50"
              >
                Join
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="mt-3 flex items-center gap-4 text-sm text-ink-soft">
            <span>No account. No setup. No catch.</span>
          </div>

          {/* Schedule for a future event: collect questions ahead of time */}
          <div className="mt-6">
            <button
              onClick={() => setShowSched((s) => !s)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-primary transition hover:text-ink-soft"
            >
              <CalendarClock className="h-4 w-4" />
              or schedule a future event
              <ChevronDown
                className={"h-4 w-4 transition-transform " + (showSched ? "rotate-180" : "")}
              />
            </button>
            {showSched && (
              <div className="mt-3 flex flex-col gap-2 rounded-card border border-border bg-surface p-4 shadow-sm sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-soft/70">
                    Event name (optional)
                  </label>
                  <input
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value.slice(0, 80))}
                    placeholder="Q3 All-Hands"
                    className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink outline-none transition focus:border-primary focus:ring-4 focus:ring-ring/30"
                  />
                </div>
                <div className="flex-1">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-soft/70">
                    When (up to 30 days prior)
                  </label>
                  <input
                    type="datetime-local"
                    value={when}
                    min={new Date().toISOString().slice(0, 16)}
                    max={new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)}
                    onChange={(e) => setWhen(e.target.value)}
                    className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink outline-none transition focus:border-primary focus:ring-4 focus:ring-ring/30"
                  />
                </div>
                <button
                  onClick={schedule}
                  disabled={!when || creating}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-pill bg-primary px-5 py-2.5 font-semibold text-white shadow-md transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarClock className="h-4 w-4" />}
                  Schedule room
                </button>
              </div>
            )}
            {showSched && (
              <p className="mt-2 text-xs text-ink-soft">
                Scheduled rooms open immediately to collect questions and remain active for 30 days before automatic deactivation.
              </p>
            )}
          </div>

          {/* Recent Hosted Rooms recovery */}
          {recentRooms.length > 0 && (
            <div className="mt-8 rounded-card border border-border/80 bg-surface/80 p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-soft">
                  <History className="h-4 w-4 text-primary" />
                  Your Recent Rooms
                </div>
                <span className="text-xs text-ink-soft/70">Stored on this browser</span>
              </div>
              <div className="flex flex-col gap-2">
                {recentRooms.slice(0, 3).map((r) => (
                  <div
                    key={r.code}
                    onClick={() => router.push(`/r/${r.code}/host?h=${r.hostToken}`)}
                    className="group flex cursor-pointer items-center justify-between rounded-xl border border-border bg-bg px-3 py-2 text-sm transition hover:border-primary hover:bg-surface hover:shadow-xs"
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary-soft/50 font-mono text-xs font-bold text-primary">
                        {r.code}
                      </span>
                      <span className="truncate font-semibold text-ink">
                        {r.title || "Untitled Room"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-pill bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary group-hover:bg-primary group-hover:text-white transition">
                        <Radio className="h-3 w-3" /> Host dashboard
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteRecent(r.code, e)}
                        className="p-1 text-ink-soft/50 hover:text-red-500 transition"
                        title="Remove from history"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:pl-4">
          <LiveBoardPreview />
          <p className="mt-3 text-center text-sm text-ink-soft">
            ↑ a live peek at the big-screen board
          </p>
        </div>
      </section>


      {/* How it works: outcomes, not feature lists */}
      <section className="border-t border-border bg-surface/60">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
            Three steps. Under ten seconds.
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <Step
              n="1"
              icon={<QrCode className="h-6 w-6" />}
              title="Put the code on screen"
              body="One click gives you a QR code and join link. Your team scans it from their phone. Nothing to install, no account to make."
            />
            <Step
              n="2"
              icon={<MessageSquarePlus className="h-6 w-6" />}
              title="They ask & react"
              body="Anonymous questions pour in. People upvote the ones they care about and fire emoji reactions (👏 🔥 ❤️) that float across the screen."
            />
            <Step
              n="3"
              icon={<MonitorPlay className="h-6 w-6" />}
              title="You answer live"
              body="Star the question you're taking. It jumps to the top, big and readable. Mark it answered, move on. The whole room follows along."
            />
          </div>
        </div>
      </section>

      {/* Interactive Meeting Sandbox Playground */}
      <section className="border-t border-border bg-surface/40 py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-pill bg-primary/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-primary">
              <Sparkles className="h-3.5 w-3.5" /> Interactive Sandbox
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
              Experience a live meeting before you start.
            </h2>
            <p className="mt-3 text-base text-ink-soft sm:text-lg">
              Smash upvotes to test the live ranking race, launch reaction physics, and watch the crowd energy ignite.
            </p>
          </div>

          <InteractiveMeetingSandbox />
        </div>
      </section>

      {/* Final CTA band */}
      <section className="mx-auto max-w-6xl px-5 py-20 text-center sm:px-8">
        <h2 className="font-display text-4xl font-bold text-ink sm:text-5xl">
          Your next meeting deserves better questions.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-ink-soft">
          Free forever for teams. Start a room and share the code.
        </p>
        <button
          onClick={() => create()}
          disabled={creating}
          className="mt-8 inline-flex cursor-pointer items-center gap-2 rounded-pill bg-accent px-8 py-4 text-lg font-bold text-white shadow-lg transition hover:-translate-y-0.5 disabled:opacity-60"
        >
          {creating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
          Start a room
        </button>
      </section>

      {/* Open source: the code is yours too */}
      <section className="border-t border-border bg-surface/60">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <div className="flex flex-col items-start gap-8 rounded-card border border-border bg-surface p-8 shadow-sm sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-pill bg-ink/5 px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink">
                <GithubIcon className="h-3.5 w-3.5" /> Open source · MIT
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
                Free to use. Free to fork.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-ink-soft sm:text-lg">
                Every line of Pick Your Brain is public. Read it, self-host it on
                your own Cloudflare account, or open a pull request. Found a bug,
                want a feature, or fancy your first open-source contribution? The
                issues are open and good-first-issues are labelled — we&apos;d love
                the help.
              </p>
            </div>
            <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col">
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-pill bg-ink px-6 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <GithubIcon className="h-4 w-4" />
                View the code
              </a>
              <a
                href={`${REPO_URL}/blob/main/CONTRIBUTING.md`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-pill border-2 border-border px-6 py-3 text-sm font-bold text-ink transition hover:border-ink hover:bg-bg"
              >
                How to contribute
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-ink-soft sm:flex-row sm:px-8">
          <span>Pick Your Brain · live Q&amp;A for teams.</span>
          <div className="flex items-center gap-4">
            <a href="/privacy" className="cursor-pointer font-semibold transition hover:text-ink">
              Privacy
            </a>
            <a href="/terms" className="cursor-pointer font-semibold transition hover:text-ink">
              Terms
            </a>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex cursor-pointer items-center gap-1.5 font-semibold transition hover:text-ink"
            >
              <GithubIcon className="h-4 w-4" />
              GitHub
            </a>
            <span className="inline-flex items-center gap-1">
              <Heart className="h-4 w-4 fill-accent text-accent" /> Free &amp; open source
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Step({
  n,
  icon,
  title,
  body,
}: {
  n: string;
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="relative rounded-card border border-border bg-surface p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white shadow-md">
          {icon}
        </span>
        <span className="font-display text-4xl font-bold text-primary-soft/50">{n}</span>
      </div>
      <h3 className="font-display text-xl font-bold text-ink">{title}</h3>
      <p className="mt-2 text-ink-soft">{body}</p>
    </div>
  );
}
