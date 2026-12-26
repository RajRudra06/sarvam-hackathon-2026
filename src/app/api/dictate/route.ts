import { NextResponse } from "next/server";
import { MAX_DICTATE_BYTES, MAX_NAMES, dictate } from "@/lib/sarvam/dictate";
import type { TraceEntry } from "@/lib/sarvam/client";
import { SPOKEN_LANGUAGE_CODES } from "@/lib/languages";
import { errorResponse, InputError } from "@/lib/api/responses";
import { checkRate, clientIp } from "@/lib/api/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

/** The story's names, sent as a JSON array of strings. Anything else is refused before Dictate is called. */
function parseNames(raw: FormDataEntryValue | null): string[] {
  if (raw === null || raw === "") return [];
  let names: unknown;
  try {
    names = JSON.parse(String(raw));
  } catch {
    throw new InputError("The story's names should be a list.");
  }
  if (!Array.isArray(names) || names.length > MAX_NAMES || !names.every((n) => typeof n === "string" && n.length <= 64)) {
    throw new InputError(`Send at most ${MAX_NAMES} names, each up to 64 characters.`);
  }
  return names;
}

/**
 * POST /api/dictate  (multipart: "audio" = one piece of the retelling up to 30 s, "language",
 * "names" = JSON list of the story's names) → { transcript, text, degraded, trace }
 */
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
    if (audio.size > MAX_DICTATE_BYTES) throw new InputError("That recording is too long. Try telling it in a shorter way.");
    const names = parseNames(form.get("names"));
    checkRate("transcribe", clientIp(request));
    const heard = await dictate(audio, language, { names, trace });
    return NextResponse.json({ transcript: heard.transcript, text: heard.text, degraded: heard.degraded, trace });
  } catch (error) {
    return errorResponse(error, trace);
  }
}
