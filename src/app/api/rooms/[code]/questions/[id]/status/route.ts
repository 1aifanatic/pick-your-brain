import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRepo } from "@/lib/db";

const Body = z.object({
  status: z.enum(["open", "starred", "answered"]),
});

/** PATCH /api/rooms/[code]/questions/[id]/status: host only (x-host-token). */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ code: string; id: string }> },
) {
  const { code, id } = await params;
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
  const ok = await repo.updateQuestionStatus(id, parsed.data.status);
  if (!ok) return NextResponse.json({ error: "Question not found" }, { status: 404 });
  return NextResponse.json({ status: parsed.data.status });
}
