import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRepo } from "@/lib/db";

const Body = z.object({ clientId: z.string().min(1) });

/** POST /api/rooms/[code]/questions/[id]/upvote: toggle a client's vote. */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ code: string; id: string }> },
) {
  const { code, id } = await params;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const repo = await getRepo();
  const result = await repo.toggleUpvote(code, id, parsed.data.clientId);
  if (!result) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(result);
}
