/**
 * Makes the sample grown-up voice for "Aai reads it": a made-up grown-up, spoken once by Bulbul
 * (kavya_hi_conversational, a voice no hero uses), saved as public/voices/sample-grown-up.wav.
 *
 * Visitors can try reading in a grown-up's voice without recording their own: the app labels it
 * "Sample voice (made with Bulbul)". It is no real person's voice. Costs about ₹0.3, once.
 *
 *   node scripts/make-sample-voice.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KEY = /^SARVAM_API_KEY=(.+)$/m.exec(readFileSync(join(ROOT, ".env"), "utf8"))?.[1]?.trim();
if (!KEY) throw new Error("SARVAM_API_KEY is missing from .env");

export const SAMPLE_LINE =
  "नमस्ते बेटा! आज रात हम साथ में एक नई कहानी पढ़ेंगे। तुम आराम से बैठो, ध्यान से सुनो, और फिर मुझे बताना कि कहानी में क्या-क्या हुआ। चलो, शुरू करते हैं!";

const response = await fetch("https://api.sarvam.ai/text-to-speech", {
  method: "POST",
  headers: { "api-subscription-key": KEY, "Content-Type": "application/json" },
  body: JSON.stringify({ model: "bulbul:v4-flash", speaker: "kavya_hi_conversational", target_language_code: "hi-IN", text: SAMPLE_LINE, speech_sample_rate: 22050 }),
  signal: AbortSignal.timeout(60_000),
});
if (!response.ok) throw new Error(`Bulbul ${response.status}: ${(await response.text()).slice(0, 200)}`);
const wav = Buffer.from((await response.json()).audios[0], "base64");
const out = join(ROOT, "public/voices/sample-grown-up.wav");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, wav);
const rate = wav.readUInt32LE(24);
const bytesPerSecond = wav.readUInt32LE(28);
console.log(`Saved ${out}: ${(wav.length / 1024).toFixed(0)} KB, ${rate} Hz, ${((wav.length - 44) / bytesPerSecond).toFixed(1)} s, ${SAMPLE_LINE.length} characters`);
