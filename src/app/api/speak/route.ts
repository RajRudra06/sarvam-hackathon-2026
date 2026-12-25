import { NextResponse } from "next/server";
import { z } from "zod";
import { HOST_VOICES, MAX_TTS_CHARACTERS, speak } from "@/lib/sarvam/tts";
import type { TraceEntry } from "@/lib/sarvam/client";
import { errorResponse, InputError } from "@/lib/api/responses";
import { checkRate, clientIp } from "@/lib/api/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({ text: z.string(), language: z.string() });

/** POST /api/speak  { text, language } → { audio (base64 WAV), trace }: the host says one line. */
export async function POST(request: Request) {
  const trace: TraceEntry[] = [];
  try {
    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new InputError("Send text and language.");
    checkRate("speak", clientIp(request));
    const { text, language } = parsed.data;
    if (!HOST_VOICES[language]) throw new InputError(`There is no voice for ${language}.`);
    if (!text.trim()) throw new InputError("There is nothing to say.");
    if (text.length > MAX_TTS_CHARACTERS) throw new InputError(`That is too long to say in one go (at most ${MAX_TTS_CHARACTERS} characters).`);
    const audio = await speak(text, language, { trace });
    return NextResponse.json({ audio, trace });
  } catch (error) {
    return errorResponse(error, trace);
  }
}
