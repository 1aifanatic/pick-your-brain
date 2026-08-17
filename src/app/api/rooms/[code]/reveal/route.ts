import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRepo } from "@/lib/db";

const Body = z.object({
  /** Omit to apply to every question in the room (reveal all / hide all). */
  questionId: z.string().min(1).optional(),
  revealed: z.boolean(),
});

/** POST /api/rooms/[code]/reveal: host only (x-host-token).
 *  Pushes a question onto the big screen (or pulls it back behind the curtain)
 *  when the room is in one-by-one reveal mode. */
export async function POST(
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
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const updated = await repo.setRevealed(
    code,
    parsed.data.questionId ?? null,
    parsed.data.revealed,
  );
  if (updated === null) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }
  return NextResponse.json({ revealed: parsed.data.revealed, updated });
}
