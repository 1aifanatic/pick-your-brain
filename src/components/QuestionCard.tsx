"use client";

import { useState } from "react";
import { ArrowBigUp, Star, Check, User, Sparkles, Eye, EyeOff } from "lucide-react";
import type { Question, RevealMode } from "@/lib/types";
import { cn } from "@/lib/cn";

type Variant = "participant" | "screen" | "host";

interface Props {
  question: Question;
  variant?: Variant;
  onUpvote?: (id: string) => void;
  onStatus?: (id: string, status: Question["status"]) => void;
  /** Host only: when "one", the card shows a per-question big-screen reveal toggle. */
  revealMode?: RevealMode;
  onReveal?: (id: string, revealed: boolean) => void;
}

const STATUS_LABEL: Record<Question["status"], string> = {
  open: "Open",
  starred: "Starred",
  answered: "Answered",
};

export function QuestionCard({
  question,
  variant = "participant",
  onUpvote,
  onStatus,
  revealMode = "all",
  onReveal,
}: Props) {
  const q = question;
  const big = variant === "screen";
  const [bouncing, setBouncing] = useState(false);
  // Behind the curtain: host is revealing one at a time and this one hasn't
  // made it to the big screen yet.
  const curtained =
    variant === "host" && revealMode === "one" && !q.revealed && q.status !== "answered";

  function handleVote() {
    if (!onUpvote || variant === "host") return;
    setBouncing(true);
    setTimeout(() => setBouncing(false), 500);
    onUpvote(q.id);
  }

  return (
    <div
      className={cn(
        "relative w-full rounded-card border bg-surface p-5 shadow-md transition-all duration-300",
        q.status === "answered" && "opacity-60 bg-muted/40",
        q.status === "starred"
          ? "border-star ring-4 ring-star/30 shadow-star/10"
          : "border-border hover:border-primary/50",
        curtained && q.status !== "starred" && "border-dashed border-ink-soft/40 bg-muted/20",
        big && "p-7",
      )}
      style={big ? { borderRadius: "1.35rem" } : undefined}
    >
      {q.status === "starred" && (
        <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-pill bg-star px-3.5 py-1 text-xs font-bold text-white shadow-md animate-pop-in">
          <Star className="h-3.5 w-3.5 fill-white animate-spin-slow" /> Top question
        </span>
      )}

      <div className={cn("flex items-start gap-4", big && "gap-6")}>
        {/* Upvote Button with Elastic Blast Animation */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={handleVote}
            disabled={variant === "host" || !onUpvote}
            aria-label="Upvote"
            className={cn(
              "group relative flex shrink-0 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 px-3.5 py-2.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:cursor-default",
              q.mine
                ? "border-accent bg-accent text-white shadow-md shadow-accent/25"
                : "border-border bg-muted/70 text-ink hover:border-accent/70 hover:bg-surface",
              bouncing && "scale-125 -rotate-3",
              big && "px-6 py-4",
            )}
          >
            <ArrowBigUp
              className={cn(
                "fill-current transition-transform duration-200 group-hover:-translate-y-0.5",
                bouncing && "scale-110",
                big ? "h-8 w-8" : "h-6 w-6",
              )}
            />
            <span
              className={cn(
                "font-display font-bold leading-none tabular-nums transition-transform duration-200",
                bouncing && "scale-110",
                big ? "text-2xl" : "text-lg",
              )}
            >
              {q.upvotes}
            </span>
          </button>

          {/* Micro burst particles when bouncing */}
          {bouncing && (
            <div className="pointer-events-none absolute -inset-2 flex items-center justify-center animate-ping opacity-60">
              <span className="h-full w-full rounded-2xl bg-accent/40" />
            </div>
          )}
        </div>

        {/* Body */}
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "font-medium text-ink",
              big ? "text-3xl leading-snug font-bold" : "text-base leading-relaxed sm:text-lg",
            )}
          >
            {q.body}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-soft/80">
            <span className="inline-flex items-center gap-1 font-semibold">
              <User className="h-3.5 w-3.5 text-primary" />
              {q.nickname ?? "Anonymous"}
            </span>
            {q.status !== "open" && (
              <span className="inline-flex items-center gap-1 font-bold">
                {q.status === "answered" ? (
                  <Check className="h-3.5 w-3.5 text-primary" />
                ) : (
                  <Star className="h-3.5 w-3.5 fill-star text-star" />
                )}
                {STATUS_LABEL[q.status]}
              </span>
            )}
            {variant === "host" && revealMode === "one" && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 font-bold",
                  q.revealed ? "text-primary" : "text-ink-soft/70",
                )}
              >
                {q.revealed ? (
                  <>
                    <Eye className="h-3.5 w-3.5" /> On screen
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" /> Behind the curtain
                  </>
                )}
              </span>
            )}
          </div>
        </div>

        {/* Host controls */}
        {variant === "host" && onStatus && (
          <div className="flex shrink-0 flex-col gap-2">
            {revealMode === "one" && onReveal && (
              <button
                type="button"
                onClick={() => onReveal(q.id, !q.revealed)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1 rounded-pill border px-3 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 hover:scale-105 active:scale-95",
                  q.revealed
                    ? "border-accent bg-accent text-white shadow-xs"
                    : "border-dashed border-ink-soft/50 bg-surface text-ink hover:border-accent hover:text-accent",
                )}
                title={q.revealed ? "Pull back off the big screen" : "Push to the big screen"}
              >
                {q.revealed ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {q.revealed ? "Revealed" : "Reveal"}
              </button>
            )}
            <button
              type="button"
              onClick={() => onStatus(q.id, q.status === "starred" ? "open" : "starred")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 rounded-pill border px-3 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 hover:scale-105 active:scale-95",
                q.status === "starred"
                  ? "border-star bg-star text-white shadow-xs"
                  : "border-border bg-surface text-ink hover:border-star",
              )}
            >
              <Star className={cn("h-3.5 w-3.5", q.status === "starred" && "fill-white")} />
              {q.status === "starred" ? "Starred" : "Star"}
            </button>
            <button
              type="button"
              onClick={() => onStatus(q.id, q.status === "answered" ? "open" : "answered")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 rounded-pill border px-3 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 hover:scale-105 active:scale-95",
                q.status === "answered"
                  ? "border-primary bg-primary text-white shadow-xs"
                  : "border-border bg-surface text-ink hover:border-primary",
              )}
            >
              <Check className="h-3.5 w-3.5" />
              {q.status === "answered" ? "Answered" : "Mark answered"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
