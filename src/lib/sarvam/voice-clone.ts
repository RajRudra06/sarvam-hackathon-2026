/**
 * Voice cloning ("Aai reads it"): the book page, read aloud in a grown-up's own voice.
 *
 * A grown-up records 10–15 s of themselves once, in the grown-ups' area. The clip stays on the phone and
 * travels with each request as `ref_audio` (chosen 27 Dec over a saved voice: the pay-as-you-go plan keeps
 * only 50 saved voices for the whole organisation, so a public site would run out of them, and an inline
 * clip means no copy of a family's voice is kept at Sarvam between readings).
 *
 * POST /voices/clone takes at most 1,000 characters of text, so the browser sends a long page in parts
 * (see splitForVoice) and plays them one after another. MP3 keeps each part small enough for Vercel.
 */
import { sarvamRequest, type SarvamRequestOptions, type TraceEntry } from "./client";

export const CLONE_ENDPOINT = "/voices/clone";
export const MAX_CLONE_CHARACTERS = 1000;
/** 15 s of 16-bit mono WAV at 22,050 Hz is about 660 KB; the browser makes the clip (src/lib/client/wav.ts). */
export const MAX_CLIP_BYTES = 1_500_000;

interface CloneResponse {
  audio_b64?: unknown;
  audio?: unknown;
  audio_duration?: unknown;
}

export class CloneTextError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CloneTextError";
  }
}

/** Says `text` in the voice of `clip` (a WAV of one grown-up speaking). Returns base64 MP3. */
export async function speakInVoice(
  text: string,
  language: string,
  clip: Blob,
  options: Pick<SarvamRequestOptions, "fetchImpl" | "sleepImpl"> & { trace?: TraceEntry[] } = {},
): Promise<{ audio: string; seconds: number | null }> {
  const words = text.trim();
  if (!words) throw new CloneTextError("There is nothing to read.");
  if (words.length > MAX_CLONE_CHARACTERS) throw new CloneTextError(`At most ${MAX_CLONE_CHARACTERS} characters at a time.`);
  const form = new FormData();
  form.append("ref_audio", new Blob([clip], { type: "audio/wav" }), "grown-up.wav");
  form.append("text", words);
  form.append("language_code", language);
  form.append("output_audio_codec", "mp3");
  // Home recordings have a fan, a TV or a pressure cooker in them.
  form.append("remove_background_noise", "true");

  const response = await sarvamRequest<CloneResponse>(CLONE_ENDPOINT, {
    product: "Voice cloning",
    form,
    timeoutMs: 60_000,
    retries: 1,
    ...options,
  });
  const audio = typeof response.audio_b64 === "string" ? response.audio_b64 : typeof response.audio === "string" ? response.audio : "";
  if (!audio) throw new Error("Voice cloning returned no audio.");
  return { audio, seconds: typeof response.audio_duration === "number" ? response.audio_duration : null };
}
