"use client";

import { useEffect, useRef, useState } from "react";
import type { Reaction } from "@/lib/types";
import { cn } from "@/lib/cn";

interface Floater {
  key: string;
  emoji: string;
  left: number; // %
  endX: number; // px
  drift: number; // deg
  size: number; // rem
  duration: number; // s
  swayDelay: number; // s
}

/**
 * The signature element of Pick Your Brain: emoji reactions that rise, drift and
 * fade across the screen with natural buoyancy and interactive air breeze.
 */
export function EmojiStorm({
  reactions,
  maxConcurrent = 75,
  className,
}: {
  reactions: Reaction[];
  maxConcurrent?: number;
  className?: string;
}) {
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const seen = useRef<Set<string>>(new Set());
  const [windX, setWindX] = useState(0);

  useEffect(() => {
    function handlePointerMove(e: MouseEvent | TouchEvent) {
      const clientX = "touches" in e ? e.touches[0]?.clientX ?? 0 : e.clientX;
      if (typeof window !== "undefined") {
        const offset = ((clientX / window.innerWidth) - 0.5) * 50; // -25px to +25px breeze
        setWindX(offset);
      }
    }
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, []);

  useEffect(() => {
    const fresh = reactions.filter((r) => !seen.current.has(r.id));
    if (fresh.length === 0) return;
    fresh.forEach((r) => seen.current.add(r.id));
    const spawned: Floater[] = fresh.map((r) => ({
      key: r.id,
      emoji: r.emoji,
      left: 5 + Math.random() * 90,
      endX: Math.round((Math.random() - 0.5) * 220),
      drift: Math.round((Math.random() - 0.5) * 45),
      size: 2.3 + Math.random() * 2.5,
      duration: 2.6 + Math.random() * 1.5,
      swayDelay: Math.random() * 0.4,
    }));
    setFloaters((prev) => [...prev, ...spawned].slice(-maxConcurrent));
  }, [reactions, maxConcurrent]);

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 z-30 overflow-hidden",
        className,
      )}
      aria-hidden="true"
    >
      {floaters.map((f) => {
        const totalEndX = f.endX + windX;
        const style = {
          position: "absolute" as const,
          left: `${f.left}%`,
          bottom: "-3.5rem",
          fontSize: `${f.size}rem`,
          lineHeight: 1,
          filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.22))",
          "--end-x": `${totalEndX}px`,
          "--drift": `${f.drift}deg`,
          animation: `storm-rise ${f.duration}s cubic-bezier(0.22, 1, 0.36, 1) forwards`,
          transition: "transform 0.4s ease-out",
          willChange: "transform, opacity",
        } as React.CSSProperties;
        return (
          <span
            key={f.key}
            style={style}
            onAnimationEnd={() =>
              setFloaters((prev) => prev.filter((x) => x.key !== f.key))
            }
          >
            {f.emoji}
          </span>
        );
      })}
    </div>
  );
}
