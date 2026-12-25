import { describe, expect, it } from "vitest";
import { MAYURA, SARVAM_TRANSLATE, translate, translateModel } from "@/lib/sarvam/translate";
import type { TraceEntry } from "@/lib/sarvam/client";
import { recordTiming } from "./timings";

const CROW_EN = [
  "The Thirsty Crow",
  "It was a hot summer day. A crow had been flying for a long time, and he was very thirsty.",
  "At last he saw a pitcher in a garden. But there was only a little water at the very bottom.",
  "Slowly, the water rose higher and higher. Soon it came up to the top. The crow drank the cool water happily and flew away.",
].join("\n\n");
const CROW_HI = "एक प्यासा कौआ था। उसने एक घड़ा देखा।";

describe("Word for word (live: Mayura / Sarvam Translate)", () => {
  it("English page → Marathi with Sarvam-Translate: one request, paragraphs kept, the crow stays a crow", async () => {
    expect(translateModel("en-IN", "mr-IN").model).toBe(SARVAM_TRANSLATE);
    const trace: TraceEntry[] = [];
    const started = Date.now();
    const text = await translate(CROW_EN, "en-IN", "mr-IN", { trace });
    recordTiming("Sarvam-Translate: crow page, English → Marathi", Date.now() - started, {});
    expect(trace).toHaveLength(1);
    expect(text.split("\n\n")).toHaveLength(4);
    expect(text).toMatch(/काव/); // crow (कावळा or कावळी)
    expect(text).not.toMatch(/कबुतर/); // pigeon: what Mayura wrote for the last line
    expect(text).not.toMatch(/[A-Za-z]{3,}/); // no English words left in
  });

  it("a page in an unknown Indian script → Tamil with Mayura's language detection", async () => {
    expect(translateModel("indic", "ta-IN").model).toBe(MAYURA);
    const started = Date.now();
    const text = await translate(CROW_HI, "indic", "ta-IN");
    recordTiming("Mayura: unknown script (Hindi) → Tamil", Date.now() - started, {});
    expect(text).toMatch(/[\u0B80-\u0BFF]/);
  });

  it("Hindi page → Tamil with Sarvam-Translate: Tamil script, nothing added", async () => {
    expect(translateModel("hi-IN", "ta-IN").model).toBe(SARVAM_TRANSLATE);
    const started = Date.now();
    const text = await translate(CROW_HI, "hi-IN", "ta-IN");
    recordTiming("Sarvam-Translate: Hindi → Tamil", Date.now() - started, {});
    expect(text).toMatch(/[\u0B80-\u0BFF]/);
    expect(text).toMatch(/காகம்/);
    expect(text).not.toMatch(/தனிமை/); // "lonely": what Mayura added on this pair
  });
});
