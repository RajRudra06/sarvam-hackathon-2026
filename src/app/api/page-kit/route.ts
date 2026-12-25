import { NextResponse } from "next/server";
import { z } from "zod";
import { buildPageKit, PageKitRequestError } from "@/lib/pagekit/build";
import type { TraceEntry } from "@/lib/sarvam/client";
import { errorResponse, InputError } from "@/lib/api/responses";
import { checkRate, clientIp } from "@/lib/api/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 120;

const Body = z.object({
  pages: z.array(z.string()).min(1).max(4),
  childLanguage: z.string(),
  childAge: z.number().int(),
  bookLanguage: z.string(),
});

/** POST /api/page-kit  { pages, childLanguage, childAge, bookLanguage } → { kit, attempts, trace } */
export async function POST(request: Request) {
  const trace: TraceEntry[] = [];
  try {
    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new InputError("Send pages, childLanguage, childAge and bookLanguage.");
    checkRate("page-kit", clientIp(request));
    const { kit, attempts } = await buildPageKit(parsed.data, { trace });
    return NextResponse.json({ kit, attempts, trace });
  } catch (error) {
    if (error instanceof PageKitRequestError) return errorResponse(new InputError(error.message), trace);
    return errorResponse(error, trace);
  }
}
