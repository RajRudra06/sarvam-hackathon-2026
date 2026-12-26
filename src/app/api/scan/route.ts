import { NextResponse } from "next/server";
import { startParseJob } from "@/lib/sarvam/docai";
import type { TraceEntry } from "@/lib/sarvam/client";
import { BOOK_LANGUAGE_CODES } from "@/lib/languages";
import { errorResponse, InputError } from "@/lib/api/responses";
import { checkRate, clientIp } from "@/lib/api/rate-limit";
import { readPagePhotos } from "@/lib/api/page-photos";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/scan  (multipart: "pages" = 1–4 photos, "language" = book language code)
 * Starts a Document AI Parse job and returns its id. The browser then polls GET /api/scan/{jobId}.
 * (The browser asks /api/picture about the page's picture at the same moment.)
 */
export async function POST(request: Request) {
  const trace: TraceEntry[] = [];
  try {
    checkRate("scan", clientIp(request));
    const { files, form } = await readPagePhotos(request);
    const language = String(form.get("language") ?? "en-IN");
    if (!BOOK_LANGUAGE_CODES.has(language)) throw new InputError(`Unsupported book language: ${language}`);

    const jobId = await startParseJob(
      files.map((file, index) => ({ name: file.name || `page-${index + 1}.jpg`, data: file })),
      language,
      { trace },
    );
    return NextResponse.json({ jobId, trace });
  } catch (error) {
    return errorResponse(error, trace);
  }
}
