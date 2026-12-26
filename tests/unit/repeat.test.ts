import { describe, expect, it } from "vitest";
import { repeatSentences, sayMatch, sayResult } from "@/lib/repeat/match";
import { splitSentences } from "@/lib/client/sentences";

describe("repeat after me", () => {
  it("scores the book's words said in order, ignoring case and punctuation", () => {
    expect(sayMatch("At last he saw a pitcher in a garden.", "at last he saw a pitcher in a garden")).toBe(1);
    expect(sayMatch("At last he saw a pitcher in a garden.", "he saw a pitcher in the garden")).toBeCloseTo(6 / 9);
    expect(sayMatch("At last he saw a pitcher in a garden.", "garden a in pitcher")).toBeLessThan(0.3);
    expect(sayMatch("कौए ने घड़े में कंकड़ डाले।", "कौए ने घड़े में कंकड़ डाले")).toBe(1);
  });

  it("is gentle: near enough is perfect, half is almost, never 'wrong'", () => {
    expect(sayResult(1)).toBe("perfect");
    expect(sayResult(0.8)).toBe("perfect");
    expect(sayResult(0.6)).toBe("almost");
    expect(sayResult(0.2)).toBe("again");
  });

  it("repeats real sentences only, skipping the title, at most 12", () => {
    const page = "The Thirsty Crow\n\nIt was a hot summer day. A crow had been flying for a long time.\n\nOK.";
    expect(repeatSentences([page], splitSentences)).toEqual(["It was a hot summer day.", "A crow had been flying for a long time."]);
    expect(repeatSentences([Array.from({ length: 20 }, (_, i) => `Sentence number ${i} here.`).join(" ")], splitSentences)).toHaveLength(12);
  });
});
