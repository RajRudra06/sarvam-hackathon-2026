"use client";

import { useState } from "react";
import { Scene } from "@/components/scene/Scene";
import { EFFECTS, MOODS, normalizeScene, PLACES, TIMES, WEATHERS, type Effect, type Place, type Scene as SceneSpec } from "@/lib/scene/spec";

const EFFECT_PLACE: Partial<Record<Effect, Place>> = { bubbles: "underwater", splash: "river", petals: "garden", butterflies: "garden", dust: "road", leaves: "forest", fireflies: "forest" };

/**
 * Every kind of scene on one page, to check how the living story cards look. Not linked from the app.
 * The first rows are real moments from stories; the grids below vary one thing at a time.
 */
const STORIES: { title: string; seed: string; raw: unknown }[] = [
  { title: "The thirsty crow, a hot noon", seed: "crow-1", raw: { place: "field", time: "day", weather: "hot", mood: "sad", cast: [{ name: "Crow", action: "fly", at: "left" }], props: [{ emoji: "🏺", motion: "still", at: "right", size: "big" }] } },
  { title: "Pebbles into the pot", seed: "crow-3", raw: { place: "village", time: "day", weather: "hot", mood: "happy", cast: [{ name: "Crow", action: "happy", at: "left" }], props: [{ emoji: "🏺", motion: "still", at: "center", size: "big" }, { emoji: "🪨", motion: "drop", at: "center", size: "small", count: 4 }] } },
  { title: "A storm at night", seed: "storm", raw: { place: "village", time: "night", weather: "storm", mood: "tense", cast: [{ name: "Fox", action: "run", at: "right" }], props: [] } },
  { title: "The fox and the grapes", seed: "fox", raw: { place: "garden", time: "evening", weather: "clear", mood: "calm", cast: [{ name: "Fox", action: "jump", at: "left" }], props: [{ emoji: "🍇", motion: "sway", at: "right", size: "medium", count: 3 }], effects: ["butterflies"] } },
  { title: "Under the sea", seed: "sea", raw: { place: "underwater", time: "day", weather: "clear", mood: "magic", cast: [{ name: "Fish", action: "swim", at: "center" }], props: [{ emoji: "🐚", motion: "still", at: "left", size: "small" }], effects: ["bubbles"] } },
  { title: "Rain at the window, at night", seed: "home-rain", raw: { place: "home", time: "night", weather: "storm", mood: "calm", cast: [{ name: "Goat", action: "sleep", at: "center" }], props: [{ emoji: "🪔", motion: "still", at: "left", size: "small" }] } },
  { title: "Into the cave at dusk", seed: "cave", raw: { place: "cave", time: "evening", weather: "wind", mood: "tense", cast: [{ name: "Fox", action: "look", at: "center" }], props: [] } },
  { title: "Up above the clouds", seed: "sky", raw: { place: "sky", time: "dawn", weather: "clear", mood: "happy", cast: [{ name: "Crow", action: "fly", at: "center" }], props: [], effects: ["birds"] } },
  { title: "Snow on the mountain", seed: "snow", raw: { place: "mountain", time: "dawn", weather: "snow", mood: "calm", cast: [{ name: "Goat", action: "walk", at: "left" }], props: [] } },
];
const CHARACTERS = [{ name: "Crow", emoji: "🐦‍⬛" }, { name: "Fox", emoji: "🦊" }, { name: "Fish", emoji: "🐠" }, { name: "Goat", emoji: "🐐" }];
const NAMES = CHARACTERS.map((c) => c.name);

export default function Scenes() {
  const [place, setPlace] = useState<string>("village");
  const base = (over: Partial<SceneSpec>): SceneSpec => normalizeScene({ place, time: "day", weather: "clear", mood: "calm", ...over }, NAMES)!;
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-5 py-10">
      <header className="space-y-2">
        <p className="text-muted">Kahani Saathi</p>
        <h1 className="text-4xl font-extrabold">Living scenes</h1>
      </header>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">From stories</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="story-scenes">
          {STORIES.map((s) => (
            <figure key={s.seed} className="space-y-1">
              <Scene scene={normalizeScene(s.raw, NAMES)!} seed={s.seed} characters={CHARACTERS} className="rounded-2xl" />
              <figcaption className="text-sm text-muted">{s.title}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Effects and moods</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="effects-grid">
          {EFFECTS.map((e, i) => (
            <figure key={e} className="space-y-1">
              <Scene scene={normalizeScene({ place: EFFECT_PLACE[e] ?? "field", time: e === "fireflies" ? "night" : "day", weather: "clear", effects: [e], mood: MOODS[i % MOODS.length] }, NAMES)!} seed={e} className="rounded-xl" />
              <figcaption className="text-xs text-muted">{e} · {MOODS[i % MOODS.length]}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-bold">Time × weather</h2>
          <select className="rounded-xl border border-line bg-surface px-3 py-2" value={place} onChange={(e) => setPlace(e.target.value)} aria-label="Place">
            {PLACES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="grid">
          {WEATHERS.flatMap((weather) => TIMES.map((time) => (
            <figure key={`${weather}-${time}`} className="space-y-1">
              <Scene scene={base({ time, weather })} seed={`${weather}-${time}`} className="rounded-xl" />
              <figcaption className="text-xs text-muted">{weather} · {time}</figcaption>
            </figure>
          )))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Places</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="places">
          {PLACES.map((p) => (
            <figure key={p} className="space-y-1">
              <Scene scene={normalizeScene({ place: p, time: "day", weather: "clear" }, NAMES)!} seed={p} className="rounded-xl" />
              <figcaption className="text-xs text-muted">{p}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </main>
  );
}
