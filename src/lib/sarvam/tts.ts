/**
 * Bulbul text to speech: the host character's voice.
 *
 * One warm storytelling voice per language, picked from bulbul:v4-flash's voice list (25 Dec), which
 * the API returns when asked for an unknown voice. Odia voices are tagged "or" there; our code is od-IN.
 */
import { sarvamRequest, type SarvamRequestOptions, type TraceEntry } from "./client";

export const TTS_MODEL = "bulbul:v4-flash";
/** REST limit per request (verified: 600 Hindi characters worked; the documented cap is 2,500). */
export const MAX_TTS_CHARACTERS = 2500;

export const HOST_VOICES: Record<string, string> = {
  "hi-IN": "kunal_hi_kids",
  "en-IN": "nupur_en_kids",
  "mr-IN": "rupali_mr_stories",
  "ta-IN": "meenakshi_ta_narration",
  "te-IN": "chiranjeevi_te_stories",
  "kn-IN": "chaitra_kn_narration",
  "bn-IN": "roopa_bn_conversational",
  "gu-IN": "pooja_gu_conversational",
  "pa-IN": "harpreet_pa_narration",
  "od-IN": "soumya_or_stories",
  "ml-IN": "anagha_ml_companion",
};

interface TtsResponse {
  audios?: string[];
}

/** Speaks `text` in `language` with the host's voice. Returns base64 WAV audio. */
export async function speak(
  text: string,
  language: string,
  options: Pick<SarvamRequestOptions, "fetchImpl" | "sleepImpl"> & { trace?: TraceEntry[] } = {},
): Promise<string> {
  const speaker = HOST_VOICES[language];
  if (!speaker) throw new Error(`No voice for ${language}`);
  const clean = text.trim();
  if (!clean) throw new Error("Nothing to say.");
  const response = await sarvamRequest<TtsResponse>("/text-to-speech", {
    product: "Bulbul",
    json: { text: clean.slice(0, MAX_TTS_CHARACTERS), target_language_code: language, model: TTS_MODEL, speaker },
    timeoutMs: 30_000,
    retries: 1,
    ...options,
  });
  const audio = response.audios?.[0];
  if (!audio) throw new Error("Bulbul returned no audio.");
  return audio;
}
