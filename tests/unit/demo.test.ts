import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PageKitSchema } from "@/lib/pagekit/schema";
import { DEMO_BOOK_ID, DEMO_CHILD, demoShelf, SAMPLE_PAGES, sampleFile } from "@/lib/demo/demo";
import { MONKEY_PAGE_2, MONKEY_TITLE } from "@/lib/demo/pages";
import { parseTried, TOUR } from "@/lib/demo/tour";
import { parseProfiles } from "@/lib/client/profiles";
import { bookContext, nextPageNumber } from "@/lib/client/books";
import en from "@/lib/i18n/en.json";
import { callWorked } from "@/components/app/CallsSheet";

describe("the judge's demo child", () => {
  const now = Date.UTC(2026, 11, 29, 6);
  const { book, entries } = demoShelf(now);

  it("is a valid child, labelled as a demo, so it survives a reload", () => {
    expect(parseProfiles(JSON.stringify([DEMO_CHILD]))).toEqual([DEMO_CHILD]);
    expect(DEMO_CHILD.demo).toBe(true);
  });

  it("comes with two stories 105B wrote, both still valid kits", () => {
    for (const entry of entries) expect(PageKitSchema.safeParse(entry.kit).success).toBe(true);
    expect(entries.every((e) => e.profileId === DEMO_CHILD.id && e.id.startsWith("demo-"))).toBe(true);
  });

  it("has page 1 of a book read, so a sample page 2 carries the story on", () => {
    expect(book).toMatchObject({ id: DEMO_BOOK_ID, title: MONKEY_TITLE, profileId: DEMO_CHILD.id });
    const page1 = entries.find((e) => e.bookId === DEMO_BOOK_ID)!;
    expect(page1.pageNumber).toBe(1);
    expect(nextPageNumber(DEMO_BOOK_ID, entries)).toBe(2);
    // What 105B hears about the book when page 2 is read: page 1's events and its characters.
    const context = bookContext(book, entries, { pageNumber: 2 });
    expect(context.storySoFar).toEqual(page1.kit.events.map((e) => e.text));
    expect(context.characters).toContain(page1.kit.host);
  });

  it("has finished the other story: quiz done, taught to the family, nothing left for the grown-ups", () => {
    const done = entries.find((e) => !e.bookId)!;
    expect(done.quiz).toEqual({ score: done.kit.quiz.length, total: done.kit.quiz.length });
    expect(done.taught).toMatchObject({ to: "family", seen: true });
    expect(done.createdAt).toBeLessThan(entries.find((e) => e.bookId)!.createdAt);
  });
});

describe("the sample pages", () => {
  it("are real files, one in each role: the book's page 2, a Hindi page, an English page with a drawing", () => {
    for (const s of SAMPLE_PAGES) expect(existsSync(join("public", s.src))).toBe(true);
    expect(SAMPLE_PAGES.map((s) => [s.id, s.language])).toEqual([["monkey-2", "hi-IN"], ["rabbit", "hi-IN"], ["crow", "en-IN"]]);
    expect(SAMPLE_PAGES.every((s) => s.note in en)).toBe(true);
  });

  it("page 2 says what the book's page 2 text says (the drawing script reads the same text)", () => {
    const script = readFileSync("scripts/make-sample-pages.mjs", "utf8");
    expect(script).toContain("MONKEY_PAGE_2");
    expect(MONKEY_PAGE_2).toContain("मगरमच्छ");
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

describe("the try-everything checklist", () => {
  it("lists ten features once each, every one with its words in the app", () => {
    expect(new Set(TOUR.map((s) => s.id)).size).toBe(10);
    for (const s of TOUR) {
      expect(en).toHaveProperty([s.title]);
      expect(en).toHaveProperty([s.note]);
    }
  });

  it("reads back only the features it knows, and survives junk", () => {
    expect([...parseTried(JSON.stringify(["snap", "quiz", "nope", 3]))]).toEqual(["snap", "quiz"]);
    expect(parseTried("{oops").size).toBe(0);
    expect(parseTried(null).size).toBe(0);
  });
});

describe("behind the scenes", () => {
  it("shows any 2xx as worked (Document AI's new job is 201), and errors and timeouts as not", () => {
    expect([200, 201, 204].map(callWorked)).toEqual([true, true, true]);
    expect([400, 429, 500, "timeout", "network-error"].map((s) => callWorked(s as 400))).toEqual([false, false, false, false, false]);
  });
});
