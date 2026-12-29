import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pagesOf, REAL_BOOKS, SAMPLE_BOOKS, sampleFiles, sampleFor } from "@/lib/samples/library";
import { SAMPLE_TEXTS } from "@/lib/samples/pages";
import { BOOK_LANGUAGES } from "@/lib/languages";
import { callWorked } from "@/components/app/CallsSheet";

const ALL = [...REAL_BOOKS, ...SAMPLE_BOOKS];

describe("the sample library", () => {
  it("has six printed stories in five languages, and a real book that credits its makers and licence", () => {
    expect(SAMPLE_BOOKS).toHaveLength(6);
    expect(new Set(SAMPLE_BOOKS.map((b) => b.language))).toEqual(new Set(["en-IN", "hi-IN", "mr-IN", "ta-IN", "bn-IN"]));
    for (const b of REAL_BOOKS) expect(b.real?.credit).toMatch(/CC BY 4\.0/);
  });

  it("has a photo on disk for every page of every book, and nothing extra in the text", () => {
    for (const page of ALL.flatMap(pagesOf)) for (const src of page.photos) expect(existsSync(join("public", src)), src).toBe(true);
    // Each printed page (but the two older photos) comes from its text; each text page is in the library.
    for (const t of SAMPLE_TEXTS) expect(SAMPLE_BOOKS.find((b) => b.id === t.book)?.pages).toBeGreaterThanOrEqual(t.n);
  });

  it("reads each book in a language Document AI is asked for", () => {
    const codes = new Set(BOOK_LANGUAGES.map((l) => l.code));
    for (const b of ALL) expect(codes.has(b.language), b.language).toBe(true);
  });

  it("finds a book's next sample page by its title, and nothing past its end", () => {
    expect(sampleFor("बंदर और मगरमच्छ", 2)?.photos).toEqual(["/samples/monkey-2.png"]);
    expect(sampleFor("लाल बरसाती", 2)?.photos).toEqual(["/samples/red-raincoat-2-1.jpg", "/samples/red-raincoat-2-2.jpg", "/samples/red-raincoat-2-3.jpg"]);
    expect(sampleFor("बंदर और मगरमच्छ", 3)).toBeUndefined();
    expect(sampleFor("A family's own book", 2)).toBeUndefined();
  });

  it("loads a sample's photos as files, as if picked from the gallery", async () => {
    const fetcher = (async () => new Response(new Blob([new Uint8Array([1, 2, 3])]), { status: 200 })) as typeof fetch;
    const files = await sampleFiles(sampleFor("लाल बरसाती", 1)!, fetcher);
    expect(files.map((f) => [f.name, f.type])).toEqual([1, 2, 3].map((i) => [`red-raincoat-1-${i}.jpg`, "image/jpeg"]));
    const missing = (async () => new Response("", { status: 404 })) as typeof fetch;
    await expect(sampleFiles(sampleFor("The Thirsty Crow", 1)!, missing)).rejects.toThrow(/404/);
  });
});

describe("behind the scenes", () => {
  it("shows any 2xx as worked (Document AI's new job is 201), and errors and timeouts as not", () => {
    expect([200, 201, 204].map(callWorked)).toEqual([true, true, true]);
    expect([400, 429, 500, "timeout", "network-error"].map((s) => callWorked(s as 400))).toEqual([false, false, false, false, false]);
  });
});
