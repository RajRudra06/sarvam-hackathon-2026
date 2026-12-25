import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_TRANSLATE_CHARACTERS, translate } from "@/lib/sarvam/translate";
import type { TraceEntry } from "@/lib/sarvam/client";
import { BOOK_LANGUAGE_CODES, SPOKEN_LANGUAGE_CODES } from "@/lib/languages";
import { errorResponse, InputError } from "@/lib/api/responses";
import { checkRate, clientIp } from "@/lib/api/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({ text: z.string(), source: z.string(), target: z.string() });

/** POST /api/translate  { text, source, target } → { text, trace }: the book page, word for word. */
export async function POST(request: Request) {
  const trace: TraceEntry[] = [];
  try {
    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new InputError("Send text, source and target.");
    const { text, source, target } = parsed.data;
    if (!BOOK_LANGUAGE_CODES.has(source)) throw new InputError(`Books in ${source} can't be translated.`);
    if (!SPOKEN_LANGUAGE_CODES.has(target)) throw new InputError(`There is no translation into ${target}.`);
    if (!text.trim()) throw new InputError("There is nothing to translate.");
    if (text.length > MAX_TRANSLATE_CHARACTERS) throw new InputError(`That page is too long to translate (at most ${MAX_TRANSLATE_CHARACTERS} characters).`);
    checkRate("translate", clientIp(request));
    const translated = await translate(text, source, target, { trace });
    return NextResponse.json({ text: translated, trace });
  } catch (error) {
    return errorResponse(error, trace);
  }
}
