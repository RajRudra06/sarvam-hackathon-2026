import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePages } from "@/lib/sarvam/docai";
import type { TraceEntry } from "@/lib/sarvam/client";
import { recordTiming } from "./timings";

function samplePage(file: string) {
  return { name: file, data: new Blob([readFileSync(`tests/fixtures/pages/${file}`)], { type: "image/png" }) };
}

describe("Document AI on real sample pages (live)", () => {
  it("reads the English page 'The Thirsty Crow'", async () => {
    const trace: TraceEntry[] = [];
    const started = Date.now();
    const { pages, status } = await parsePages([samplePage("thirsty-crow-en.png")], "en-IN", { trace });
    const ms = Date.now() - started;
    recordTiming("Document AI: 1 English page", ms, { status, apiCalls: trace.length, characters: pages[0].text.length });

    expect(pages).toHaveLength(1);
    const text = pages[0].text;
    expect(text).toContain("The Thirsty Crow");
    expect(text).toMatch(/dropped them into the pitcher/);
    expect(text).toMatch(/drank the cool water happily/);
    expect(text).not.toMatch(/(^|\n)12(\n|$)/); // page number dropped
  });

  it("reads the Hindi page 'चतुर खरगोश'", async () => {
    const trace: TraceEntry[] = [];
    const started = Date.now();
    const { pages, status } = await parsePages([samplePage("clever-rabbit-hi.png")], "hi-IN", { trace });
    const ms = Date.now() - started;
    recordTiming("Document AI: 1 Hindi page", ms, { status, apiCalls: trace.length, characters: pages[0].text.length });

    const text = pages[0].text;
    expect(text).toContain("चतुर खरगोश");
    expect(text).toContain("शेर");
    expect(text).toMatch(/कुएँ|कुंए|कुएं/);
    expect(text).not.toMatch(/(^|\n)७(\n|$)/);
  });

  it("reads both pages in one job, in order", async () => {
    const started = Date.now();
    const { pages } = await parsePages([samplePage("thirsty-crow-en.png"), samplePage("clever-rabbit-hi.png")], "indic", {});
    recordTiming("Document AI: 2 pages in one job", Date.now() - started);
    expect(pages).toHaveLength(2);
    expect(pages[0].text).toMatch(/crow/i);
    expect(pages[1].text).toContain("खरगोश");
  });
});
