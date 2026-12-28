/**
 * A story card's scene: what the picture behind one "what happened" card shows.
 *
 * Sarvam 105B writes one per event, in the same call as the rest of the page kit (src/lib/pagekit/prompt.ts),
 * from the story itself: where it happens, when, the weather, the feeling, who is there doing what, and
 * the things in it. The app draws it (src/components/scene/), so a scene is never one of a few fixed
 * pictures: a storm at night over a village, a hot noon in a field with a pot in it, and the same forest
 * at dawn are all different, and the details (trees, clouds, stars, hills) are laid out from the card's
 * own text, so two cards in the same place still differ.
 *
 * Everything here is English keywords, never shown to the child. normalizeScene turns whatever the model
 * wrote into a valid scene (synonyms, clamps), or nothing; a scene can never make a page kit fail.
 */
import { z } from "zod";

export const PLACES = [
  "forest", "jungle", "village", "city", "market", "road", "home", "school", "palace", "temple", "cave",
  "field", "farm", "garden", "river", "pond", "well", "sea", "beach", "underwater", "desert", "mountain",
  "snowland", "sky", "space",
] as const;
export const TIMES = ["dawn", "day", "evening", "night"] as const;
export const WEATHERS = ["clear", "cloudy", "rain", "storm", "snow", "wind", "fog", "hot"] as const;
export const MOODS = ["calm", "happy", "tense", "sad", "magic"] as const;
/** How a thing in the scene moves. */
export const MOTIONS = ["still", "bob", "sway", "drop", "fall", "rise", "fly", "run", "grow", "shake", "spin", "bounce", "float"] as const;
/** What a character in the scene is doing. */
export const ACTIONS = ["idle", "walk", "run", "fly", "jump", "swim", "sleep", "think", "happy", "sad", "talk", "look"] as const;
export const SPOTS = ["left", "center", "right", "sky", "far"] as const;
export const SIZES = ["small", "medium", "big"] as const;
/** Small things moving through the whole scene. */
export const EFFECTS = ["sparkles", "leaves", "petals", "birds", "fireflies", "bubbles", "dust", "splash", "rainbow", "butterflies"] as const;

export type Place = (typeof PLACES)[number];
export type Time = (typeof TIMES)[number];
export type Weather = (typeof WEATHERS)[number];
export type Mood = (typeof MOODS)[number];
export type Motion = (typeof MOTIONS)[number];
export type Action = (typeof ACTIONS)[number];
export type Spot = (typeof SPOTS)[number];
export type Effect = (typeof EFFECTS)[number];

const HEX = /^#[0-9a-f]{6}$/i;

export const ScenePropSchema = z.object({
  emoji: z.string().min(1).max(16),
  motion: z.enum(MOTIONS),
  at: z.enum(SPOTS),
  size: z.enum(SIZES),
  /** Several of the same thing (pebbles, raindrops on a leaf, stars): 1 to 5. */
  count: z.number().int().min(1).max(5),
});

export const SceneActorSchema = z.object({
  /** One of the page kit's characters[].name. */
  name: z.string().min(1),
  action: z.enum(ACTIONS),
  at: z.enum(["left", "center", "right"]),
});

export const SceneSchema = z.object({
  place: z.enum(PLACES),
  time: z.enum(TIMES),
  weather: z.enum(WEATHERS),
  mood: z.enum(MOODS),
  /** Who is in this moment of the story, and what they are doing. */
  cast: z.array(SceneActorSchema).max(3),
  /** The things this moment is about: the pot, the pebbles, the grapes. */
  props: z.array(ScenePropSchema).max(4),
  effects: z.array(z.enum(EFFECTS)).max(3),
  /** An unusual sky the story asks for (a pink sunset, a green magic sky): top and bottom colour. */
  sky: z.tuple([z.string().regex(HEX), z.string().regex(HEX)]).optional(),
});

export type SceneProp = z.infer<typeof ScenePropSchema>;
export type SceneActor = z.infer<typeof SceneActorSchema>;
export type Scene = z.infer<typeof SceneSchema>;

// ---------- Reading what the model wrote ----------

const key = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ") : "");

/**
 * Words for each place, checked in order (the first match wins). Each word must start a word ("garden" is
 * not a "den", "away" is not a "way"), so the same lists read a whole sentence as well as the model's
 * one-word answers.
 */
const startsWord = <T>(list: [RegExp, T][]): [RegExp, T][] => list.map(([re, v]) => [new RegExp(`\\b(?:${re.source})`), v]);

const PLACE_WORDS: [RegExp, Place][] = startsWord([
  [/under ?water|under the sea|ocean floor|seabed|coral/, "underwater"],
  [/outer space|space|planet|galaxy|stars? sky|moon surface/, "space"],
  [/snow|ice|arctic|polar|winter land|glacier/, "snowland"],
  [/pond|lake|pool|puddle|lotus/, "pond"],
  [/beach|shore|seaside|coast|sand bank/, "beach"],
  [/sea|ocean|boat|ship|waves/, "sea"],
  [/river|stream|canal|bank|bridge/, "river"],
  [/(?:a|the|into|in|of|from|old|deep|village) well\b/, "well"],
  [/jungle|rainforest/, "jungle"],
  [/forest|wood|tree|grove/, "forest"],
  [/desert|sand|dune|camel/, "desert"],
  [/mountain|hill|cliff|peak|valley|rock/, "mountain"],
  [/cave|den|burrow|hole|tunnel/, "cave"],
  [/temple|shrine|church|mosque|gurudwara/, "temple"],
  [/palace|castle|fort|court|king|throne/, "palace"],
  [/school|class|teacher/, "school"],
  [/market|bazaar|shop|fair|mela|store/, "market"],
  [/city|town|street|building/, "city"],
  [/road|path|lane|track|way/, "road"],
  [/home|house|room|kitchen|hut|inside|bed|nest/, "home"],
  [/garden|park|orchard|flower/, "garden"],
  [/farm|barn|cowshed|stable/, "farm"],
  [/field|meadow|grass|crop|paddy|plain/, "field"],
  [/village|gaon|courtyard/, "village"],
  [/sky|air|cloud|flying/, "sky"],
]);

const TIME_WORDS: [RegExp, Time][] = startsWord([
  [/night|midnight|dark|moon/, "night"],
  [/evening|dusk|sunset|twilight/, "evening"],
  [/dawn|sunrise|early morning|daybreak/, "dawn"],
  [/day|morning|noon|afternoon|sun/, "day"],
]);

const WEATHER_WORDS: [RegExp, Weather][] = startsWord([
  [/storm|thunder|lightning|heavy rain|downpour|cyclone|monsoon storm/, "storm"],
  [/rain(?!bow)|drizzle|shower|monsoon|wet/, "rain"],
  [/snow|blizzard|frost|hail/, "snow"],
  [/wind|breeze|gust|blow|blew|tornado/, "wind"],
  [/fog|mist|haze|smoke/, "fog"],
  [/hot|heat|summer|drought|scorch|thirst|dry/, "hot"],
  [/cloud|overcast|grey|gray/, "cloudy"],
  [/clear|sunny|fine|calm|bright/, "clear"],
]);

const MOOD_WORDS: [RegExp, Mood][] = startsWord([
  [/magic|wonder|dream|fairy|enchant|mystic/, "magic"],
  [/tense|scared|fear|danger|worry|anxious|scary|angry|trouble|exciting/, "tense"],
  [/sad|lonely|tired|hungry|thirsty|cry|upset|gloomy/, "sad"],
  [/happy|joy|glad|cheer|fun|proud|excited|celebrat/, "happy"],
  [/calm|peace|quiet|gentle|neutral|curious/, "calm"],
]);

const MOTION_WORDS: [RegExp, Motion][] = startsWord([
  [/drop|dropping|put in|into/, "drop"], [/fall|falling|tumble/, "fall"], [/rise|rising|up|climb/, "rise"],
  [/fly|flying|soar/, "fly"], [/run|race|roll/, "run"], [/grow|bigger|swell/, "grow"], [/shake|shiver|tremble/, "shake"],
  [/spin|turn|twirl/, "spin"], [/bounce|hop/, "bounce"], [/float|drift|swim/, "float"], [/sway|wave|blow/, "sway"],
  [/bob|wobble/, "bob"],
]);

const ACTION_WORDS: [RegExp, Action][] = startsWord([
  [/sleep|rest|nap/, "sleep"], [/swim/, "swim"], [/\bfl(y|ies|ying|ew)\b/, "fly"], [/\brun|chas|rush|race|flee/, "run"],
  [/jump|hop|leap/, "jump"], [/walk|\bgo|\bcom(e|ing)\b|search|wander/, "walk"], [/think|plan|wonder|idea/, "think"],
  [/happy|smil|laugh|danc|celebrat|drink/, "happy"], [/\bsad|cry|tired|thirst|hungry/, "sad"],
  [/talk|\bsa(y|ys|id)\b|\bask|\btell|\bcall|\bsing|speak/, "talk"], [/look|\bsee|\bsaw\b|watch|spot|\bf(i|ou)nd|notice/, "look"],
]);

/** The first of `words` found in a sentence, or undefined. */
function find<T>(text: string, words: [RegExp, T][]): T | undefined {
  for (const [re, value] of words) if (re.test(text)) return value;
  return undefined;
}

/**
 * What one plain English sentence of the story says about its scene, for kits made before 105B wrote
 * scenes: "The crow dropped pebbles into the pitcher on a hot day" gives weather hot, time day, motion drop.
 * Only what the sentence names; the caller carries the rest over from the card before.
 */
export function readSentence(text: string): { place?: Place; time?: Time; weather?: Weather; mood?: Mood; action?: Action; motion?: Motion } {
  const k = key(text);
  return {
    place: find(k, PLACE_WORDS), time: find(k, TIME_WORDS), weather: find(k, WEATHER_WORDS),
    mood: find(k, MOOD_WORDS), action: find(k, ACTION_WORDS), motion: find(k, MOTION_WORDS),
  };
}

function pick<T extends string>(raw: unknown, allowed: readonly T[], words: [RegExp, T][], fallback: T): T {
  const k = key(raw);
  if ((allowed as readonly string[]).includes(k)) return k as T;
  for (const [re, value] of words) if (re.test(k)) return value;
  return fallback;
}

function pickExact<T extends string>(raw: unknown, allowed: readonly T[], fallback: T): T {
  const k = key(raw);
  return (allowed as readonly string[]).includes(k) ? (k as T) : fallback;
}

/** Something drawn as one emoji (a letter or a word is not). */
const PICTOGRAPH = /\p{Extended_Pictographic}/u;
export const isEmoji = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0 && v.trim().length <= 16 && PICTOGRAPH.test(v);

function prop(raw: unknown): SceneProp | null {
  const r = typeof raw === "string" ? { emoji: raw } : raw;
  if (typeof r !== "object" || r === null) return null;
  const o = r as Record<string, unknown>;
  if (!isEmoji(o.emoji)) return null;
  const count = typeof o.count === "number" && Number.isFinite(o.count) ? Math.round(o.count) : 1;
  return {
    emoji: o.emoji.trim(),
    motion: pick(o.motion, MOTIONS, MOTION_WORDS, "bob"),
    at: pickExact(o.at, SPOTS, "center"),
    size: pickExact(o.size, SIZES, "medium"),
    count: Math.min(5, Math.max(1, count)),
  };
}

/** The character the model meant: the exact name, then one the name is part of (or that is part of it). */
function castName(raw: unknown, names: string[]): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const k = raw.trim().toLowerCase();
  return names.find((n) => n.trim().toLowerCase() === k)
    ?? names.find((n) => { const m = n.trim().toLowerCase(); return m.length > 1 && (k.includes(m) || m.includes(k)); })
    ?? null;
}

function actor(raw: unknown, names: string[]): SceneActor | null {
  const r = typeof raw === "string" ? { name: raw } : raw;
  if (typeof r !== "object" || r === null) return null;
  const o = r as Record<string, unknown>;
  const name = castName(o.name, names);
  if (!name) return null;
  return { name, action: pick(o.action, ACTIONS, ACTION_WORDS, "idle"), at: pickExact(o.at, ["left", "center", "right"] as const, "left") };
}

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === undefined || v === null || v === "" ? [] : [v]);

/**
 * Whatever the model wrote for one event's scene, as a valid scene (or undefined when there is nothing
 * to go on). `names` are the page kit's characters, so the cast only holds people who are in the story.
 */
export function normalizeScene(raw: unknown, names: string[]): Scene | undefined {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return undefined;
  const o = raw as Record<string, unknown>;
  if (o.place === undefined && o.time === undefined && o.weather === undefined && o.props === undefined && o.cast === undefined) return undefined;
  const weather = pick(o.weather, WEATHERS, WEATHER_WORDS, "clear");
  const cast: SceneActor[] = [];
  for (const a of list(o.cast)) {
    const one = actor(a, names);
    if (one && !cast.some((c) => c.name === one.name)) cast.push(one);
  }
  const props = list(o.props).map(prop).filter((p): p is SceneProp => p !== null).slice(0, 4);
  const effects = [...new Set(list(o.effects).map((e) => key(e)).filter((e): e is Effect => (EFFECTS as readonly string[]).includes(e)))].slice(0, 3);
  const sky = Array.isArray(o.sky) && o.sky.length === 2 && o.sky.every((c) => typeof c === "string" && HEX.test(c.trim()))
    ? ([String(o.sky[0]).trim(), String(o.sky[1]).trim()] as [string, string])
    : undefined;
  return {
    place: pick(o.place, PLACES, PLACE_WORDS, "field"),
    // A storm darkens the sky whatever the hour; the time still decides sun or moon behind it.
    time: pick(o.time, TIMES, TIME_WORDS, "day"),
    weather,
    mood: pick(o.mood, MOODS, MOOD_WORDS, "calm"),
    cast: cast.slice(0, 3),
    props,
    effects,
    ...(sky ? { sky } : {}),
  };
}
