import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SAMPLE_PAGES, sampleFile } from "@/lib/demo/demo";
import en from "@/lib/i18n/en.json";
import { callWorked } from "@/components/app/CallsSheet";
describe("the sample pages", () => {
  it("are real files, one in each role: the book's page 2, a Hindi page, an English page with a drawing", () => {
    for (const s of SAMPLE_PAGES) expect(existsSync(join("public", s.src))).toBe(true);
    expect(SAMPLE_PAGES.map((s) => [s.id, s.language])).toEqual([["monkey-2", "hi-IN"], ["rabbit", "hi-IN"], ["crow", "en-IN"]]);
    expect(SAMPLE_PAGES.every((s) => s.note in en)).toBe(true);
  });


  it("load as a PNG file, as if picked from the gallery", async () => {
    const fetcher = (async () => new Response(new Blob([new Uint8Array([137, 80, 78, 71])]), { status: 200 })) as typeof fetch;
    const file = await sampleFile(SAMPLE_PAGES[1], fetcher);
    expect(file.name).toBe("clever-rabbit-hi.png");
    expect(file.type).toBe("image/png");
    const missing = (async () => new Response("", { status: 404 })) as typeof fetch;
    await expect(sampleFile(SAMPLE_PAGES[1], missing)).rejects.toThrow(/404/);
  });
});

describe("behind the scenes", () => {
  it("shows any 2xx as worked (Document AI's new job is 201), and errors and timeouts as not", () => {
    expect([200, 201, 204].map(callWorked)).toEqual([true, true, true]);
    expect([400, 429, 500, "timeout", "network-error"].map((s) => callWorked(s as 400))).toEqual([false, false, false, false, false]);
  });
});
