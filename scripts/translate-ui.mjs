#!/usr/bin/env node
/**
 * Translates the app's own words (src/lib/i18n/en.json) into the other 10 app languages with Sarvam
 * Translate, and checks each one by translating it back to English.
 *
 *   node scripts/translate-ui.mjs                 # every language, only strings that are new or changed
 *   node scripts/translate-ui.mjs --only hi-IN    # one language
 *   node scripts/translate-ui.mjs --force         # translate everything again
 *   node scripts/translate-ui.mjs --engine 105b   # new strings by Sarvam 105B (one call per language)
 *
 * Why it works the way it does (tried live, 26 Dec):
 * - sarvam-translate:v1, not Mayura: it keeps one line per string, so ~40 strings go in one request,
 *   and talks to a child as "tu" (करो, not करें). Mayura's colloquial modes ran the lines together.
 * - Placeholders: "{name}" came back as "{नाम}", and "<b>NAME</b>" as "<b>नाम</b>"; "<x1/>" survived but
 *   broke the grammar ("Page <x1/> of <x2/>" → "पृष्ठ <x2/> का <x1/>"). Real values give the best grammar
 *   ("You taught 7 of 9 parts!" → "आपने 9 में से 7 भाग सिखाए!"). So a number travels as a sample number
 *   (7, 9, 5, 3; 1 in a ".one" string) and a name or title as "##1##", which every language kept in place;
 *   both are put back afterwards. A line that loses one is retried alone, then left in English.
 * - Back-check: each translation goes back to English; one that shares few words with the source is
 *   listed in test-results/i18n-backcheck.json for a person to look at. Fixes go in src/lib/i18n/fixes.json,
 *   which this script applies last, so running it again never undoes a fix.
 *
 * - Repair (--repair): for the languages nobody here reads, each string the back-check flags goes to
 *   Sarvam 105B with its key (where it appears), the current translation and the back-translation.
 *   Short labels drift most because they arrive alone ("Listen" came back as "Ask" in Tamil); 105B
 *   keeps the current one when the back-translation is only a synonym, and fixes it when the meaning
 *   is wrong. A repair that loses a placeholder or leaves the script is dropped.
 *
 * Writes src/lib/i18n/messages/<code>.json (the strings) and messages/sources/<code>.json (the English
 * each string was made from, so a changed English string is translated again). Never prints the key.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const I18N = join(ROOT, "src/lib/i18n");
const TARGETS = ["hi-IN", "bn-IN", "ta-IN", "te-IN", "kn-IN", "ml-IN", "mr-IN", "gu-IN", "pa-IN", "od-IN"];
const MAX_CHARS = 1500;

const args = process.argv.slice(2);
const repair = args.includes("--repair");
const only = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : TARGETS;
const force = args.includes("--force");
// --keys a,b: send these strings to Sarvam 105B even if the back-check passed (for languages without
// hand fixes). Back-translation can't see a missing case ending: "teach {name}" reads fine in English.
const forceKeys = args.includes("--keys") ? args[args.indexOf("--keys") + 1].split(",") : [];
// --engine 105b (27 Dec): new strings are written by Sarvam 105B, one call per language, with no
// back-check. Credits were short: Sarvam Translate costs ₹2 per 1,000 characters each way, so a handful of
// new strings in 10 languages, checked both ways, cost about ₹20; 105B costs well under ₹1 for all of
// them. It already wrote the repairs below. A string that loses a placeholder, leaves the language's
// script or says "heroine" is left out (the test then fails), never shipped.
const with105B = args.includes("--engine") && args[args.indexOf("--engine") + 1] === "105b";

const env = readFileSync(join(ROOT, ".env"), "utf8");
const KEY = /^SARVAM_API_KEY=(.+)$/m.exec(env)?.[1]?.trim();
if (!KEY) throw new Error("SARVAM_API_KEY is missing from .env");

const en = JSON.parse(readFileSync(join(I18N, "en.json"), "utf8"));
const fixes = existsSync(join(I18N, "fixes.json")) ? JSON.parse(readFileSync(join(I18N, "fixes.json"), "utf8")) : {};
const readJson = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {});

let calls = 0;

const SCRIPT = { hi: /[\u0900-\u097F]/g, mr: /[\u0900-\u097F]/g, bn: /[\u0980-\u09FF]/g, pa: /[\u0A00-\u0A7F]/g, gu: /[\u0A80-\u0AFF]/g, od: /[\u0B00-\u0B7F]/g, ta: /[\u0B80-\u0BFF]/g, te: /[\u0C00-\u0C7F]/g, kn: /[\u0C80-\u0CFF]/g, ml: /[\u0D00-\u0D7F]/g };
const LANGUAGE_NAMES = { "hi-IN": "Hindi", "bn-IN": "Bengali", "ta-IN": "Tamil", "te-IN": "Telugu", "kn-IN": "Kannada", "ml-IN": "Malayalam", "mr-IN": "Marathi", "gu-IN": "Gujarati", "pa-IN": "Punjabi", "od-IN": "Odia" };
/** Mostly in the language's own script (placeholders and brand words aside). */
function inScript(text, target) {
  const letters = text.replace(/\{\w+\}/g, "").match(/\p{L}/gu) ?? [];
  const own = text.match(SCRIPT[target.slice(0, 2)]) ?? [];
  return letters.length === 0 || own.length / letters.length >= 0.6;
}

const GLOSSARY = JSON.parse(readFileSync(join(ROOT, "src/lib/i18n/glossary.json"), "utf8"));
/** True if a string calls the hero a heroine (see src/lib/i18n/glossary.json). */
const saysHeroine = (value, target) => (GLOSSARY.heroine[target] ?? []).some((w) => value.includes(w));

/** The house rules for the app's words in `language`, shared by the 105B writer and the 105B repairer. */
function houseRules(target) {
  const language = LANGUAGE_NAMES[target];
  const hero = GLOSSARY.hero[target];
  return `- Short labels are buttons: "Listen" means listen to the voice; "Back" means go back; "Keep" means don't delete.
- Talk to the child informally (keys starting story, hear, events, words, repeat, play, quiz, teach, done, home, snap, working, meet). Talk to the parent politely (parent, picker, book, check, sheet, onboard, error).
- Use everyday spoken ${language} a family uses at home, not textbook words. Common English words families use (page, quiz, hero, photo, app) may stay in ${language} script.
- "hero" means the story's main character: any gender, and often an animal (a crow, a fox). Write it as ${hero}, the everyday borrowed word, never a word for "heroine" (${(GLOSSARY.heroine[target] ?? []).join(", ")}), and keep the verbs and pronouns about the hero gender-neutral (as for an animal, or a respectful plural).
- Keep every {placeholder} exactly as it is, in braces, in English. A {name} or {host} is a person or animal's name: put it where your language's word order wants it and add the case ending it needs right after the brace (for "Teach {name}", write the equivalent of "teach to {name}", e.g. Hindi "{name} को सिखाओ"). {told} and {total} are numbers.
- Product names (Sarvam, Dictate, Bulbul, Saaras, Prism, Gemma, Token Factory, Voice Agents) stay as they are, in Latin letters.`;
}

/** One Sarvam 105B call: a system prompt and a JSON list in, a JSON object { key: text } out. */
async function ask105B(system, rows) {
  const user = JSON.stringify(rows, null, 1);
  calls++;
  const response = await fetch("https://api.sarvam.ai/v2/chat/completions", {
    method: "POST",
    headers: { "api-subscription-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "sarvam-105b", reasoning_effort: "none", max_tokens: 8192, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw new Error(`Sarvam 105B ${response.status}`);
  const content = (await response.json()).choices?.[0]?.message?.content ?? "";
  const json = /\{[\s\S]*\}/.exec(content)?.[0];
  if (!json) return {};
  try {
    return JSON.parse(json);
  } catch {
    return {};
  }
}

/** Sarvam 105B fixes flagged strings, knowing where each one appears. Returns { key: fixed }. */
async function repairWith105B(target, rows) {
  const language = LANGUAGE_NAMES[target];
  const system = `You fix the ${language} translation of the buttons and labels of Kahani Saathi, a bedtime reading app for Indian children aged 4 to 12. Each item has its key (the part before the dot says the screen: common, onboard, home, snap, check, picker, book, parent, sheet, story, hear, events, words, repeat, play, quiz, teach, done, error, about, buddy), the English, the current ${language}, and that ${language} translated back to English.
Rules:
- If the current ${language} already means the English (the back-translation is only a synonym), return it unchanged.
- If the meaning is wrong, write a better one.
${houseRules(target)}
Reply with only a JSON object: { "<key>": "<${language}>" } for every item.`;
  return ask105B(system, rows.map((r) => ({ key: r.key, english: r.en, current: r.translated, back: r.back })));
}

/** Sarvam 105B writes new strings (--engine 105b). Returns { key: text }. */
async function writeWith105B(target, keys) {
  const language = LANGUAGE_NAMES[target];
  const system = `You translate the buttons and labels of Kahani Saathi, a bedtime reading app for Indian children aged 4 to 12, from English into ${language}. Each item has its key (the part before the dot says the screen: common, onboard, home, snap, check, picker, book, parent, sheet, story, hear, events, words, repeat, play, quiz, teach, done, error, about, buddy) and the English.
Rules:
${houseRules(target)}
Reply with only a JSON object: { "<key>": "<${language}>" } for every item.`;
  return ask105B(system, keys.map((key) => ({ key, english: en[key] })));
}
async function translate(text, source, target) {
  for (let attempt = 1; ; attempt++) {
    calls++;
    const response = await fetch("https://api.sarvam.ai/translate", {
      method: "POST",
      headers: { "api-subscription-key": KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ input: text, source_language_code: source, target_language_code: target, model: "sarvam-translate:v1" }),
    });
    if (response.ok) return (await response.json()).translated_text ?? "";
    if (attempt >= 3 || ![429, 500, 502, 503].includes(response.status)) throw new Error(`Sarvam Translate ${response.status} (${source} → ${target})`);
    await new Promise((r) => setTimeout(r, 1500 * attempt));
  }
}

const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const NUMBERS = new Set(["n", "total", "told", "score", "count", "seconds"]);
const SAMPLES = [7, 9, 5, 3, 8];
/** How each placeholder of `key` travels: a sample number, or a "##k##" marker. */
function stand(key) {
  let number = 0;
  let marker = 0;
  const map = {};
  for (const name of [...new Set([...en[key].matchAll(/\{(\w+)\}/g)].map((m) => m[1]))]) {
    map[name] = NUMBERS.has(name) ? String(key.endsWith(".one") && name === "n" ? 1 : SAMPLES[number++]) : `##${++marker}##`;
  }
  return map;
}
const protect = (text, map) => text.replace(/\{(\w+)\}/g, (whole, name) => map[name] ?? whole);
const INDIC_DIGITS = /[\u0966-\u096F\u09E6-\u09EF\u0A66-\u0A6F\u0AE6-\u0AEF\u0B66-\u0B6F\u0BE6-\u0BEF\u0C66-\u0C6F\u0CE6-\u0CEF\u0D66-\u0D6F]/g;
/** Puts the placeholders back; null if one is missing or appears twice. */
function restore(text, map) {
  let out = text.replace(INDIC_DIGITS, (d) => String(d.charCodeAt(0) % 16));
  for (const [name, token] of Object.entries(map)) {
    const pattern = token.startsWith("##") ? new RegExp(`#\\s*#\\s*${token.slice(2, -2)}\\s*#\\s*#`, "g") : new RegExp(`(?<![0-9])${token}(?![0-9])`, "g");
    if ((out.match(pattern) ?? []).length !== 1) return null;
    out = out.replace(pattern, `{${name}}`);
  }
  return out.includes("##") ? null : out.trim();
}

/** Translates many one-line strings, ~MAX_CHARS per request; a batch that comes back with the wrong number of lines is done one by one. */
async function translateLines(lines, source, target) {
  const out = [];
  let batch = [];
  const flush = async () => {
    if (!batch.length) return;
    const result = (await translate(batch.join("\n"), source, target)).split("\n").map((l) => l.trim()).filter(Boolean);
    if (result.length === batch.length) out.push(...result);
    else for (const line of batch) out.push((await translate(line, source, target)).trim());
    batch = [];
  };
  for (const line of lines) {
    if (batch.join("\n").length + line.length + 1 > MAX_CHARS) await flush();
    batch.push(line);
  }
  await flush();
  return out;
}

const STOP = new Set("a an the and or to of in on at for is it be this that you your i me my we our".split(" "));
const words = (s) => new Set(s.toLowerCase().replace(/\{\w+\}/g, " ").split(/[^a-z0-9']+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, "")));
function overlap(source, back) {
  const want = words(source);
  if (want.size === 0) return 1;
  const have = words(back);
  return [...want].filter((w) => have.has(w)).length / want.size;
}

async function run(target) {
  const file = join(I18N, "messages", `${target}.json`);
  const sourceFile = join(I18N, "messages", "sources", `${target}.json`);
  const strings = force ? {} : readJson(file);
  const sources = force ? {} : readJson(sourceFile);
  const todo = Object.keys(en).filter((k) => strings[k] === undefined || sources[k] !== en[k]);
  const failed = [];
  if (todo.length && with105B) {
    const written = await writeWith105B(target, todo);
    for (const key of todo) {
      const value = typeof written[key] === "string" ? written[key].trim() : "";
      if (!value || JSON.stringify(placeholders(value)) !== JSON.stringify(placeholders(en[key])) || !inScript(value, target) || saysHeroine(value, target)) {
        failed.push(key);
        delete strings[key];
        continue;
      }
      strings[key] = value;
      sources[key] = en[key];
    }
  } else if (todo.length) {
    const result = await translateLines(todo.map((k) => protect(en[k], stand(k))), "en-IN", target);
    for (const [i, key] of todo.entries()) {
      const names = placeholders(en[key]);
      let value = restore(result[i] ?? "", stand(key));
      if (value === null || JSON.stringify(placeholders(value)) !== JSON.stringify(names)) value = restore(await translate(protect(en[key], stand(key)), "en-IN", target), stand(key));
      if (!value || JSON.stringify(placeholders(value)) !== JSON.stringify(names)) {
        failed.push(key);
        delete strings[key];
        continue;
      }
      strings[key] = value;
      sources[key] = en[key];
    }
  }
  // Hand fixes win, always.
  for (const [key, value] of Object.entries(fixes[target] ?? {})) {
    if (key in en) {
      strings[key] = value;
      sources[key] = en[key];
    }
  }
  // Back-check the strings translated now.
  const checked = with105B ? [] : (repair ? Object.keys(en) : todo).filter((k) => strings[k] !== undefined && !(fixes[target] ?? {})[k]);
  const back = checked.length ? await translateLines(checked.map((k) => protect(strings[k], stand(k))), target, "en-IN") : [];
  const drifted = checked
    .map((k, i) => ({ key: k, en: en[k], translated: strings[k], back: back[i] ?? "", score: Number(overlap(protect(en[k], stand(k)), back[i] ?? "").toFixed(2)) }))
    .filter((r) => r.score < 0.5);

  // Repair what drifted (with --repair, for languages without hand fixes), and always any string that
  // calls the hero a heroine.
  const repaired = [];
  const heroine = Object.keys(strings).filter((key) => saysHeroine(strings[key], target)).map((key) => ({ key, en: en[key], translated: strings[key], back: "" }));
  const forced = fixes[target] ? [] : forceKeys.filter((key) => strings[key]).map((key) => ({ key, en: en[key], translated: strings[key], back: drifted.find((d) => d.key === key)?.back ?? "" }));
  const toRepair = [...(repair && !fixes[target] ? drifted : []), ...heroine, ...forced].filter((row, i, all) => all.findIndex((r) => r.key === row.key) === i);
  if (toRepair.length) {
    const fixed = await repairWith105B(target, toRepair);
    for (const d of toRepair) {
      const value = typeof fixed[d.key] === "string" ? fixed[d.key].trim() : "";
      if (!value || value === strings[d.key]) continue;
      if (JSON.stringify(placeholders(value)) !== JSON.stringify(placeholders(en[d.key])) || !inScript(value, target) || saysHeroine(value, target)) continue;
      repaired.push({ key: d.key, en: en[d.key], before: strings[d.key], after: value });
      strings[d.key] = value;
    }
  }

  const ordered = (obj) => Object.fromEntries(Object.keys(en).filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
  mkdirSync(dirname(sourceFile), { recursive: true });
  writeFileSync(file, JSON.stringify(ordered(strings), null, 2) + "\n");
  writeFileSync(sourceFile, JSON.stringify(ordered(sources), null, 2) + "\n");
  const stillHeroine = Object.keys(strings).filter((key) => saysHeroine(strings[key], target));
  return { target, translated: todo.length - failed.length, failed, drifted, repaired, stillHeroine };
}

const report = [];
for (let i = 0; i < only.length; i += 2) {
  report.push(...(await Promise.all(only.slice(i, i + 2).map(run))));
}
mkdirSync(join(ROOT, "test-results"), { recursive: true });
writeFileSync(join(ROOT, "test-results/i18n-backcheck.json"), JSON.stringify(report, null, 2));
console.table(report.map((r) => ({ language: r.target, translated: r.translated, failed: r.failed.length, "drifted (back-check < 50%)": r.drifted.length, "repaired by 105B": r.repaired.length, "still 'heroine'": r.stillHeroine.length })));
console.log(`${calls} Sarvam ${with105B ? "105B" : "Translate"} calls. Drifts listed in test-results/i18n-backcheck.json`);
