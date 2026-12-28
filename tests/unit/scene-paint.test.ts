import { describe, expect, it } from "vitest";
import { lighting, mix, r2, rng } from "@/lib/scene/paint";

describe("scene lighting", () => {
  it("puts the moon and stars in a clear night sky, and the sun in the day", () => {
    const night = lighting({ place: "village", time: "night", weather: "clear" });
    expect(night.moon).toBeDefined();
    expect(night.sun).toBeUndefined();
    expect(night.stars).toBeGreaterThan(30);
    const day = lighting({ place: "village", time: "day", weather: "clear" });
    expect(day.sun).toMatchObject({ opacity: 1 });
    expect(day.stars).toBe(0);
    expect(day.light).toBe(1);
  });

  it("hides the sun and darkens the land in a storm, more at night", () => {
    const storm = lighting({ place: "village", time: "day", weather: "storm" });
    expect(storm.sun!.opacity).toBeLessThan(0.3);
    expect(storm.clouds.count).toBeGreaterThanOrEqual(6);
    const stormNight = lighting({ place: "village", time: "night", weather: "storm" });
    expect(stormNight.light).toBeLessThan(storm.light);
    expect(stormNight.stars).toBe(0);
    // The same grass is darker in a night storm than on a clear day.
    const lum = (h: string) => parseInt(h.slice(1, 3), 16) + parseInt(h.slice(3, 5), 16) + parseInt(h.slice(5, 7), 16);
    expect(lum(stormNight.shade("#7cc46a"))).toBeLessThan(lum(lighting({ place: "village", time: "day", weather: "clear" }).shade("#7cc46a")) / 2);
  });

  it("keeps a sky the story asks for, fills space with stars and leaves clouds out of space and the sea", () => {
    expect(lighting({ place: "sky", time: "evening", weather: "clear", sky: ["#ff66aa", "#ffd0e0"] }).sky).toEqual(["#ff66aa", "#ffd0e0"]);
    expect(lighting({ place: "space", time: "day", weather: "clear" }).stars).toBe(90);
    expect(lighting({ place: "underwater", time: "day", weather: "rain" }).clouds.count).toBe(0);
  });

  it("lays out the same card the same way every time", () => {
    const a = rng("e1|The crow dropped pebbles");
    const b = rng("e1|The crow dropped pebbles");
    const c = rng("e2|The water rose");
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    expect(c()).not.toBe(first[0]);
    expect(first.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it("mixes colours and rounds numbers for the SVG", () => {
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mix("#123456", "#abcdef", 0)).toBe("#123456");
    expect(r2(9.358983848622465)).toBe(9.36);
  });
});
