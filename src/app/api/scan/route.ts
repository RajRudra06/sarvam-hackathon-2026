import { NextResponse } from "next/server";
import { MAX_PAGES_PER_SCAN, startParseJob } from "@/lib/sarvam/docai";
import type { TraceEntry } from "@/lib/sarvam/client";
import { BOOK_LANGUAGE_CODES } from "@/lib/languages";
import { errorResponse, InputError } from "@/lib/api/responses";
import { checkRate, clientIp } from "@/lib/api/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
/** Photos are shrunk in the browser first, so a real page is far below this. */
export const MAX_BYTES_PER_PAGE = 2_000_000;

/**
 * POST /api/scan  (multipart: "pages" = 1–4 photos, "language" = book language code)
 * Starts a Document AI Parse job and returns its id. The browser then polls GET /api/scan/{jobId}.
 */
export async function POST(request: Request) {
  const trace: TraceEntry[] = [];
  try {
    checkRate("scan", clientIp(request));
    const form = await request.formData().catch(() => {
      throw new InputError("Send the pages as a form upload.");
    });
    const files = form.getAll("pages").filter((value): value is File => value instanceof File);
    const language = String(form.get("language") ?? "en-IN");

    if (files.length === 0) throw new InputError("Add at least one page photo.");
    if (files.length > MAX_PAGES_PER_SCAN) throw new InputError(`You can scan up to ${MAX_PAGES_PER_SCAN} pages at a time.`);
    if (!BOOK_LANGUAGE_CODES.has(language)) throw new InputError(`Unsupported book language: ${language}`);
    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) throw new InputError(`"${file.name}" is not a photo (JPEG, PNG, WebP) or a PDF.`);
      if (file.size > MAX_BYTES_PER_PAGE) throw new InputError(`"${file.name}" is too large. Please use a smaller photo.`);
    }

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
