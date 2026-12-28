import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PageKitSchema, type PageKit } from "@/lib/pagekit/schema";
import { readSentence } from "@/lib/scene/spec";
import { storyScenes } from "@/lib/scene/story";

const crow = PageKitSchema.parse(JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8")));
/** The crow kit as it was before kits carried scenes. */
const oldCrow: PageKit = { ...crow, events: crow.events.map(({ scene: _scene, says: _says, ...e }) => e) };

describe("readSentence", () => {
  it("reads only what a sentence names", () => {
    expect(readSentence("It was a dark and stormy night in the forest.")).toMatchObject({ place: "forest", time: "night", weather: "storm" });
    expect(readSentence("He dropped pebbles into the pitcher.")).toMatchObject({ motion: "drop" });
    expect(readSentence("He found a pitcher.")).toEqual({ action: "look" });
  });

  it("matches whole words, so a garden is not a den and away is not a road", () => {
    expect(readSentence("They played in the garden.").place).toBe("garden");
    expect(readSentence("The crow flew away.").place).toBeUndefined();
    expect(readSentence("She sang as well.").place).toBeUndefined();
    expect(readSentence("The frog lived in a deep well.").place).toBe("well");
    expect(readSentence("A rainbow came out.").weather).toBeUndefined();
  });
});

describe("storyScenes for a kit without scenes", () => {
  const scenes = storyScenes(oldCrow);

  it("gives every card a scene with the hero in it", () => {
    expect(scenes).toHaveLength(oldCrow.events.length);
    for (const s of scenes) expect(s.cast[0].name).toBe(crow.host);
  });

  it("reads the crow's story: thirsty in the heat, a pot, pebbles dropping in, flying off", () => {
    expect(scenes[0]).toMatchObject({ weather: "hot", mood: "sad", props: [] });
    expect(scenes[0].cast[0].action).toBe("sad");
    expect(scenes[1].props).toEqual([{ emoji: "🏺", motion: "still", at: "right", size: "big", count: 1 }]);
    // The pot is still there when the pebbles go in, and there are several pebbles.
    expect(scenes[2].props.map((p) => p.emoji)).toEqual(["🏺", "🪨"]);
    expect(scenes[2].props[1]).toMatchObject({ motion: "drop", count: 3, size: "small" });
    expect(scenes[3].cast[0].action).toBe("fly");
    // The heat carries over from the first card.
    expect(scenes.every((s) => s.weather === "hot")).toBe(true);
  });

  it("uses a scene the kit carries instead of guessing", () => {
    const own = { place: "well", time: "night", weather: "rain", mood: "tense", cast: [], props: [], effects: [] } as const;
    const kit: PageKit = { ...oldCrow, events: oldCrow.events.map((e, i) => (i === 1 ? { ...e, scene: { ...own, cast: [], props: [], effects: [] } } : e)) };
    const s = storyScenes(kit);
    expect(s[1]).toMatchObject({ place: "well", time: "night", weather: "rain" });
    // The card after carries the night and rain on.
    expect(s[2]).toMatchObject({ place: "well", time: "night", weather: "rain" });
  });

  it("puts a second character in when the sentence names them", () => {
    const kit: PageKit = {
      ...oldCrow,
      characters: [...oldCrow.characters, { name: "लोमड़ी", emoji: "🦊", role: "चालाक लोमड़ी" }],
      events: [{ ...oldCrow.events[0], text: "A fox came running to the crow.", emoji: "🦊" }, oldCrow.events[1]],
    };
    const [first] = storyScenes(kit);
    expect(first.cast.map((c) => c.name)).toEqual([crow.host, "लोमड़ी"]);
    expect(first.props).toEqual([]);
  });

  it("turns weather and feeling emoji into the scene, not into things", () => {
    const kit: PageKit = { ...oldCrow, events: [{ ...oldCrow.events[0], text: "Then it began.", emoji: "⛈️" }, { ...oldCrow.events[1], text: "Everyone cheered.", emoji: "🥳" }] };
    const [a, b] = storyScenes(kit);
    expect(a).toMatchObject({ weather: "storm", mood: "tense", props: [] });
    expect(b).toMatchObject({ mood: "happy", props: [] });
    expect(b.effects).toContain("sparkles");
  });
});
