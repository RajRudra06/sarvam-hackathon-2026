/**
 * Checks that each page kit field is in the language it should be, by script.
 *
 * Why: with reasoning off, 105B drifts toward the page's own language. On a Hindi page for a Tamil
 * child it wrote the "English" events, the childText and the word meanings in Hindi. These checks
 * turn that into precise problems that chatJson sends back for one corrected reply.
 *
 * Limit: a script check cannot tell languages that share a script apart (Hindi and Marathi are both
 * Devanagari). The prompt carries that case on its own.
 */
import { PageKitSchema, type PageKit } from "./schema";
import { languageName } from "@/lib/languages";

const SCRIPTS: Record<string, { name: string; range: RegExp }> = {
  hi: { name: "Devanagari", range: /[\u0900-\u097F]/ },
  mr: { name: "Devanagari", range: /[\u0900-\u097F]/ },
  bn: { name: "Bengali", range: /[\u0980-\u09FF]/ },
  pa: { name: "Gurmukhi", range: /[\u0A00-\u0A7F]/ },
  gu: { name: "Gujarati", range: /[\u0A80-\u0AFF]/ },
  od: { name: "Odia", range: /[\u0B00-\u0B7F]/ },
  ta: { name: "Tamil", range: /[\u0B80-\u0BFF]/ },
  te: { name: "Telugu", range: /[\u0C00-\u0C7F]/ },
  kn: { name: "Kannada", range: /[\u0C80-\u0CFF]/ },
  ml: { name: "Malayalam", range: /[\u0D00-\u0D7F]/ },
  en: { name: "Latin", range: /[A-Za-z]/ },
};
const ANY_INDIC = /[\u0900-\u0D7F]/;
const LETTER = /[\p{L}\p{M}]/u;

/** Share of the letters in `text` that are in `script` (0 when there are no letters). */
export function scriptShare(text: string, script: RegExp): number {
  let letters = 0;
  let inScript = 0;
  for (const ch of text) {
    if (!LETTER.test(ch)) continue;
    letters++;
    if (script.test(ch)) inScript++;
  }
  return letters === 0 ? 0 : inScript / letters;
}

/** A field written in the child's language: mostly its script, with room for English school words. */
const inChildScript = (text: string, script: RegExp) => scriptShare(text, script) >= 0.5;
/** A field written in English: almost no Indian-script letters. */
const isEnglish = (text: string) => scriptShare(text, ANY_INDIC) < 0.15;

/** Whether a line is in the child's language, by script (true when the language's script is unknown). */
export function inChildLanguage(text: string, childLanguage: string): boolean {
  const script = SCRIPTS[childLanguage.split("-")[0]];
  if (!script) return true;
  return script.name === "Latin" ? isEnglish(text) : inChildScript(text, script.range);
}

export interface LanguageIssue {
  field: string;
  message: string;
}

export function languageIssues(kit: PageKit, childLanguage: string): LanguageIssue[] {
  const script = SCRIPTS[childLanguage.split("-")[0]];
  if (!script) return [];
  const child = languageName(childLanguage);
  const childOk = (text: string) => (script.name === "Latin" ? isEnglish(text) : inChildScript(text, script.range));

  const groups: [string, string[], (t: string) => boolean, string][] = [
    ["events[].text", kit.events.map((e) => e.text), isEnglish, "English"],
    ["events[].askBack", kit.events.map((e) => e.askBack), isEnglish, "English"],
    ["events[].childText", kit.events.map((e) => e.childText), childOk, `${child} (${script.name} script)`],
    ["events[].askBackHome", kit.events.map((e) => e.askBackHome ?? ""), (t) => t.length > 0 && childOk(t), `${child} (${script.name} script)`],
    ["hardWords[].meaning", kit.hardWords.map((w) => w.meaning), childOk, `${child} (${script.name} script)`],
    ["quiz[].question", kit.quiz.map((q) => q.question), childOk, `${child} (${script.name} script)`],
    ["characters[].name", kit.characters.map((c) => c.name), childOk, `${child} (${script.name} script)`],
    ["greeting", [kit.greeting], childOk, `${child} (${script.name} script)`],
    ["explanation", [kit.explanation], childOk, `${child} (${script.name} script)`],
    ["meaning", [kit.meaning ?? ""], (t) => t.length > 0 && childOk(t), `${child} (${script.name} script)`],
    ["wonder", kit.wonder?.length ? kit.wonder.flatMap((w) => [w.q, w.a]) : [""], (t) => t.length > 0 && childOk(t), `${child} (${script.name} script)`],
    ["mixUp.line", [kit.mixUp.line], childOk, `${child} (${script.name} script)`],
    ["nextHook", [kit.nextHook], childOk, `${child} (${script.name} script)`],
  ];

  const issues: LanguageIssue[] = [];
  for (const [field, texts, ok, language] of groups) {
    const wrong = texts.filter((t) => !ok(t)).length;
    if (wrong > 0) issues.push({ field, message: `must be written in ${language}; ${wrong} of ${texts.length} ${texts.length === 1 ? "is" : "are"} not` });
  }
  return issues;
}

/** The page kit schema plus the language checks for one child language. */
export function pageKitSchemaFor(childLanguage: string) {
  return PageKitSchema.superRefine((kit, ctx) => {
    for (const issue of languageIssues(kit, childLanguage)) {
      ctx.addIssue({ code: "custom", path: [issue.field], message: issue.message });
    }
  });
}

/**
 * The language of a page whose script wasn't given ("indic"), from its letters: the script with the most
 * letters wins. Hindi and Marathi share Devanagari, so Devanagari goes to the child's language when that
 * is one of the two, else Hindi.
 */
export function guessLanguage(text: string, childLanguage: string): string {
  let best = { code: "en", share: 0 };
  for (const [code, script] of Object.entries(SCRIPTS)) {
    if (code === "mr") continue;
    const share = scriptShare(text, script.range);
    if (share > best.share) best = { code, share };
  }
  if (best.code === "hi" && childLanguage === "mr-IN") return "mr-IN";
  return `${best.code}-IN`;
}
