import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { Scene } from "@/components/scene/Scene";
import { EFFECTS, MOODS, PLACES, TIMES, WEATHERS, normalizeScene, type Scene as SceneSpec } from "@/lib/scene/spec";

/**
 * Every scene the app can draw, drawn on the "server" (as Next.js does first) twice. The markup must be
 * the same each time: anything random or clock-based would make the browser's first render disagree (a
 * hydration error). It must hold no broken numbers, and each layer must be where it belongs.
 */
const characters = [{ name: "Crow", emoji: "🐦‍⬛" }, { name: "Fox", emoji: "🦊" }];
const draw = (scene: SceneSpec, seed: string) => renderToString(<Scene scene={scene} seed={seed} characters={characters} />);
const spec = (raw: Record<string, unknown>) => normalizeScene({ cast: [{ name: "Crow", action: "fly", at: "left" }], props: [{ emoji: "🏺", motion: "still", at: "right", size: "big" }], ...raw }, ["Crow", "Fox"])!;

describe("Scene", () => {
  it("draws every place at every time in every weather, the same every time, with no broken numbers", () => {
    let drawn = 0;
    for (const place of PLACES) for (const time of TIMES) for (const weather of WEATHERS) {
      const scene = spec({ place, time, weather });
      const html = draw(scene, `${place}|${time}|${weather}`);
      expect(html, `${place} ${time} ${weather}`).toBe(draw(scene, `${place}|${time}|${weather}`));
      expect(html, `${place} ${time} ${weather}`).not.toMatch(/NaN|undefined|Infinity/);
      expect(html).toContain(`data-place="${place}"`);
      drawn++;
    }
    expect(drawn).toBe(PLACES.length * TIMES.length * WEATHERS.length);
  });

  it("draws every effect and mood, and a different layout for a different card", () => {
    for (const [i, effect] of EFFECTS.entries()) {
      const scene = spec({ place: "garden", effects: [effect], mood: MOODS[i % MOODS.length] });
      const html = draw(scene, effect);
      expect(html).toBe(draw(scene, effect));
      expect(html).not.toMatch(/NaN|undefined|Infinity/);
      expect(html).toContain(`data-effects="${effect}"`);
    }
    const forest = spec({ place: "forest" });
    expect(draw(forest, "card one")).not.toBe(draw(forest, "card two"));
  });

  it("puts the weather in front of everyone, and keeps it to the window indoors", () => {
    const outside = draw(spec({ place: "village", weather: "rain" }), "a");
    expect(outside.indexOf('data-testid="scene-things"')).toBeLessThan(outside.indexOf('data-testid="weather"'));
    const inside = draw(spec({ place: "home", weather: "storm" }), "b");
    expect(inside).toMatch(/clip-path="url\(#[^)]+-open\)"/);
    expect(draw(spec({ place: "underwater", weather: "storm" }), "c")).not.toContain('data-testid="weather"');
  });

  it("draws a thumbnail with fewer raindrops, and two storms flash on their own beats", () => {
    const storm = spec({ place: "forest", time: "night", weather: "storm" });
    const drops = (html: string) => html.match(/sc-rain"/g)?.length ?? 0;
    const small = renderToString(<Scene scene={storm} seed="card" characters={characters} small />);
    expect(small).toBe(renderToString(<Scene scene={storm} seed="card" characters={characters} small />));
    expect(small).toContain('data-small="true"');
    expect(drops(small)).toBeGreaterThan(20);
    expect(drops(small)).toBeLessThan(drops(draw(storm, "card")) / 2);
    const beat = (html: string) => html.match(/class="sc-flash"[^>]*animation-delay:(-[\d.]+s)/)?.[1];
    expect(beat(draw(storm, "card one"))).toBeDefined();
    expect(beat(draw(storm, "card one"))).not.toBe(beat(draw(storm, "card two")));
  });
});
