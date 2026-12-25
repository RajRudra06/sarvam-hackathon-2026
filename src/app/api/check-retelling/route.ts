import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRetelling } from "@/lib/teachback/check";
import type { TraceEntry } from "@/lib/sarvam/client";
import { errorResponse, InputError } from "@/lib/api/responses";
import { checkRate, clientIp } from "@/lib/api/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 30;

const Body = z.object({
  retelling: z.string().trim().min(2).max(4000),
  events: z
    .array(z.object({ id: z.string().min(1).max(20), text: z.string().min(3).max(300), childText: z.string().min(1).max(400) }))
    .min(1)
    .max(8),
});

/** POST /api/check-retelling  { retelling, events: [{id, text, childText}] } → { check, trace } */
export async function POST(request: Request) {
  const trace: TraceEntry[] = [];
  try {
    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new InputError("Send the retelling and the story's events.");
    if (new Set(parsed.data.events.map((e) => e.id)).size !== parsed.data.events.length) throw new InputError("Event ids must be unique.");
    checkRate("check", clientIp(request));
    const check = await checkRetelling(parsed.data.retelling, parsed.data.events, { trace });
    return NextResponse.json({ check, trace });
  } catch (error) {
    return errorResponse(error, trace);
  }
}
