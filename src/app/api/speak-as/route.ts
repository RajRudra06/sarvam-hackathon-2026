import { NextResponse } from "next/server";
import { CloneTextError, MAX_CLIP_BYTES, MAX_CLONE_CHARACTERS, speakInVoice } from "@/lib/sarvam/voice-clone";
import type { TraceEntry } from "@/lib/sarvam/client";
import { SPOKEN_LANGUAGE_CODES } from "@/lib/languages";
import { errorResponse, InputError } from "@/lib/api/responses";
import { checkRate, clientIp } from "@/lib/api/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * POST /api/speak-as  (multipart: "clip" = the grown-up's WAV, "text" ≤ 1,000 characters, "language")
 * → { audio: base64 MP3, trace }. One part of a page in the grown-up's own voice (Sarvam voice cloning).
 * The clip is used for this request only; nothing is saved here or at Sarvam.
 */
export async function POST(request: Request) {
  const trace: TraceEntry[] = [];
  try {
    checkRate("speak-as", clientIp(request));
    const form = await request.formData().catch(() => {
      throw new InputError("Send the voice clip and the text as a form upload.");
    });
    const clip = form.get("clip");
    const text = String(form.get("text") ?? "").trim();
    const language = String(form.get("language") ?? "");
    if (!(clip instanceof File) || clip.size === 0) throw new InputError("Add the grown-up's voice clip.");
    if (clip.type.split(";")[0] !== "audio/wav") throw new InputError("The voice clip must be a WAV recording.");
    if (clip.size > MAX_CLIP_BYTES) throw new InputError("The voice clip is too long. Please record 10 to 15 seconds.");
    if (!text) throw new InputError("There is nothing to read.");
    if (text.length > MAX_CLONE_CHARACTERS) throw new InputError(`At most ${MAX_CLONE_CHARACTERS} characters at a time.`);
    if (!SPOKEN_LANGUAGE_CODES.has(language)) throw new InputError(`Unsupported language: ${language}`);

    const { audio } = await speakInVoice(text, language, clip, { trace });
    return NextResponse.json({ audio, trace });
  } catch (error) {
    if (error instanceof CloneTextError) return errorResponse(new InputError(error.message), trace);
    return errorResponse(error, trace);
  }
}
