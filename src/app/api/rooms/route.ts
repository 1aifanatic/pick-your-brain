import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRepo } from "@/lib/db";

const Body = z.object({
  title: z.string().trim().min(1).max(80).optional(),
  scheduledFor: z.string().datetime().optional().or(z.literal("").transform(() => undefined)),
});

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function resolveScheduled(raw: string | undefined): string | null {
  if (!raw) return null;
  const t = new Date(raw).getTime();
  if (!Number.isFinite(t)) return null;
  const now = Date.now();
  // Don't schedule more than 30 days in advance, or in the past
  if (t > now + THIRTY_DAYS_MS || t < now - 5 * 60 * 1000) {
    return null;
  }
  return new Date(t).toISOString();
}

/** POST /api/rooms: host creates a room (live now, or scheduled for a future event). */
export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const repo = await getRepo();
  const scheduledFor = resolveScheduled(parsed.data.scheduledFor);
  const created = await repo.createRoom({
    title: parsed.data.title ?? "Team Q&A",
    scheduledFor,
  });
  return NextResponse.json({
    code: created.code,
    title: created.title,
    hostToken: created.hostToken,
    status: created.status,
    scheduledFor: created.scheduledFor,
    joinUrl: `/r/${created.code}`,
    screenUrl: `/r/${created.code}/screen`,
    hostUrl: `/r/${created.code}/host?h=${created.hostToken}`,
  });
}
