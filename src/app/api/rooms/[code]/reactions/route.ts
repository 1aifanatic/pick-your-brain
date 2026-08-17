import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRepo } from "@/lib/db";
import { REACTION_EMOJIS } from "@/lib/types";

const Body = z.object({
  emoji: z.enum(REACTION_EMOJIS as unknown as [string, ...string[]]),
  clientId: z.string().min(1),
});

/** POST /api/rooms/[code]/reactions: fire an emoji reaction. */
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
  const id = await repo.addReaction(code, parsed.data.emoji, parsed.data.clientId);
  if (!id) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  return NextResponse.json({ id });
}
