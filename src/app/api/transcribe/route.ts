import { NextResponse } from "next/server";
import { MAX_AUDIO_BYTES, transcribe } from "@/lib/sarvam/stt";
import type { TraceEntry } from "@/lib/sarvam/client";
import { SPOKEN_LANGUAGE_CODES } from "@/lib/languages";
import { errorResponse, InputError } from "@/lib/api/responses";
import { checkRate, clientIp } from "@/lib/api/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

/** POST /api/transcribe  (multipart: "audio" = one piece of speech up to 30 s, "language") → { text, trace } */
export async function POST(request: Request) {
  const trace: TraceEntry[] = [];
  try {
    const form = await request.formData().catch(() => {
      throw new InputError("Send the recording as a form upload.");
    });
    const audio = form.get("audio");
    const language = String(form.get("language") ?? "");
    if (!(audio instanceof File) || audio.size === 0) throw new InputError("There is no recording to write down.");
    if (!SPOKEN_LANGUAGE_CODES.has(language)) throw new InputError(`Unsupported language: ${language}`);
    if (!/^(audio|video)\//.test(audio.type)) throw new InputError("That doesn't look like a recording.");
    if (audio.size > MAX_AUDIO_BYTES) throw new InputError("That recording is too long. Try telling it in a shorter way.");
    checkRate("transcribe", clientIp(request));
    const text = await transcribe(audio, language, { trace });
    return NextResponse.json({ text, trace });
  } catch (error) {
    return errorResponse(error, trace);
  }
}
