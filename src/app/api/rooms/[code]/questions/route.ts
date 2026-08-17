import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRepo } from "@/lib/db";

const Body = z.object({
  body: z.string().trim().min(1).max(500),
  nickname: z.string().trim().max(30).optional(),
  clientId: z.string().min(1),
});

/** POST /api/rooms/[code]/questions: participant asks a question. */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const repo = await getRepo();
  const room = await repo.getRoom(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  if (room.status !== "live" && room.status !== "scheduled") {
    return NextResponse.json({ error: "Room is not accepting questions" }, { status: 409 });
  }
  const nickname = parsed.data.nickname && parsed.data.nickname.length > 0
    ? parsed.data.nickname
    : null;
  const id = await repo.addQuestion(code, { body: parsed.data.body, nickname });
  return NextResponse.json({ id });
}
