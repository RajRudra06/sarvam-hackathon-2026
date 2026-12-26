import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bookLines, overlap } from "@/lib/client/booklines";
import type { PageKit } from "@/lib/pagekit/schema";

const kit: PageKit = JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8"));
const PAGE = `The Thirsty Crow

It was a hot summer day. A crow had been flying for a long time, and he was very thirsty. He flew here and there, looking for water, but every pond and river had dried up.

At last he saw a pitcher in a garden. He flew down to it, full of hope. But there was only a little water at the very bottom, and his beak could not reach it.

The crow did not give up. He looked around and saw some pebbles on the ground. One by one, he picked them up and dropped them into the pitcher.

Slowly, the water rose higher and higher. Soon it came up to the top. The crow drank the cool water happily and flew away.`;

describe("bookLines: each event's sentence in the book", () => {
  it("scores shared content words, allowing simple endings", () => {
    expect(overlap("The crow dropped pebbles into the pitcher.", "One by one, he picked them up and dropped them into the pitcher.")).toBeGreaterThanOrEqual(0.5);
    expect(overlap("The crow looked for water.", "He flew here and there, looking for water.")).toBe(2 / 3);
    expect(overlap("The crow dropped pebbles into the pitcher.", "It was a hot summer day.")).toBe(0);
  });

  it("finds the crow page's sentence for every event of the reference kit", () => {
    const lines = bookLines(kit.events, [PAGE]);
    expect(lines.e1).toMatch(/very thirsty/);
    expect(lines.e2).toMatch(/pitcher in a garden|little water at the very bottom/); // this event spans two sentences
    expect(lines.e3).toMatch(/dropped them into the pitcher/);
    expect(lines.e4).toMatch(/water rose higher|drank the cool water/); // so does this one
  });

  it("matches a book in the child's own language through the child-language line", () => {
    const events = [{ id: "e1", text: "x", childText: "कौए ने घड़े में कंकड़ डाले।", emoji: "🪨", askBack: "x" }];
    expect(bookLines(events, ["एक कौआ प्यासा था। कौए ने एक-एक करके घड़े में कंकड़ डाले। पानी ऊपर आ गया।"])).toEqual({ e1: "कौए ने एक-एक करके घड़े में कंकड़ डाले।" });
  });

  it("gives no line when nothing on the page clearly matches", () => {
    const events = [{ id: "e1", text: "The lion roared at the moon.", childText: "x", emoji: "🦁", askBack: "x" }];
    expect(bookLines(events, [PAGE])).toEqual({});
  });
});
