import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dictate } from "@/lib/sarvam/dictate";
import { recordTiming } from "./timings";

/**
 * Dictate on a spoken Marathi retelling (the same 10 s Bulbul recording the live browser test plays into
 * the microphone): one call, about ₹0.10.
 */
describe("Dictate writes down a retelling (live)", () => {
  it("returns the raw words and a finished text, with the story's names", async () => {
    const wav = readFileSync("tests/fixtures/retelling-mr.wav");
    const started = Date.now();
    const heard = await dictate(new Blob([wav], { type: "audio/wav" }), "mr-IN", { names: ["कावळा", "मडके"] });
    recordTiming("Dictate: retelling in mr-IN", Date.now() - started, { chars: heard.text.length, degraded: heard.degraded, seconds: heard.seconds });
    expect(heard.transcript).toMatch(/[\u0900-\u097F]/); // Devanagari
    expect(heard.transcript).toMatch(/कावळ/);
    expect(heard.text.length).toBeGreaterThan(heard.transcript.length * 0.5);
    expect(heard.seconds).toBeGreaterThan(5);
  });
});
