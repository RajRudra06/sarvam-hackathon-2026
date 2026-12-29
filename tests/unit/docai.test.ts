import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkParseJob, cleanBlockText, extractPages, parsePages, startParseJob, type ParseResults } from "@/lib/sarvam/docai";

const noSleep = async () => {};
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const page = (name = "p.png") => ({ name, data: new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" }) });

const twoPageResults: ParseResults = {
  status: "completed",
  documents: [
    {
      filename: "a.png",
      pages: [
        {
          page_num: 1,
          blocks: [
            { text: "Slowly, the water rose.", layout_tag: "paragraph", reading_order: 3 },
            { text: "# The Thirsty Crow", layout_tag: "section-title", reading_order: 1 },
            { text: "It was a hot summer day.", layout_tag: "paragraph", reading_order: 2 },
            { text: "12", layout_tag: "paragraph", reading_order: 4 },
            { text: "Chapter 3 – Fables", layout_tag: "page-header", reading_order: 0 },
          ],
        },
      ],
    },
    {
      filename: "b.png",
      pages: [
        {
          page_num: 1,
          blocks: [
            { text: "चतुर खरगोश", layout_tag: "header", reading_order: 0 },
            { text: "एक घने जंगल में एक शेर रहता था।", layout_tag: "paragraph", reading_order: 1 },
            { text: "७", layout_tag: "page-number", reading_order: 2 },
            { text: "७", layout_tag: "paragraph", reading_order: 3 },
          ],
        },
      ],
    },
  ],
};

describe("extractPages", () => {
  it("leaves Document AI's own picture descriptions out of the page's words, and keeps dialogue tagged as a footnote", () => {
    // As Document AI returned the real page of Pratham Books' "Laal Barsaati" (29 Dec).
    const pages = extractPages({
      documents: [{ filename: "red-raincoat-1-1.jpg", pages: [{ blocks: [
        { text: "चित्र में दो पात्रों को दिखाया गया है। बाईं ओर एक छोटा लड़का है।", layout_tag: "image", reading_order: 1 },
        { text: "रविवार के दिन, माँ-बाबा ने मनु को एक लाल रंग की बरसाती ख़रीद कर दी।", layout_tag: "paragraph", reading_order: 2 },
        { text: "\"नहीं, बेटे! केवल तभी, जब बारिश होगी।\"", layout_tag: "footnote", reading_order: 3 },
      ] }] }],
    } as ParseResults);
    expect(pages[0].text).toBe("रविवार के दिन, माँ-बाबा ने मनु को एक लाल रंग की बरसाती ख़रीद कर दी।\n\n\"नहीं, बेटे! केवल तभी, जब बारिश होगी।\"");
  });

  it("orders blocks by reading order, keeps a title tagged as header, and drops running headers and page numbers in any script", () => {
    const pages = extractPages(twoPageResults);
    expect(pages).toHaveLength(2);
    expect(pages[0]).toEqual({
      pageNum: 1,
      fileName: "a.png",
      text: "The Thirsty Crow\n\nIt was a hot summer day.\n\nSlowly, the water rose.",
    });
    expect(pages[1].pageNum).toBe(2);
    expect(pages[1].text).toBe("चतुर खरगोश\n\nएक घने जंगल में एक शेर रहता था।");
  });

  it("returns an empty list for results with no documents", () => {
    expect(extractPages({})).toEqual([]);
  });
});

describe("cleanBlockText", () => {
  it("turns an HTML table into readable lines", () => {
    expect(cleanBlockText("<table><tr><td>Word</td><td>Meaning</td></tr><tr><td>pebble</td><td>small stone</td></tr></table>")).toBe(
      "Word Meaning \npebble small stone",
    );
  });
});

describe("Document AI job flow", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = "k";
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
  });

  it("submits files with md output, the language and an idempotency key", async () => {
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const form = init?.body as FormData;
      expect(form.getAll("file")).toHaveLength(2);
      expect(form.get("output_format")).toBe("md");
      expect(form.get("language")).toBe("hi-IN");
      expect((init?.headers as Record<string, string>)["Idempotency-Key"]).toMatch(/[0-9a-f-]{36}/);
      return json(201, { job_id: "job-1", status: "pending" });
    });
    await expect(startParseJob([page(), page("b.png")], "hi-IN", { fetchImpl: fetchImpl as unknown as typeof fetch })).resolves.toBe("job-1");
  });

  it("refuses more than 4 pages before calling the API", async () => {
    const fetchImpl = vi.fn();
    await expect(startParseJob([page(), page(), page(), page(), page()], "en-IN", { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow(/At most 4/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("polls pending → running → completed, then returns clean pages", async () => {
    const replies = [
      json(201, { job_id: "job-2", status: "pending" }),
      json(200, { status: "pending" }),
      json(200, { status: "running" }),
      json(200, { status: "completed" }),
      json(200, twoPageResults),
    ];
    const fetchImpl = vi.fn(async () => replies.shift()!);
    const result = await parsePages([page()], "en-IN", { fetchImpl: fetchImpl as unknown as typeof fetch, sleepImpl: noSleep });
    expect(result.jobId).toBe("job-2");
    expect(result.pages.map((p) => p.pageNum)).toEqual([1, 2]);
    expect(fetchImpl).toHaveBeenCalledTimes(5);
  });

  it("reports a failed job as an error", async () => {
    const fetchImpl = vi.fn(async () => json(200, { status: "failed" }));
    await expect(checkParseJob("job-3", { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow(/could not read the page/);
  });

  it("reports a page with no text as an error, not an empty story", async () => {
    const replies = [json(200, { status: "completed" }), json(200, { documents: [{ pages: [{ blocks: [{ text: "७", layout_tag: "paragraph" }] }] }] })];
    const fetchImpl = vi.fn(async () => replies.shift()!);
    await expect(checkParseJob("job-4", { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow(/no text/);
  });

  it("gives up after the maximum wait instead of polling forever", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) =>
      String(url).endsWith("/parse") ? json(201, { job_id: "job-5" }) : json(200, { status: "running" }),
    );
    await expect(
      parsePages([page()], "en-IN", { fetchImpl: fetchImpl as unknown as typeof fetch, sleepImpl: noSleep, maxWaitMs: -1 }),
    ).rejects.toThrow(/still running/);
  });
});
