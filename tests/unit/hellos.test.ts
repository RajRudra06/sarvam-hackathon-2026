import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import hellos from "@/lib/landing/hellos.json";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";

describe("the crow's hello on the landing page", () => {
  it("has one hello per app language, in that language's script and lang tag", () => {
    expect(hellos.map((h) => h.code).sort()).toEqual(SPOKEN_LANGUAGES.map((l) => l.code).sort());
    for (const h of hellos) {
      expect(h.lang, h.code).toBe(htmlLang(h.code));
      expect(h.name, h.code).toBe(SPOKEN_LANGUAGES.find((l) => l.code === h.code)!.native);
    }
  });

  it.each(hellos.map((h) => h.code))("%s has a recorded MP3 the size of a short hello", (code) => {
    const path = `public/hello/${code}.mp3`;
    const head = readFileSync(path).subarray(0, 3);
    const isMp3 = (head[0] === 0xff && (head[1] & 0xe0) === 0xe0) || head.toString("latin1") === "ID3";
    expect(isMp3).toBe(true);
    const kb = statSync(path).size / 1024;
    expect(kb).toBeGreaterThan(10);
    expect(kb).toBeLessThan(120);
  });
});
