#!/usr/bin/env node
/**
 * Records the crow's hello in each of the 11 languages with Bulbul, for the landing page
 * (public/hello/<code>.mp3). Recorded once, so a visitor tapping a language costs no credits.
 * The crow is "he" in the story, so each language's male voice from src/lib/sarvam/tts.ts is used.
 *
 *   node scripts/record-hellos.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KEY = /^SARVAM_API_KEY=(.+)$/m.exec(readFileSync(join(ROOT, ".env"), "utf8"))?.[1]?.trim();
if (!KEY) throw new Error("SARVAM_API_KEY is missing from .env");

const hellos = JSON.parse(readFileSync(join(ROOT, "src/lib/landing/hellos.json"), "utf8"));
const tts = readFileSync(join(ROOT, "src/lib/sarvam/tts.ts"), "utf8");
const MODELS = { v4: "bulbul:v4-flash", v3: "bulbul:v3" };
/** The male voice per language, read from the VOICES table, so the two never disagree. */
function maleVoice(code) {
  const m = new RegExp(`"${code}": \\{[^}]*male: (v[34])\\("([^"]+)"\\)`).exec(tts);
  if (!m) throw new Error(`No male voice for ${code} in tts.ts`);
  return { model: MODELS[m[1]], speaker: m[2] };
}

mkdirSync(join(ROOT, "public/hello"), { recursive: true });
const rows = [];
for (const h of hellos) {
  const voice = maleVoice(h.code);
  const started = Date.now();
  const response = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ text: h.text, target_language_code: h.code, model: voice.model, speaker: voice.speaker, output_audio_codec: "mp3" }),
  });
  if (!response.ok) throw new Error(`Bulbul ${response.status} for ${h.code}`);
  const audio = Buffer.from((await response.json()).audios[0], "base64");
  writeFileSync(join(ROOT, `public/hello/${h.code}.mp3`), audio);
  rows.push({ language: h.code, voice: `${voice.model} ${voice.speaker}`, kb: Math.round(audio.length / 1024), ms: Date.now() - started });
}
console.table(rows);
