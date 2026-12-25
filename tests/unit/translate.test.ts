import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chunkText, CHUNK_LIMIT, MAYURA, packParagraphs, SARVAM_TRANSLATE, translate, translateModel } from "@/lib/sarvam/translate";

/** A fake Sarvam /translate that records each request and answers "[<target>] <input>". */
function fakeTranslate() {
  const bodies: Record<string, unknown>[] = [];
  const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(init?.body as string);
    bodies.push(body);
    return new Response(JSON.stringify({ translated_text: `[${body.target_language_code}] ${body.input}`, request_id: "r" }), { status: 200 });
  });
  return { bodies, fetchImpl: fetchImpl as unknown as typeof fetch, calls: fetchImpl };
}

describe("translateModel()", () => {
  it("uses Sarvam-Translate for a known book language (Mayura turned the crow into a pigeon)", () => {
    expect(translateModel("en-IN", "mr-IN")).toEqual({ model: SARVAM_TRANSLATE, source: "en-IN" });
    expect(translateModel("ta-IN", "en-IN")).toEqual({ model: SARVAM_TRANSLATE, source: "ta-IN" });
    expect(translateModel("hi-IN", "ta-IN")).toEqual({ model: SARVAM_TRANSLATE, source: "hi-IN" });
  });
  it("lets Mayura detect an unknown Indian script, since Sarvam-Translate refuses 'auto'", () => {
    expect(translateModel("indic", "ta-IN")).toEqual({ model: MAYURA, source: "auto" });
  });
});

describe("chunkText()", () => {
  it("keeps a short paragraph whole", () => {
    expect(chunkText("A crow was thirsty. He found a pot.", 900)).toEqual(["A crow was thirsty. He found a pot."]);
  });
  it("breaks between sentences, never inside one, and loses no words", () => {
    const sentence = "The crow dropped one more pebble into the pot. ";
    const text = sentence.repeat(40).trim(); // ~1,900 characters
    const chunks = chunkText(text, 900);
    expect(chunks.length).toBeGreaterThan(2);
    for (const c of chunks) {
      expect(c.length).toBeLessThanOrEqual(900);
      expect(c.endsWith(".")).toBe(true);
    }
    expect(chunks.join(" ").split(/\s+/)).toEqual(text.split(/\s+/));
  });
  it("splits Devanagari at the danda", () => {
    expect(chunkText("मुझे प्यास लगी। मैंने घड़ा देखा।", 16)).toEqual(["मुझे प्यास लगी।", "मैंने घड़ा देखा।"]);
  });
  it("falls back to words for one very long sentence", () => {
    const chunks = chunkText("word ".repeat(300).trim(), 100);
    expect(chunks.every((c) => c.length <= 100)).toBe(true);
    expect(chunks.join(" ").split(" ")).toHaveLength(300);
  });
});

describe("packParagraphs()", () => {
  it("puts a whole short page in one piece, paragraphs intact", () => {
    expect(packParagraphs("Title\n\nOne.\n\n  Two.  ", 1800)).toEqual(["Title\n\nOne.\n\nTwo."]);
  });
  it("starts a new piece at a paragraph when the next one won't fit", () => {
    const a = "a".repeat(60), b = "b".repeat(60);
    expect(packParagraphs(`${a}\n\n${b}`, 100)).toEqual([a, b]);
  });
  it("splits a paragraph longer than the limit by sentences", () => {
    const long = "The crow found a pebble. ".repeat(10).trim();
    const pieces = packParagraphs(long, 100);
    expect(pieces.every((p) => p.length <= 100)).toBe(true);
    expect(pieces.join(" ")).toBe(long);
  });
});

describe("translate()", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = "k";
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
  });

  it("sends a whole English page to Sarvam-Translate in one request, paragraphs and all", async () => {
    const { bodies, fetchImpl, calls } = fakeTranslate();
    const out = await translate("The Thirsty Crow\n\nIt was a hot day.", "en-IN", "mr-IN", { fetchImpl });
    expect(calls).toHaveBeenCalledTimes(1);
    expect(bodies[0]).toEqual({ input: "The Thirsty Crow\n\nIt was a hot day.", source_language_code: "en-IN", target_language_code: "mr-IN", model: SARVAM_TRANSLATE });
    expect(out).toBe("[mr-IN] The Thirsty Crow\n\nIt was a hot day.");
    expect(String(calls.mock.calls[0][0])).toMatch(/\/translate$/);
  });

  it("sends a page in an unknown Indian script to Mayura (source auto, formal), a paragraph at a time", async () => {
    const { bodies, fetchImpl } = fakeTranslate();
    const out = await translate("एक प्यासा कौआ था।\n\nउसने घड़ा देखा।", "indic", "ta-IN", { fetchImpl });
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).toEqual({ input: "एक प्यासा कौआ था।", source_language_code: "auto", target_language_code: "ta-IN", model: MAYURA, mode: "formal", numerals_format: "native" });
    expect(out).toBe("[ta-IN] एक प्यासा कौआ था।\n\n[ta-IN] उसने घड़ा देखा।");
  });

  it("splits a long page under the limit and puts it back in order", async () => {
    const { bodies, fetchImpl } = fakeTranslate();
    const paragraphs = Array.from({ length: 8 }, (_, p) => Array.from({ length: 6 }, (_, i) => `Paragraph ${p}, sentence ${i}, about the crow and the pot.`).join(" "));
    const text = paragraphs.join("\n\n");
    const out = await translate(text, "en-IN", "hi-IN", { fetchImpl });
    expect(bodies.length).toBeGreaterThan(1);
    expect(bodies.every((b) => String(b.input).length <= CHUNK_LIMIT[SARVAM_TRANSLATE])).toBe(true);
    expect(out.replaceAll("[hi-IN] ", "")).toBe(text);
  });

  it("returns the page as it is when it is already in the child's language, without calling Sarvam", async () => {
    const { fetchImpl, calls } = fakeTranslate();
    expect(await translate(" मी कावळा आहे. ", "mr-IN", "mr-IN", { fetchImpl })).toBe("मी कावळा आहे.");
    expect(calls).not.toHaveBeenCalled();
  });

  it("treats an empty translation as an error", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ translated_text: " " }), { status: 200 }));
    await expect(translate("Hello", "en-IN", "hi-IN", { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow(/empty/);
  });
});
