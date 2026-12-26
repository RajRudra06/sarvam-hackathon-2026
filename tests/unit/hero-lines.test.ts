import { describe, expect, it } from "vitest";
import { ENGLISH_LINES, HERO_LINE_LANGUAGES, heroLines } from "@/lib/hero-lines";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { scriptShare } from "@/lib/pagekit/language-check";

const SCRIPT: Record<string, RegExp> = {
  hi: /[\u0900-\u097F]/, mr: /[\u0900-\u097F]/, bn: /[\u0980-\u09FF]/, pa: /[\u0A00-\u0A7F]/, gu: /[\u0A80-\u0AFF]/,
  od: /[\u0B00-\u0B7F]/, ta: /[\u0B80-\u0BFF]/, te: /[\u0C00-\u0C7F]/, kn: /[\u0C80-\u0CFF]/, ml: /[\u0D00-\u0D7F]/, en: /[A-Za-z]/,
};

describe("the app's own lines (quiz offer, hand-over, parent card)", () => {
  it("exist for every language the hero speaks", () => {
    expect(new Set(HERO_LINE_LANGUAGES)).toEqual(new Set(SPOKEN_LANGUAGES.map((l) => l.code)));
  });

  it.each(SPOKEN_LANGUAGES.map((l) => l.code))("are all written in the %s script, with nothing left in English", (code) => {
    const lines = heroLines(code);
    expect(Object.keys(lines).sort()).toEqual(Object.keys(ENGLISH_LINES).sort());
    for (const text of Object.values(lines)) {
      expect(text.trim().length).toBeGreaterThan(5);
      expect(scriptShare(text, SCRIPT[code.split("-")[0]])).toBeGreaterThan(0.9);
    }
  });

  it("falls back to English for an unknown language", () => {
    expect(heroLines("xx-IN")).toBe(ENGLISH_LINES);
  });

  it("never call the child a daughter or son (the translator guessed a gender for Marathi and Odia)", () => {
    expect(heroLines("mr-IN").askMissed).not.toMatch(/मुलीला|मुलाला/);
    expect(heroLines("od-IN").askMissed).not.toMatch(/ଝିଅ|ପୁଅ/);
  });
});
