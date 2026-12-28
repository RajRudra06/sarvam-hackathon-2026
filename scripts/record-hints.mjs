#!/usr/bin/env node
/**
 * Records the story's wait hint ("Tap the yellow button to go on.", the "story.hint" string) in each of the
 * 11 languages with Bulbul, as public/hint/<code>.mp3. A family that waits on a story screen hears it in
 * the story's language (Checkpoint 3: a first-time parent didn't know what to tap next). Recorded once,
 * so hearing it costs no credits. Each language's female voice from src/lib/sarvam/tts.ts reads it.
 *
 *   node scripts/record-hints.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KEY = /^SARVAM_API_KEY=(.+)$/m.exec(readFileSync(join(ROOT, ".env"), "utf8"))?.[1]?.trim();
if (!KEY) throw new Error("SARVAM_API_KEY is missing from .env");

const CODES = ["en-IN", "hi-IN", "bn-IN", "ta-IN", "te-IN", "kn-IN", "ml-IN", "mr-IN", "gu-IN", "pa-IN", "od-IN"];
const text = (code) => JSON.parse(readFileSync(join(ROOT, code === "en-IN" ? "src/lib/i18n/en.json" : `src/lib/i18n/messages/${code}.json`), "utf8"))["story.hint"];
const tts = readFileSync(join(ROOT, "src/lib/sarvam/tts.ts"), "utf8");
const MODELS = { v4: "bulbul:v4-flash", v3: "bulbul:v3" };
/** The female voice per language, read from the VOICES table, so the two never disagree. */
function femaleVoice(code) {
  const m = new RegExp(`"${code}": \\{[^}]*female: (v[34])\\("([^"]+)"\\)`).exec(tts);
  if (!m) throw new Error(`No female voice for ${code} in tts.ts`);
  return { model: MODELS[m[1]], speaker: m[2] };
}

mkdirSync(join(ROOT, "public/hint"), { recursive: true });
const rows = [];
for (const code of CODES) {
  const line = text(code);
  if (!line) throw new Error(`No story.hint for ${code}`);
  const voice = femaleVoice(code);
  const started = Date.now();
  const response = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ text: line, target_language_code: code, model: voice.model, speaker: voice.speaker, output_audio_codec: "mp3" }),
  });
  if (!response.ok) throw new Error(`Bulbul ${response.status} for ${code}`);
  const audio = Buffer.from((await response.json()).audios[0], "base64");
  writeFileSync(join(ROOT, `public/hint/${code}.mp3`), audio);
  rows.push({ language: code, voice: `${voice.model} ${voice.speaker}`, kb: Math.round(audio.length / 1024), ms: Date.now() - started });
}
console.table(rows);
