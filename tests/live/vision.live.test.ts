import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { describePicture } from "@/lib/sarvam/vision";
import { recordTiming } from "./timings";

const png = (file: string) => new Blob([readFileSync(`tests/fixtures/pages/${file}`)], { type: "image/png" });

/** Gemma 4 on Token Factory looks at a page: two calls, about ₹0.15 in all. */
describe("Token Factory describes a page's picture (live)", () => {
  it("sees the crow, the pot and the pebbles in the illustrated page", async () => {
    const started = Date.now();
    const picture = await describePicture([png("thirsty-crow-picture-en.png")]);
    recordTiming("Token Factory: picture of the crow page", Date.now() - started, { chars: picture?.length ?? 0 });
    writeFileSync("test-results/picture-thirsty-crow.txt", `${picture}\n`);
    expect(picture).toMatch(/crow|bird/i);
    expect(picture).toMatch(/pot|pitcher|jar|vase|jug/i);
    expect(picture).toMatch(/pebble|stone|rock/i);
  });

  it("says there is no picture on a page of only text", async () => {
    const picture = await describePicture([png("thirsty-crow-en.png")]);
    expect(picture).toBeNull();
  });
});
