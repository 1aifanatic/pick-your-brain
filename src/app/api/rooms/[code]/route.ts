import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRepo } from "@/lib/db";
import type { RevealMode, RoomStatus } from "@/lib/types";

/** GET /api/rooms/[code]?client=<clientId>: the single poll endpoint. */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const client = req.nextUrl.searchParams.get("client") ?? "";
  const repo = await getRepo();
  const state = await repo.getRoomState(code, client);
  if (!state) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  return NextResponse.json(state);
}

const PatchBody = z.object({
  status: z.enum(["scheduled", "live", "paused", "archived"]).optional(),
  scheduledFor: z.string().datetime().nullable().optional(),
  title: z.string().trim().min(1).max(80).optional(),
  revealMode: z.enum(["all", "one"]).optional(),
});

/** PATCH /api/rooms/[code]: host only (x-host-token). Start/pause/archive, reschedule, rename. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const hostToken = req.headers.get("x-host-token");
  const repo = await getRepo();
  const room = await repo.getRoom(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  if (!hostToken || hostToken !== room.host_token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = PatchBody.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const updated = await repo.updateRoom(code, parsed.data as {
    status?: RoomStatus;
    scheduledFor?: string | null;
    title?: string;
    revealMode?: RevealMode;
  });
  if (!updated) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  return NextResponse.json({
    code: updated.code,
    title: updated.title,
    status: updated.status,
    scheduledFor: updated.scheduled_for,
    revealMode: updated.reveal_mode === "one" ? "one" : "all",
  });
}
