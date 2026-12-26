/**
 * Bulbul text to speech: the host character's voice.
 *
 * Each language has a female and a male storytelling voice, so the voice matches the character (the crow
 * and the lion are male, the hen is female; female when the page doesn't say). Picked 26 Dec from the
 * voice list bulbul:v4-flash returns when asked for an unknown voice, and checked by measuring each
 * voice's pitch (YIN, median over a sample line): female 216–359 Hz, male 105–147 Hz. Names lie (two
 * "male" names measured female), so every choice here was measured, not guessed.
 * Two gaps in v4-flash are filled from bulbul:v3, whose speakers read every language: there is no female
 * Punjabi voice (ishita, 258 Hz) and no clearly male Odia voice (shubh, 115 Hz).
 * Odia voices are tagged "or" in Bulbul's list; our code is od-IN.
 */
import { sarvamRequest, type SarvamRequestOptions, type TraceEntry } from "./client";

export const TTS_MODEL = "bulbul:v4-flash";
export const TTS_MODEL_V3 = "bulbul:v3";
/** REST limit per request (verified: 600 Hindi characters worked; the documented cap is 2,500). */
export const MAX_TTS_CHARACTERS = 2500;

export type VoiceGender = "female" | "male";
export interface Voice { model: string; speaker: string }

const v4 = (speaker: string): Voice => ({ model: TTS_MODEL, speaker });
const v3 = (speaker: string): Voice => ({ model: TTS_MODEL_V3, speaker });

export const VOICES: Record<string, Record<VoiceGender, Voice>> = {
  "hi-IN": { female: v4("ritu_hi_kids"), male: v4("kunal_hi_kids") },
  "en-IN": { female: v4("nupur_en_kids"), male: v4("shubh_en_narration") },
  "mr-IN": { female: v4("rupali_mr_stories"), male: v4("mukul_mr_stories") },
  "ta-IN": { female: v4("meenakshi_ta_narration"), male: v4("senthil_ta_documentary") },
  "te-IN": { female: v4("lavanya_te_narration"), male: v4("chiranjeevi_te_stories") },
  "kn-IN": { female: v4("chaitra_kn_narration"), male: v4("darshan_kn_customer") },
  "bn-IN": { female: v4("roopa_bn_conversational"), male: v4("bimal_bn_suspense") },
  "gu-IN": { female: v4("pooja_gu_conversational"), male: v4("bhavik_gu_conversation") },
  "pa-IN": { female: v3("ishita"), male: v4("harpreet_pa_narration") },
  "od-IN": { female: v4("barsha_or_stories"), male: v3("shubh") },
  "ml-IN": { female: v4("anagha_ml_companion"), male: v4("midhun_ml_companion") },
};

/** The voice for a character: male only when the character is male; otherwise the female voice. */
export function voiceFor(language: string, gender?: string | null): Voice | undefined {
  const voices = VOICES[language];
  return voices && (gender === "male" ? voices.male : voices.female);
}

interface TtsResponse {
  audios?: string[];
}

/** Speaks `text` in `language` in the host's voice (female unless `gender` is "male"). Returns base64 WAV audio. */
export async function speak(
  text: string,
  language: string,
  options: Pick<SarvamRequestOptions, "fetchImpl" | "sleepImpl"> & { trace?: TraceEntry[]; gender?: VoiceGender } = {},
): Promise<string> {
  const { gender, ...request } = options;
  const voice = voiceFor(language, gender);
  if (!voice) throw new Error(`No voice for ${language}`);
  const clean = text.trim();
  if (!clean) throw new Error("Nothing to say.");
  const response = await sarvamRequest<TtsResponse>("/text-to-speech", {
    product: "Bulbul",
    json: { text: clean.slice(0, MAX_TTS_CHARACTERS), target_language_code: language, model: voice.model, speaker: voice.speaker },
    timeoutMs: 30_000,
    retries: 1,
    ...request,
  });
  const audio = response.audios?.[0];
  if (!audio) throw new Error("Bulbul returned no audio.");
  return audio;
}
