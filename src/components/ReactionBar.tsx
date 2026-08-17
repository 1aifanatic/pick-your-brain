"use client";

import { REACTION_EMOJIS } from "@/lib/types";
import { cn } from "@/lib/cn";

/**
 * The row of fireable reactions. Emojis here are reaction CONTENT (the
 * signature element), not UI icons. Each tap POSTs a reaction and triggers a
 * local storm for instant feedback.
 */
export function ReactionBar({
  onFire,
  size = "md",
}: {
  onFire: (emoji: string) => void;
  size?: "md" | "lg";
}) {
  return (
    <div className="flex w-full items-center justify-between sm:justify-center gap-1.5 sm:gap-3">
      {REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          aria-label={`React with ${emoji}`}
          onClick={() => onFire(emoji)}
          className={cn(
            "flex shrink-0 cursor-pointer select-none items-center justify-center rounded-full border-2 border-transparent bg-surface shadow-sm transition-all duration-200",
            "hover:-translate-y-1 hover:border-accent hover:shadow-md active:scale-90",
            "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
            size === "lg"
              ? "h-14 w-14 text-2xl sm:h-20 sm:w-20 sm:text-4xl"
              : "h-11 w-11 text-xl sm:h-13 sm:w-13 sm:text-2xl",
          )}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
