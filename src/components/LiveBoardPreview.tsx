"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowBigUp, Star, Radio } from "lucide-react";
import { EmojiStorm } from "./EmojiStorm";
import { REACTION_EMOJIS, type Reaction } from "@/lib/types";
import { cn } from "@/lib/cn";

const SEED_QUESTIONS = [
  { body: "What's the #1 priority for Q3?", votes: 24, starred: true },
  { body: "How does the new pricing affect existing customers?", votes: 17 },
  { body: "Can we hire another support engineer?", votes: 11 },
];

let counter = 0;

/**
 * The homepage hero centerpiece: a self-contained, interactive 3D physics mock
 * of the big-screen board. Responds dynamically to mouse movement / touch with
 * smooth perspective tilt and depth parallax.
 */
export function LiveBoardPreview() {
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, lightX: 50, lightY: 50 });

  useEffect(() => {
    const id = setInterval(() => {
      const emoji = REACTION_EMOJIS[Math.floor(Math.random() * REACTION_EMOJIS.length)];
      counter += 1;
      const r: Reaction = {
        id: `preview-${counter}`,
        emoji,
        createdAt: new Date().toISOString(),
      };
      setReactions((prev) => [...prev.slice(-40), r]);
    }, 800);
    return () => clearInterval(id);
  }, []);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = (x / rect.width - 0.5) * 2; // -1 to 1
    const py = (y / rect.height - 0.5) * 2; // -1 to 1
    setTilt({
      rx: -py * 7, // rotateX
      ry: px * 7, // rotateY
      lightX: (x / rect.width) * 100,
      lightY: (y / rect.height) * 100,
    });
  }

  function handleMouseLeave() {
    setTilt({ rx: 0, ry: 0, lightX: 50, lightY: 50 });
  }

  return (
    <div
      style={{ perspective: "1000px" }}
      className="w-full select-none"
    >
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
          transition: "transform 0.22s cubic-bezier(0.2, 0.8, 0.4, 1)",
          transformStyle: "preserve-3d",
        }}
        className="stage-dark relative overflow-hidden rounded-3xl p-6 shadow-2xl ring-1 ring-white/20 sm:p-8 cursor-pointer group transition-shadow duration-300 hover:shadow-indigo-500/20"
      >
        {/* Dynamic Light Sheen / Glass reflection */}
        <div
          className="pointer-events-none absolute inset-0 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle 320px at ${tilt.lightX}% ${tilt.lightY}%, rgba(255,255,255,0.12), transparent 80%)`,
          }}
        />

        <EmojiStorm reactions={reactions} />

        <div
          style={{ transform: "translateZ(30px)" }}
          className="relative z-10 mb-5 flex items-center justify-between transition-transform duration-200"
        >
          <div className="inline-flex items-center gap-2 rounded-pill bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-white/90 backdrop-blur-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            Live AMA Board
          </div>
          <span className="flex items-center gap-1.5 font-display text-sm font-semibold text-white/80">
            <Radio className="h-3.5 w-3.5 text-accent animate-pulse" />
            Interactive Preview
          </span>
        </div>

        <div
          style={{ transform: "translateZ(20px)" }}
          className="relative z-10 flex flex-col gap-3 transition-transform duration-200"
        >
          {SEED_QUESTIONS.map((q, i) => (
            <div
              key={q.body}
              className={cn(
                "flex items-center gap-3 rounded-2xl bg-white/95 p-4 shadow-lg backdrop-blur transition-all duration-200 hover:scale-[1.02] hover:bg-white",
                q.starred && "border-2 border-star ring-4 ring-star/30 bg-white",
              )}
            >
              <div
                className={cn(
                  "flex shrink-0 flex-col items-center rounded-xl border-2 px-3 py-1.5 text-white transition-transform duration-200 group-hover:scale-105",
                  q.starred ? "border-star bg-star text-white" : "border-accent bg-accent text-white",
                )}
              >
                <ArrowBigUp className="h-5 w-5 fill-current" />
                <span className="font-display text-base font-bold leading-none">{q.votes}</span>
              </div>
              <p className="flex-1 text-sm font-semibold text-ink sm:text-base">{q.body}</p>
              {q.starred && (
                <div className="flex items-center gap-1 rounded-pill bg-star/15 px-2 py-0.5 text-xs font-bold text-star">
                  <Star className="h-4 w-4 shrink-0 fill-star text-star animate-spin-slow" />
                  <span>Spotlight</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
