"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowBigUp, Star, Flame, Sparkles, Trophy, Zap, RefreshCw } from "lucide-react";
import { InteractiveMascot } from "./InteractiveMascot";
import { cn } from "@/lib/cn";

interface SimQuestion {
  id: string;
  body: string;
  author: string;
  votes: number;
  starred?: boolean;
}

interface PhysicsBubble {
  id: number;
  emoji: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotSpeed: number;
  life: number;
}

const INITIAL_QUESTIONS: SimQuestion[] = [
  { id: "q1", body: "Will we get a 4-day work week trial this summer?", author: "Sarah (Engineering)", votes: 42, starred: true },
  { id: "q2", body: "What are our revenue goals before our Series B?", author: "Alex (Product)", votes: 38 },
  { id: "q3", body: "Can we have an in-person offsite in October?", author: "Maya (Design)", votes: 29 },
];

const EMOJIS = ["🔥", "👏", "❤️", "🚀", "😂", "💡"];

/**
 * Interactive Live Meeting Sandbox (Oil-Motion Input & Physics Lab).
 * Lets visitors test-drive a real live Townhall / AMA before creating a room:
 * - Continuous Energy Level Scrubbing (Quiet -> Engaged -> Electric -> Hyped)
 * - Live Upvote Race with FLIP layout reordering
 * - Interactive Emoji Cannon & Physics collision bubbles
 * - Real-time crowd reaction velocity
 */
export function InteractiveMeetingSandbox() {
  const [questions, setQuestions] = useState<SimQuestion[]>(INITIAL_QUESTIONS);
  const [energyLevel, setEnergyLevel] = useState<number>(65); // 0 to 100
  const [combo, setCombo] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<"sandbox" | "preview">("sandbox");
  const comboTimer = useRef<NodeJS.Timeout | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubblesRef = useRef<PhysicsBubble[]>([]);

  // Physics animation loop for floating emoji particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    const handleResize = () => {
      if (!canvas) return;
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    handleResize();
    window.addEventListener("resize", handleResize);

    function loop() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const bubbles = bubblesRef.current;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.08; // subtle gravity
        b.rotation += b.rotSpeed;
        b.life -= 0.012;

        // Bounce off walls
        if (b.x < 20 || b.x > canvas.width - 20) b.vx *= -0.7;
        if (b.y > canvas.height - 20) {
          b.y = canvas.height - 20;
          b.vy *= -0.6;
        }

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rotation);
        ctx.globalAlpha = Math.max(0, Math.min(1, b.life));
        ctx.font = `${b.size}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.emoji, 0, 0);
        ctx.restore();

        if (b.life <= 0) {
          bubbles.splice(i, 1);
        }
      }

      animId = requestAnimationFrame(loop);
    }

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Ambient crowd reaction generation based on energy slider
  useEffect(() => {
    if (energyLevel < 10) return;
    const intervalTime = Math.max(250, 2000 - energyLevel * 18);
    const interval = setInterval(() => {
      spawnBubble(EMOJIS[Math.floor(Math.random() * EMOJIS.length)], false);
    }, intervalTime);
    return () => clearInterval(interval);
  }, [energyLevel]);

  function spawnBubble(emoji: string, isUser = true) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.width || 400;
    const height = canvas.height || 300;

    const b: PhysicsBubble = {
      id: Date.now() + Math.random(),
      emoji,
      x: isUser ? width / 2 + (Math.random() - 0.5) * 120 : Math.random() * width,
      y: height - 10,
      vx: (Math.random() - 0.5) * 6,
      vy: -5 - Math.random() * 6 - (energyLevel / 100) * 4,
      size: isUser ? 32 + Math.random() * 12 : 24 + Math.random() * 8,
      rotation: (Math.random() - 0.5) * 0.4,
      rotSpeed: (Math.random() - 0.5) * 0.08,
      life: 1.0,
    };
    bubblesRef.current.push(b);

    if (isUser) {
      setCombo((prev) => prev + 1);
      if (comboTimer.current) clearTimeout(comboTimer.current);
      comboTimer.current = setTimeout(() => setCombo(0), 1800);
    }
  }

  function handleUpvote(id: string) {
    setQuestions((prev) => {
      const updated = prev.map((q) => (q.id === id ? { ...q, votes: q.votes + 1 } : q));
      // Re-sort dynamically with spotlight leader
      const sorted = [...updated].sort((a, b) => b.votes - a.votes);
      return sorted.map((q, idx) => ({ ...q, starred: idx === 0 }));
    });
    spawnBubble("🔥", true);
  }

  function handleReset() {
    setQuestions(INITIAL_QUESTIONS);
    setEnergyLevel(65);
    setCombo(0);
    bubblesRef.current = [];
  }

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border-2 border-border/80 bg-surface shadow-xl">
      {/* Header bar of sandbox */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-muted/40 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <InteractiveMascot size={34} />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-bold text-ink sm:text-lg">
                Interactive Meeting Sandbox
              </span>
              <span className="rounded-pill bg-accent/15 px-2.5 py-0.5 text-[11px] font-bold text-accent">
                LIVE DEMO
              </span>
            </div>
            <p className="text-xs text-ink-soft">Try upvoting &amp; launching reactions</p>
          </div>
        </div>

        <button
          onClick={handleReset}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-primary hover:text-primary"
        >
          <RefreshCw className="h-3 w-3" /> Reset
        </button>
      </div>

      <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Left: Interactive Questions & Upvote Race */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-ink-soft">
            <span>Live Question Stream ({questions.length})</span>
            <span className="flex items-center gap-1 text-primary">
              <Trophy className="h-3.5 w-3.5" /> Leader gets spotlight
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                style={{
                  transition: "all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)",
                }}
                className={cn(
                  "relative flex items-center gap-3 rounded-2xl border p-4 shadow-sm transition-all duration-300",
                  q.starred
                    ? "border-star bg-amber-500/5 ring-2 ring-star/40 shadow-star/15"
                    : "border-border bg-bg hover:border-primary/50",
                )}
              >
                {/* Upvote Button with elastic bounce */}
                <button
                  type="button"
                  onClick={() => handleUpvote(q.id)}
                  className={cn(
                    "flex shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border-2 px-3 py-2 transition-transform duration-200 active:scale-90 hover:scale-105",
                    q.starred
                      ? "border-star bg-star text-white shadow-xs"
                      : "border-border bg-surface text-ink hover:border-accent",
                  )}
                  title="Upvote this question"
                >
                  <ArrowBigUp className="h-5 w-5 fill-current" />
                  <span className="font-display text-base font-bold leading-none">{q.votes}</span>
                </button>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink sm:text-base">{q.body}</p>
                  <span className="mt-1 block text-xs font-medium text-ink-soft">{q.author}</span>
                </div>

                {q.starred && (
                  <div className="flex shrink-0 items-center gap-1 rounded-pill bg-star/20 px-2.5 py-1 text-xs font-bold text-star animate-pop-in">
                    <Star className="h-3.5 w-3.5 fill-star" />
                    <span>#1 Top</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Energy Reactor & Reaction Cannon */}
        <div className="relative flex flex-col justify-between rounded-2xl border border-border bg-bg p-5 shadow-inner">
          {/* Canvas for floating physics emojis */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full rounded-2xl"
          />

          <div>
            {/* Energy Slider / Knob */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink">
                  <Zap className="h-3.5 w-3.5 text-accent" />
                  Crowd Energy: {energyLevel}%
                </span>
                <span className="text-xs font-bold text-accent">
                  {energyLevel < 30 ? "Quiet 🥱" : energyLevel < 70 ? "Engaged 💬" : "Electric 🔥"}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={energyLevel}
                onChange={(e) => setEnergyLevel(Number(e.target.value))}
                className="h-2.5 w-full cursor-pointer appearance-none rounded-pill bg-border accent-accent outline-none"
              />
            </div>

            {/* Combo Streak Counter */}
            <div className="mb-4 flex items-center justify-between rounded-xl bg-surface/80 p-3 border border-border">
              <span className="text-xs font-semibold text-ink-soft">Reaction Stream</span>
              <span
                className={cn(
                  "font-display text-sm font-bold transition-all duration-200",
                  combo > 0 ? "scale-110 text-accent" : "text-ink-soft",
                )}
              >
                {combo > 0 ? `⚡ ${combo}x STREAK!` : "Ready to react"}
              </span>
            </div>
          </div>

          {/* Reaction Launchpad Pads */}
          <div className="relative z-10 mt-auto">
            <span className="mb-2 block text-center text-xs font-bold uppercase tracking-wider text-ink-soft">
              Tap soundboard to react
            </span>
            <div className="grid grid-cols-6 gap-2">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => spawnBubble(emoji, true)}
                  className="flex h-12 w-full cursor-pointer items-center justify-center rounded-2xl border-2 border-border bg-surface text-2xl shadow-xs transition-all duration-150 hover:-translate-y-1 hover:border-accent hover:shadow-md active:scale-80"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
