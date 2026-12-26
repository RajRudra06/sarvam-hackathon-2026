import { NextResponse } from "next/server";
import { describePicture } from "@/lib/sarvam/vision";
import type { TraceEntry } from "@/lib/sarvam/client";
import { errorResponse } from "@/lib/api/responses";
import { checkRate, clientIp } from "@/lib/api/rate-limit";
import { readPagePhotos } from "@/lib/api/page-photos";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/picture  (multipart: "pages" = 1–4 photos) → { picture: string | null, trace }
 * What the page's picture shows, in plain English (Gemma 4 on Token Factory); null for a page of only
 * text. The browser sends the same photos here and to /api/scan at the same moment, so the picture
 * never slows the scan down, and the check screen shows it when it arrives.
 */
export async function POST(request: Request) {
  const trace: TraceEntry[] = [];
  try {
    checkRate("picture", clientIp(request));
    const { files } = await readPagePhotos(request);
    const picture = await describePicture(files, { trace });
    return NextResponse.json({ picture, trace });
  } catch (error) {
    return errorResponse(error, trace);
  }
}
