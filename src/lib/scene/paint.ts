/**
 * How a scene is lit: the sky's colours, how bright the land is, where the sun or moon sits, how many
 * stars and clouds there are. Pure functions of the scene, so the same card always looks the same, and
 * every number here can be tested without a browser.
 *
 * Scenes are drawn in a 400 × 240 box (src/components/scene/), the ground starting near y = 150.
 */
import type { Scene, Time, Weather } from "./spec";

export const W = 400;
export const H = 240;
/** Where the land meets the sky, before a place shapes it. */
export const HORIZON = 150;

/** A small, stable hash (FNV-1a), so a card's own text seeds its details. */
export function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return h >>> 0;
}

/** A seeded random number generator (mulberry32): the same seed gives the same trees, clouds and stars. */
export function rng(seed: string | number): () => number {
  let a = typeof seed === "number" ? seed >>> 0 : hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Two decimals: the server and the browser must print exactly the same numbers into the SVG. */
export const r2 = (n: number) => Math.round(n * 100) / 100;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (rgb: number[]) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;

/** `a` moved `t` of the way to `b` (0 = a, 1 = b). */
export function mix(a: string, b: string, t: number): string {
  const x = hex(a);
  const y = hex(b);
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
}

/** Sky colours, top and bottom, for each time on a clear day, then how weather changes them. */
const CLEAR: Record<Time, [string, string]> = {
  dawn: ["#7f8fd6", "#ffc59e"],
  day: ["#5fb8f5", "#cdeeff"],
  evening: ["#40307a", "#ff8f5c"],
  night: ["#090d2b", "#28306b"],
};

const WEATHER_SKY: Partial<Record<Weather, Record<Time, [string, string]>>> = {
  cloudy: { dawn: ["#8b90b0", "#e0c3b0"], day: ["#93a9c0", "#dbe5ee"], evening: ["#4b3f6e", "#c98b74"], night: ["#111729", "#2d3552"] },
  rain: { dawn: ["#5f6b88", "#a9a3b0"], day: ["#66788f", "#aebccb"], evening: ["#352f4f", "#7d6575"], night: ["#0b1020", "#222c45"] },
  storm: { dawn: ["#353a52", "#6c6a7d"], day: ["#384256", "#6d798c"], evening: ["#221d33", "#4f4459"], night: ["#05070f", "#161d31"] },
  snow: { dawn: ["#a9b3d6", "#f3dccd"], day: ["#bdcde0", "#f2f6fb"], evening: ["#5d5682", "#d8a9a0"], night: ["#18213d", "#3d4a6b"] },
  fog: { dawn: ["#b9b8c8", "#ecdcd2"], day: ["#c3c9d1", "#eceef0"], evening: ["#776e86", "#cfa99a"], night: ["#1d2233", "#3b4255"] },
  hot: { dawn: ["#f2a679", "#ffe0a8"], day: ["#f7c86a", "#fff3c8"], evening: ["#a8402c", "#ffb04a"], night: ["#1a1030", "#4a2c4c"] },
};

/** Under the sea the "sky" is the water above; in space it is black, whatever the hour. */
const UNDERWATER: Record<Time, [string, string]> = { dawn: ["#3f8fcf", "#0d4f86"], day: ["#2f9be0", "#0b4f8a"], evening: ["#3a5f9a", "#0b2f5e"], night: ["#0b2848", "#03121f"] };
const SPACE: [string, string] = ["#04051a", "#1d1444"];
/** Places with no weather of their own. */
export const NO_WEATHER = new Set(["underwater", "space"]);

/** How bright the land is: 1 in clear daylight. */
const TIME_LIGHT: Record<Time, number> = { dawn: 0.82, day: 1, evening: 0.68, night: 0.38 };
const WEATHER_LIGHT: Record<Weather, number> = { clear: 1, wind: 1, hot: 1, cloudy: 0.9, fog: 0.92, snow: 0.96, rain: 0.78, storm: 0.6 };
/** The colour the land leans towards as the light goes: a night blue, a dusk purple, a dawn peach. */
const TIME_TINT: Record<Time, string> = { dawn: "#e08a7a", day: "#2a3060", evening: "#4a2350", night: "#0d1233" };

export interface Body {
  x: number;
  y: number;
  r: number;
  color: string;
  /** 0 hidden behind cloud, 1 clear. */
  opacity: number;
}

export interface Lighting {
  sky: [string, string];
  /** 0 (dark) to 1 (full daylight). */
  light: number;
  tint: string;
  sun?: Body;
  moon?: Body;
  stars: number;
  clouds: { count: number; color: string; speed: number };
  /** The land's colour for a base colour, in this light. */
  shade: (base: string) => string;
}

export function lighting(scene: Pick<Scene, "time" | "weather" | "sky" | "place">): Lighting {
  const { time, weather } = scene;
  const under = scene.place === "underwater";
  const space = scene.place === "space";
  const sky = scene.sky ?? (under ? UNDERWATER[time] : space ? SPACE : WEATHER_SKY[weather]?.[time] ?? CLEAR[time]);
  const light = under ? (time === "night" ? 0.45 : 0.85) : space ? 0.7 : Math.min(1, TIME_LIGHT[time] * WEATHER_LIGHT[weather]);
  const tint = under ? "#0b3a66" : space ? "#1d1444" : weather === "storm" ? "#141a2c" : TIME_TINT[time];
  const shade = (base: string) => mix(base, tint, (1 - light) * 0.85);

  const hidden = weather === "rain" || weather === "storm" || weather === "fog" || weather === "snow";
  const veiled = weather === "cloudy";
  const opacity = hidden ? 0.18 : veiled ? 0.55 : 1;
  let sun: Body | undefined;
  let moon: Body | undefined;
  if (under || space) { /* no sun or moon: light comes from above the water, or from far stars */ }
  else if (time === "night") moon = { x: 312, y: 48, r: 15, color: "#fdf3cf", opacity: hidden ? 0.25 : veiled ? 0.6 : 1 };
  else if (time === "dawn") sun = { x: 74, y: 138, r: 20, color: "#ffb27a", opacity };
  else if (time === "evening") sun = { x: 330, y: 132, r: 22, color: "#ff7446", opacity };
  else sun = { x: 318, y: 44, r: weather === "hot" ? 24 : 18, color: weather === "hot" ? "#fff0a0" : "#fff6c9", opacity };

  const starry = time === "night" && !hidden ? (veiled ? 18 : 42) : time === "dawn" && !hidden ? 6 : 0;
  const stars = scene.place === "space" ? 90 : starry;

  const cloudCount: Record<Weather, number> = { clear: 2, wind: 3, hot: 0, cloudy: 5, fog: 2, snow: 4, rain: 6, storm: 7 };
  const cloudBase: Record<Weather, string> = { clear: "#ffffff", wind: "#ffffff", hot: "#fff8e8", cloudy: "#e4e8ef", fog: "#f0f2f5", snow: "#eef2f8", rain: "#9aa4b5", storm: "#4a5266" };
  const nightCloud = time === "night" ? 0.7 : time === "evening" ? 0.35 : 0;
  return {
    sky,
    light,
    tint,
    sun,
    moon,
    stars,
    clouds: { count: scene.place === "space" || scene.place === "underwater" ? 0 : cloudCount[weather], color: mix(cloudBase[weather], "#1a1f3a", nightCloud), speed: weather === "wind" || weather === "storm" ? 2.6 : 1 },
    shade,
  };
}
