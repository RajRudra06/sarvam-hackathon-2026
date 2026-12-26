import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isValidElement, type ReactElement } from "react";
import en from "@/lib/i18n/en.json";
import fixes from "@/lib/i18n/fixes.json";
import glossary from "@/lib/i18n/glossary.json";
import { format, translator, APP_LANGUAGES } from "@/lib/i18n";
import { scriptShare } from "@/lib/pagekit/language-check";

const DIR = "src/lib/i18n/messages";
const messages = (code: string): Record<string, string> => JSON.parse(readFileSync(join(DIR, `${code}.json`), "utf8"));
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const SCRIPTS: Record<string, RegExp> = {
  hi: /[\u0900-\u097F]/, mr: /[\u0900-\u097F]/, bn: /[\u0980-\u09FF]/, pa: /[\u0A00-\u0A7F]/, gu: /[\u0A80-\u0AFF]/,
  od: /[\u0B00-\u0B7F]/, ta: /[\u0B80-\u0BFF]/, te: /[\u0C00-\u0C7F]/, kn: /[\u0C80-\u0CFF]/, ml: /[\u0D00-\u0D7F]/,
};
const INDIAN = APP_LANGUAGES.map((l) => l.code).filter((c) => c !== "en-IN");

describe("the translator", () => {
  it("fills placeholders, leaves unknown ones, picks one/other, and falls back to English", () => {
    expect(format("Hi {name}, {x}", { name: "Asha" })).toBe("Hi Asha, {x}");
    const t = translator({ "home.which": "आज तुमने कौन सा पेज पढ़ा?" });
    expect(t("home.which")).toBe("आज तुमने कौन सा पेज पढ़ा?");
    expect(t("home.snap")).toBe("Snap a page");
    expect(t.n("home.pages", 1)).toBe("1 page");
    expect(t.n("home.pages", 3)).toBe("3 pages");
  });

  it("puts elements where the placeholders are, in the translation's own order", () => {
    const t = translator({ "snap.pageOfBook": "{title} का पेज {n}" });
    const parts = t.rich("snap.pageOfBook", { n: 2, title: <b>Panchatantra</b> }) as ReactElement<{ children: unknown }>[];
    const children = parts.map((p) => p.props.children);
    expect(isValidElement(children[1])).toBe(true);
    expect(children.slice(2).join("")).toBe(" का पेज 2");
  });
});

describe("the app's words in 11 languages", () => {
  it("has a file for every app language, and no strays", () => {
    expect(readdirSync(DIR).filter((f) => f.endsWith(".json")).sort()).toEqual(INDIAN.map((c) => `${c}.json`).sort());
  });

  it.each(INDIAN)("%s: every string, with exactly the English placeholders, mostly in its own script", (code) => {
    const m = messages(code);
    expect(Object.keys(m).sort()).toEqual(Object.keys(en).sort());
    const script = SCRIPTS[code.slice(0, 2)];
    const wrong: string[] = [];
    for (const [key, english] of Object.entries(en)) {
      expect.soft(placeholders(m[key]), key).toEqual(placeholders(english));
      // Names stay in Latin letters on purpose: "English" (the button for the English lines), AI, GitHub.
      const letters = m[key].replace(/\{\w+\}/g, "").replace(/English|AI|GitHub/g, "");
      if (/\p{L}{3}/u.test(letters) && scriptShare(letters, script) < 0.5) wrong.push(key);
    }
    expect(wrong).toEqual([]);
  });

  it("hand fixes only fix strings that exist, and keep their placeholders", () => {
    for (const [code, fixed] of Object.entries(fixes as Record<string, Record<string, string>>)) {
      for (const [key, value] of Object.entries(fixed)) {
        expect(key in en, `${code} ${key}`).toBe(true);
        expect(placeholders(value), `${code} ${key}`).toEqual(placeholders(en[key as keyof typeof en]));
        expect(messages(code)[key], `${code} ${key} is applied`).toBe(value);
      }
    }
  });

  it.each(INDIAN)("%s: the hero is never a heroine (Sarvam Translate's habit, see glossary.json)", (code) => {
    const m = JSON.parse(readFileSync(`src/lib/i18n/messages/${code}.json`, "utf8")) as Record<string, string>;
    const words: string[] = glossary.heroine[code as keyof typeof glossary.heroine] ?? [];
    expect(Object.keys(m).filter((key) => words.some((w) => m[key].includes(w)))).toEqual([]);
  });

  it("every English string is used somewhere in the app", () => {
    const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));
    const code = files("src").map((f) => readFileSync(f, "utf8")).join("\n");
    const unused = Object.keys(en).filter((key) => {
      const base = key.replace(/\.(one|other)$/, "");
      const dynamic = key.startsWith("story.steps.") || /^working\.(read|write)\d$/.test(key) || /^home\.(morning|afternoon|evening)$/.test(key);
      return !dynamic && !code.includes(`"${key}"`) && !code.includes(`"${base}"`);
    });
    expect(unused).toEqual([]);
  });
});
