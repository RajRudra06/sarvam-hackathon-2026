/**
 * Dictate: writes down the child's retelling. Saaras hears it, then a clean-up pass finishes the text.
 *
 * Why Dictate for the retelling (chosen 27 Dec):
 * - One call returns both the raw `transcript` (what speech recognition heard; Dictate never changes it)
 *   and the finished `text`. Prism checks the raw words, so the clean-up can never give a child credit for
 *   something they didn't say; the grown-up reads the clean text.
 * - The story's names go in `vocabulary`, so the crow is "कावळा" the way the story spells it.
 * - The clip route takes up to 30 s; the browser already records in 25 s pieces and sends them together,
 *   so the result is back a few seconds after the child stops (a job would only start then, and queue).
 *
 * "Repeat after me" stays on Saaras: there the exact words are the point, and a clean-up would hide a slip.
 */
import { audioFileName } from "./stt";
import { sarvamRequest, type SarvamRequestOptions, type TraceEntry } from "./client";

export const DICTATE_ENDPOINT = "/v2/dictate";
/** A dated snapshot never changes (the alias "dictate-v1" moves after notice). */
export const DICTATE_MODEL = "dictate-v1-2026-11-04";
/** The clip route refuses more than 10 MB; 25 s of compressed speech is far below. */
export const MAX_DICTATE_BYTES = 2_000_000;
/** Names sent per recording: Dictate works best with just the names that will be said. */
export const MAX_NAMES = 20;

/** Background for the clean-up pass: keep the child's own words, add nothing. */
export const RETELLING_RULES =
  "A child is telling back a story they just heard. Keep the child's own words and order. " +
  "Only remove fillers, repeats and false starts. Never add a word, name or detail the child did not say.";

export interface DictateResult {
  /** What speech recognition heard, unchanged. Prism checks this. */
  transcript: string;
  /** The finished text a grown-up reads. Equals `transcript` when the clean-up did not run. */
  text: string;
  /** Why the clean-up did not run, or null. */
  degraded: string | null;
  /** Names Dictate respelled from our vocabulary. */
  corrections: { heard: string; wrote: string }[];
  seconds: number;
}

interface DictateResponse {
  transcript?: unknown;
  text?: unknown;
  degraded?: unknown;
  corrections?: { heard?: unknown; wrote?: unknown }[];
  usage?: { audio_duration_s?: unknown };
}

/** Dictate spells Odia "or-IN"; the rest of the app (and Saaras REST) uses "od-IN". */
export function dictateLanguage(code: string): string {
  return code === "od-IN" ? "or-IN" : code;
}

/** The story's names as Dictate vocabulary: trimmed, 1–64 characters, no repeats, at most MAX_NAMES. */
export function vocabularyFor(names: readonly string[]): { word: string }[] {
  const seen = new Set<string>();
  const words: { word: string }[] = [];
  for (const raw of names) {
    const word = raw.replace(/\s+/g, " ").trim();
    if (!word || word.length > 64 || seen.has(word.toLowerCase())) continue;
    seen.add(word.toLowerCase());
    words.push({ word });
    if (words.length === MAX_NAMES) break;
  }
  return words;
}

/** Writes down one piece (at most 30 s) of the child's retelling in `language`. */
export async function dictate(
  audio: Blob,
  language: string,
  options: Pick<SarvamRequestOptions, "fetchImpl" | "sleepImpl"> & { names?: readonly string[]; trace?: TraceEntry[] } = {},
): Promise<DictateResult> {
  const { names = [], ...request } = options;
  // Browsers label recordings "audio/webm;codecs=opus"; send the bare type, as for Saaras.
  const type = audio.type.split(";")[0].trim() || "audio/webm";
  const form = new FormData();
  form.append("file", new Blob([audio], { type }), audioFileName(type));
  form.append("model", DICTATE_MODEL);
  form.append("language_code", dictateLanguage(language));
  form.append("mode", "transcribe");
  form.append("style", JSON.stringify({ preset: "clean", rules: RETELLING_RULES }));
  const vocabulary = vocabularyFor(names);
  // An empty vocabulary part is a 400, so leave it out when there are no names.
  if (vocabulary.length) form.append("vocabulary", JSON.stringify(vocabulary));

  const response = await sarvamRequest<DictateResponse>(DICTATE_ENDPOINT, {
    product: "Dictate",
    form,
    timeoutMs: 45_000,
    retries: 1,
    ...request,
  });
  if (typeof response.transcript !== "string") throw new Error("Dictate returned no transcript.");
  const transcript = response.transcript.trim();
  const text = typeof response.text === "string" && response.text.trim() ? response.text.trim() : transcript;
  return {
    transcript,
    text,
    degraded: typeof response.degraded === "string" ? response.degraded : null,
    corrections: (response.corrections ?? [])
      .filter((c): c is { heard: string; wrote: string } => typeof c.heard === "string" && typeof c.wrote === "string")
      .map(({ heard, wrote }) => ({ heard, wrote })),
    seconds: typeof response.usage?.audio_duration_s === "number" ? response.usage.audio_duration_s : 0,
  };
}
