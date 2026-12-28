"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Scene as SceneSpec } from "@/lib/scene/spec";
import { H, NO_WEATHER, W, lighting } from "@/lib/scene/paint";
import { Sky } from "./Sky";
import { Weather } from "./Weather";
import { Land } from "./land/Land";
import { OPENINGS } from "./land/inside";
import { Things } from "./Things";
import { Effects } from "./Effects";
import "./scene.css";

/**
 * One moment of the story, drawn: the sky for its time and weather, the place, who is there and what
 * they do, and the things it is about, all moving a little. `seed` (the card's own text) lays out the
 * details, so two cards in the same place still differ. Paused while off screen.
 */
export function Scene({ scene, seed, characters = [], castSize, small = false, className = "", label }: {
  scene: SceneSpec;
  seed: string;
  /** The story's characters, so the cast can be drawn with their own emoji. */
  characters?: { name: string; emoji: string }[];
  /** How wide each character is, as a share of the scene (0.26 on story cards; bigger to meet the hero). */
  castSize?: number;
  /** A thumbnail: lighter weather, for lists where several scenes move at once. */
  small?: boolean;
  className?: string;
  label?: string;
}) {
  const id = `sc${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const lit = useMemo(() => lighting(scene), [scene]);
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setPaused(!entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`scene ${className}`} data-paused={paused || undefined} data-small={small || undefined} data-testid="scene"
      data-place={scene.place} data-time={scene.time} data-weather={scene.weather} data-mood={scene.mood}
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      style={{ aspectRatio: `${W} / ${H}` }}>
      {/* Back: sky and land. Middle: who and what is there. Front: weather, over everyone. */}
      <svg className="absolute inset-0" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        <Sky id={id} lit={lit} seed={seed} />
        <Effects effects={scene.effects} seed={seed} layer="back" />
        <Land place={scene.place} lit={lit} seed={seed} id={id} windy={scene.weather === "wind" || scene.weather === "storm"} hot={scene.weather === "hot"} />
      </svg>
      <Things scene={scene} seed={seed} characters={characters} castSize={castSize} />
      {/* The mood colours the light: a dark edge when tense, cooler and greyer when sad, a glow for magic. */}
      {scene.mood !== "calm" && <div className={`sc-mood sc-mood-${scene.mood}`} aria-hidden />}
      <svg className="pointer-events-none absolute inset-0" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        {/* Inside a home or a cave, the weather only shows through the window or the mouth. */}
        <Effects effects={scene.effects} seed={seed} layer="front" />
        {OPENINGS[scene.place] && <clipPath id={`${id}-open`}><path d={OPENINGS[scene.place]} /></clipPath>}
        {!NO_WEATHER.has(scene.place) && (
          <g clipPath={OPENINGS[scene.place] ? `url(#${id}-open)` : undefined}>
            <Weather id={id} weather={scene.weather} seed={seed} night={scene.time === "night"} few={small} />
          </g>
        )}
      </svg>
    </div>
  );
}
