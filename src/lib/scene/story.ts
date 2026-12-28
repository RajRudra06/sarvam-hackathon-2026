/**
 * One scene per story card. A kit made since 28 Dec carries a scene Sarvam 105B wrote for each event;
 * for an older kit (or an event whose scene was dropped as unreadable) the scene is read from the event's
 * own English sentence and emoji, with the place, time and weather carried over from the card before, so
 * a story that starts on a rainy night stays there until it says otherwise.
 */
import type { PageKit } from "@/lib/pagekit/schema";
import { isEmoji, readSentence, type Effect, type Mood, type Motion, type Scene, type SceneActor, type SceneProp, type Time, type Weather } from "./spec";

/** Emoji that say how a moment feels or what the weather is, rather than a thing to draw. */
const FEELINGS: Record<string, { mood?: Mood; weather?: Weather; time?: Time; effect?: Effect }> = {
  "🥵": { weather: "hot", mood: "sad" }, "☀️": { weather: "hot" }, "🌞": { weather: "hot" }, "🥶": { weather: "snow" }, "❄️": { weather: "snow" },
  "🌧️": { weather: "rain" }, "☔": { weather: "rain" }, "⛈️": { weather: "storm", mood: "tense" }, "🌩️": { weather: "storm", mood: "tense" },
  "🌬️": { weather: "wind" }, "💨": { weather: "wind" }, "🌫️": { weather: "fog" }, "☁️": { weather: "cloudy" },
  "🌙": { time: "night" }, "🌛": { time: "night" }, "🌜": { time: "night" }, "⭐": { time: "night" }, "🌟": { effect: "sparkles" }, "🌅": { time: "dawn" }, "🌄": { time: "dawn" }, "🌇": { time: "evening" },
  "😢": { mood: "sad" }, "😭": { mood: "sad" }, "😞": { mood: "sad" }, "😔": { mood: "sad" }, "😟": { mood: "sad" },
  "😨": { mood: "tense" }, "😱": { mood: "tense" }, "😰": { mood: "tense" }, "😠": { mood: "tense" }, "😡": { mood: "tense" },
  "😊": { mood: "happy" }, "😄": { mood: "happy" }, "😃": { mood: "happy" }, "🥳": { mood: "happy", effect: "sparkles" }, "🎉": { mood: "happy", effect: "sparkles" }, "😋": { mood: "happy" },
  "✨": { mood: "magic", effect: "sparkles" }, "🪄": { mood: "magic", effect: "sparkles" }, "🌈": { effect: "rainbow", mood: "happy" },
  "🤔": { mood: "calm" }, "💭": { mood: "calm" }, "💤": { mood: "calm" }, "😴": { mood: "calm" },
};

/** Small faces and hands: a feeling, never a thing standing in the scene. */
const FACE = /^[\u{1F600}-\u{1F64F}\u{1F910}-\u{1F92F}\u{1F970}-\u{1F97F}\u{1F44D}-\u{1F450}\u{1F914}]/u;

/** Story animals by their English word, so "the lion woke up" puts the lion in the scene. */
const ANIMALS: Record<string, RegExp> = {
  "🦁": /lion/, "🐯": /tiger/, "🐅": /tiger/, "🦊": /fox/, "🐺": /wolf/, "🐰": /rabbit|hare|bunny/, "🐇": /rabbit|hare|bunny/,
  "🐢": /tortoise|turtle/, "🐒": /monkey/, "🐵": /monkey/, "🐊": /crocodile/, "🐘": /elephant/, "🐭": /mouse|mice/, "🐁": /mouse|mice/,
  "🐱": /\bcat/, "🐈": /\bcat/, "🐶": /\bdog|puppy/, "🐕": /\bdog|puppy/, "🐜": /\bant/, "🕊️": /dove|pigeon/, "🐦‍⬛": /crow/, "🐦": /bird|sparrow|crow/,
  "🦌": /deer/, "🐻": /bear/, "🐐": /goat/, "🐄": /\bcow/, "🐮": /\bcow/, "🐸": /frog/, "🐍": /snake|serpent/, "🦉": /\bowl/,
  "🦚": /peacock/, "🐟": /fish/, "🐠": /fish/, "🦆": /duck/, "🐓": /rooster|hen/, "🐔": /hen|chicken/, "🐑": /sheep|lamb/, "🦜": /parrot/,
  "🐿️": /squirrel/, "🐼": /panda/, "🦒": /giraffe/, "🐫": /camel/, "🐪": /camel/, "🦅": /eagle/, "🐝": /\bbee/, "🦋": /butterfl/,
};

const EFFECT_WORDS: [RegExp, Effect][] = [
  [/\bmagic|\bspell|\bwish|\bfairy|\bglow/, "sparkles"], [/\bleaves|\bleaf|\bautumn/, "leaves"], [/\bflower|\bpetal|\bblossom/, "petals"],
  [/\bbird|\bflock/, "birds"], [/\bfirefl/, "fireflies"], [/\bbubble/, "bubbles"], [/\bdust/, "dust"], [/\bsplash|\bjump(ed|s)? into/, "splash"],
  [/\brainbow/, "rainbow"], [/\bbutterfl/, "butterflies"],
];

const PLURAL = /\b(pebbles|stones|stars|apples|mangoes|grapes|coins|seeds|flowers|drops|eggs|fish|leaves|sweets|laddoos|bananas)\b/;

function guess(event: PageKit["events"][number], kit: PageKit, before: Scene | undefined): Scene {
  const text = event.text.toLowerCase();
  const said = readSentence(text);
  const feeling = FEELINGS[event.emoji.replace(/\uFE0F/g, "")] ?? FEELINGS[event.emoji];
  const host = kit.characters.find((c) => c.name === kit.host) ?? kit.characters[0];

  // Who: the host always tells it (and is in it), plus anyone else the sentence or its emoji names.
  const others = kit.characters.filter((c) => c.name !== host.name && (c.emoji === event.emoji || ANIMALS[c.emoji]?.test(text)));
  const cast: SceneActor[] = [{ name: host.name, action: said.action ?? "idle", at: "left" }];
  others.slice(0, 2).forEach((c, i) => cast.push({ name: c.name, action: "idle", at: i === 0 ? "right" : "center" }));

  // What: the event's emoji, unless it is a character, a face or a feeling.
  const thing = isEmoji(event.emoji) && !feeling && !FACE.test(event.emoji) && !kit.characters.some((c) => c.emoji === event.emoji);
  const spot = cast.length > 1 ? "center" : "right";
  const props: SceneProp[] = [];
  const place = said.place ?? before?.place ?? "field";
  // Things from the card before stay where they were while the story stays in one place (the pot is
  // still there when the pebbles go in).
  if (before && before.place === place) props.push(...before.props.filter((p) => p.motion === "still").slice(0, 2));
  if (thing && !props.some((p) => p.emoji === event.emoji)) {
    const motion: Motion = said.motion && said.motion !== "sway" ? said.motion : "still";
    props.push({ emoji: event.emoji, motion, at: spot, size: motion === "drop" || motion === "fall" ? "small" : "big", count: PLURAL.test(text) ? 3 : 1 });
  }

  const effects = new Set<Effect>();
  for (const [re, e] of EFFECT_WORDS) if (re.test(text)) effects.add(e);
  if (feeling?.effect) effects.add(feeling.effect);

  return {
    place,
    time: said.time ?? feeling?.time ?? before?.time ?? "day",
    weather: said.weather ?? feeling?.weather ?? before?.weather ?? "clear",
    mood: said.mood ?? feeling?.mood ?? "calm",
    cast,
    props: props.slice(-4),
    effects: [...effects].slice(0, 3),
  };
}

/** The scene of every card, in order. */
export function storyScenes(kit: PageKit): Scene[] {
  const scenes: Scene[] = [];
  kit.events.forEach((event, i) => {
    scenes.push(event.scene ?? guess(event, kit, scenes[i - 1]));
  });
  return scenes;
}
