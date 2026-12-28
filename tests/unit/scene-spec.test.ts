import { describe, expect, it } from "vitest";
import { normalizeScene, SceneSchema, isEmoji } from "@/lib/scene/spec";

const names = ["कौआ", "Fox", "Raja"];

describe("normalizeScene", () => {
  it("keeps a scene that is already right", () => {
    const scene = {
      place: "village", time: "night", weather: "storm", mood: "tense",
      cast: [{ name: "कौआ", action: "fly", at: "left" }],
      props: [{ emoji: "🏺", motion: "still", at: "center", size: "big", count: 1 }],
      effects: ["leaves"], sky: ["#101830", "#30385a"],
    };
    expect(normalizeScene(scene, names)).toEqual(scene);
    expect(() => SceneSchema.parse(normalizeScene(scene, names))).not.toThrow();
  });

  it("reads the model's own words for place, time, weather and mood", () => {
    const s = normalizeScene({ place: "Lake shore", time: "midnight", weather: "Thunderstorm with heavy rain", mood: "scared" }, names)!;
    expect(s).toMatchObject({ place: "pond", time: "night", weather: "storm", mood: "tense" });
    expect(normalizeScene({ place: "kitchen", time: "sunset", weather: "drizzle", mood: "joyful" }, names)).toMatchObject({ place: "home", time: "evening", weather: "rain", mood: "happy" });
    expect(normalizeScene({ place: "under_the_sea", time: "afternoon", weather: "summer heat" }, names)).toMatchObject({ place: "underwater", time: "day", weather: "hot" });
  });

  it("falls back to an open field on a calm, clear day for words it can't place", () => {
    expect(normalizeScene({ place: "somewhere", time: "??", weather: 7 }, names)).toMatchObject({ place: "field", time: "day", weather: "clear", mood: "calm" });
  });

  it("only casts the story's own characters, once each, three at most", () => {
    const s = normalizeScene({ place: "forest", cast: [
      { name: "fox", action: "chasing", at: "right" }, { name: "Fox", action: "run" }, { name: "Lion", action: "run" },
      "Raja", { name: "कौआ", action: "sleeping", at: "middle" },
    ] }, names)!;
    expect(s.cast).toEqual([
      { name: "Fox", action: "run", at: "right" },
      { name: "Raja", action: "idle", at: "left" },
      { name: "कौआ", action: "sleep", at: "left" },
    ]);
  });

  it("keeps up to four emoji props, with counts from 1 to 5, and drops words", () => {
    const s = normalizeScene({ place: "well", props: ["🪨", { emoji: "🏺", motion: "dropping in", count: 12, size: "huge" }, { emoji: "pot" }, "💧", "🌳", "🌙"] }, names)!;
    expect(s.props).toEqual([
      { emoji: "🪨", motion: "bob", at: "center", size: "medium", count: 1 },
      { emoji: "🏺", motion: "drop", at: "center", size: "medium", count: 5 },
      { emoji: "💧", motion: "bob", at: "center", size: "medium", count: 1 },
      { emoji: "🌳", motion: "bob", at: "center", size: "medium", count: 1 },
    ]);
  });

  it("keeps only known effects and a real two-colour sky", () => {
    const s = normalizeScene({ place: "sky", effects: ["Rainbow", "lasers", "birds", "birds"], sky: ["#ff8800", "blue"] }, names)!;
    expect(s.effects).toEqual(["rainbow", "birds"]);
    expect(s.sky).toBeUndefined();
    expect(normalizeScene({ place: "sky", sky: ["#FF8800", "#2233aa"] }, names)!.sky).toEqual(["#FF8800", "#2233aa"]);
  });

  it("gives nothing for nothing", () => {
    expect(normalizeScene(undefined, names)).toBeUndefined();
    expect(normalizeScene("a rainy night", names)).toBeUndefined();
    expect(normalizeScene({}, names)).toBeUndefined();
    expect(normalizeScene([{ place: "forest" }], names)).toBeUndefined();
  });

  it("tells an emoji from a word", () => {
    expect(isEmoji("🐦‍⬛")).toBe(true);
    expect(isEmoji("⛈️")).toBe(true);
    expect(isEmoji("pot")).toBe(false);
    expect(isEmoji("")).toBe(false);
  });
});
