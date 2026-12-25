/**
 * Saaras speech to text: writes down what the child says when they teach the story back.
 * REST takes up to 30 s of audio per request (WAV, MP3, WebM, MP4/M4A, OGG and more), so the
 * browser records in 25 s pieces and each piece is one request.
 */
import { sarvamRequest, type SarvamRequestOptions, type TraceEntry } from "./client";

export const STT_MODEL = "saaras:v4";
/** Per piece; 25 s of compressed speech is far below this. */
export const MAX_AUDIO_BYTES = 2_000_000;

interface SttResponse {
  transcript?: string;
  language_code?: string;
}

const EXTENSIONS: Record<string, string> = { webm: "webm", mp4: "m4a", mpeg: "mp3", ogg: "ogg", wav: "wav", "x-wav": "wav", aac: "aac" };

/** A file name with the right extension, so Saaras can tell the format. */
export function audioFileName(type: string): string {
  const subtype = type.split(";")[0].split("/")[1] ?? "webm";
  return `retelling.${EXTENSIONS[subtype] ?? "webm"}`;
}

/** Writes down one piece of speech in `language` ("transcribe" mode keeps the language's own script). */
export async function transcribe(
  audio: Blob,
  language: string,
  options: Pick<SarvamRequestOptions, "fetchImpl" | "sleepImpl"> & { trace?: TraceEntry[] } = {},
): Promise<string> {
  // Browsers label recordings like "audio/webm;codecs=opus"; Saaras refuses any type with parameters (400),
  // so send the bare type ("audio/webm"), which it accepts.
  const type = audio.type.split(";")[0].trim() || "audio/webm";
  const form = new FormData();
  form.append("file", new Blob([audio], { type }), audioFileName(type));
  form.append("model", STT_MODEL);
  form.append("mode", "transcribe");
  form.append("language_code", language);
  const response = await sarvamRequest<SttResponse>("/speech-to-text", {
    product: "Saaras",
    form,
    timeoutMs: 30_000,
    retries: 1,
    ...options,
  });
  if (typeof response.transcript !== "string") throw new Error("Saaras returned no transcript.");
  return response.transcript.trim();
}
