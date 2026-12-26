import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveTheme, THEME_SCRIPT, type ThemeSetting } from "@/lib/client/theme";

const css = readFileSync("src/app/globals.css", "utf8");
/** The colour tokens of one block of globals.css (night = @theme, morning = html[data-theme="morning"]). */
function tokens(block: "night" | "morning"): Record<string, string> {
  const start = block === "night" ? css.indexOf("@theme {") : css.indexOf('html[data-theme="morning"] {');
  const body = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("morning or night", () => {
  it("auto is morning from 6:00 to 17:59, and a grown-up's choice always wins", () => {
    expect([5, 6, 12, 17, 18, 23].map((h) => resolveTheme("auto", h))).toEqual(["night", "morning", "morning", "morning", "night", "night"]);
    expect(resolveTheme(undefined, 9)).toBe("morning");
    expect(resolveTheme("night", 9)).toBe("night");
    expect(resolveTheme("morning", 22)).toBe("morning");
  });

  it("the before-paint script picks the same sky as the app, every hour, for every setting, on /read only", () => {
    for (const setting of [undefined, "auto", "morning", "night"] as (ThemeSetting | undefined)[]) {
      for (let hour = 0; hour < 24; hour++) {
        for (const path of ["/read", "/"]) {
          const root = { dataset: {} as Record<string, string> };
          const env = {
            location: { pathname: path },
            localStorage: { getItem: () => JSON.stringify(setting ? { theme: setting } : {}) },
            document: { documentElement: root },
            Date: class { getHours() { return hour; } },
          };
          new Function("location", "localStorage", "document", "Date", THEME_SCRIPT)(env.location, env.localStorage, env.document, env.Date);
          const expected = path === "/read" && resolveTheme(setting, hour) === "morning" ? "morning" : undefined;
          expect(root.dataset.theme, `${setting} ${hour}h ${path}`).toBe(expected);
        }
      }
    }
  });

  it.each(["night", "morning"] as const)("%s: every text colour is readable (WCAG AA, 4.5:1) on every card colour", (sky) => {
    const c = { ...tokens("night"), ...(sky === "morning" ? tokens("morning") : {}) };
    const pairs: [string, string][] = [
      ["ink", "surface"], ["ink", "surface-2"], ["ink", "night"], ["ink", "well"],
      ["muted", "surface"], ["muted", "surface-2"], ["faint", "surface"], ["faint", "surface-2"],
      ["lamp-text", "surface"], ["on-lamp", "lamp"], ["on-lamp", "rose"],
    ];
    const low = pairs.map(([text, bg]) => ({ pair: `${text} on ${bg}`, ratio: Number(contrast(c[text], c[bg]).toFixed(2)) })).filter((p) => p.ratio < 4.5);
    expect(low).toEqual([]);
  });
});
