"use client";

import { Radio, CalendarClock, MessageSquarePlus } from "lucide-react";
import type { Room } from "@/lib/types";
import { cn } from "@/lib/cn";

/** Compact pill: Live / Scheduled / Accepting early. Shared across the three views. */
export function RoomBadge({
  room,
  size = "md",
}: {
  room: Pick<Room, "status" | "scheduledFor">;
  size?: "md" | "lg";
}) {
  const live = room.status === "live";
  const scheduled = room.status === "scheduled";
  const big = size === "lg";

  if (live) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-2 rounded-pill bg-accent/15 px-3 py-1 font-bold uppercase tracking-wider text-accent",
          big && "px-4 py-1.5 text-base",
        )}
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
        </span>
        Live now
      </span>
    );
  }

  if (scheduled) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-2 rounded-pill bg-primary/10 px-3 py-1 font-bold uppercase tracking-wider text-primary",
          big && "px-4 py-1.5 text-base",
        )}
      >
        <CalendarClock className={big ? "h-4 w-4" : "h-3.5 w-3.5"} />
        Scheduled
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 rounded-pill bg-muted px-3 py-1 font-bold uppercase tracking-wider text-ink-soft">
      <Radio className="h-3.5 w-3.5" />
      {room.status}
    </span>
  );
}

/** Format the ISO scheduled time as a friendly local string. */
export function formatScheduled(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

/** Participant-facing hint for the pre-event phase. */
export function EarlyQuestionsHint({ room }: { room: Pick<Room, "status"> }) {
  if (room.status !== "scheduled") return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
      <MessageSquarePlus className="h-4 w-4" />
      Accepting questions early, so ask ahead of time
    </span>
  );
}
