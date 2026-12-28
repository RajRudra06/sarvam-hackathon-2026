/**
 * Code-side fixes for a page kit, so the app doesn't depend on the model for structure.
 *
 * - repairPageKit runs on the raw JSON before validation: if "host" isn't one of the characters'
 *   names (the model sometimes writes a sentence there), it is set to the closest character; and a quiz
 *   question whose "kind" isn't one of ours (105B wrote a made-up kind twice in a row on the live crow
 *   page, 26 Dec, and the whole kit was refused) gets the nearest one.
 * - arrangeQuiz runs after validation: it places each right answer at a varied position, because
 *   models tend to put it in the same slot every time, which gives the answer away.
 * - crowSticker runs after validation: there is no crow emoji, so the model sometimes draws the crow as an
 *   eagle 🦅 (seen on the live site, 26 Dec). When the page is about a crow and exactly one character has a
 *   bird emoji, that character becomes the black bird 🐦‍⬛.
 */
import type { PageKit, QuizQuestion } from "./schema";
import { isEmoji, normalizeScene } from "@/lib/scene/spec";

type Raw = Record<string, unknown>;
const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);

const KINDS = new Set(["what", "who", "why", "order", "truefalse", "word", "picture"]);

/** The nearest quiz kind for one the model made up: yes/no shapes are "truefalse", anything else "what". */
function quizKind(kind: unknown, options: unknown): unknown {
  if (typeof kind !== "string") return kind;
  const k = kind.trim().toLowerCase().replace(/[^a-z]/g, "");
  if (KINDS.has(k)) return k;
  if (/true|false|yesno|yes|no/.test(k) || (Array.isArray(options) && options.length === 2)) return "truefalse";
  if (/picture|image|drawing|illustration/.test(k)) return "picture";
  if (/sequence|first|next|before|after/.test(k)) return "order";
  if (/vocab|meaning|word/.test(k)) return "word";
  if (/whom|whose|character/.test(k)) return "who";
  if (/how|because|reason/.test(k)) return "why";
  return "what";
}

/**
 * Each event's scene, made valid or dropped (the card then reads its scene from its own sentence), and a
 * "says" line that isn't text dropped: a kit is never refused for its pictures.
 */
function repairEvents(raw: Raw): Raw {
  if (!Array.isArray(raw.events)) return raw;
  const names = Array.isArray(raw.characters)
    ? raw.characters.filter(isObject).map((c) => c.name).filter((n): n is string => typeof n === "string" && n.trim() !== "")
    : [];
  const events = raw.events.map((e) => {
    if (!isObject(e)) return e;
    const { scene, says, ...rest } = e;
    const fixed = normalizeScene(scene, names);
    return {
      ...rest,
      ...(typeof says === "string" && says.trim() ? { says: says.trim() } : {}),
      ...(fixed ? { scene: fixed } : {}),
    };
  });
  return { ...raw, events };
}

export function repairPageKit(raw: unknown): unknown {
  if (isObject(raw)) raw = repairEvents(raw);
  if (isObject(raw) && Array.isArray(raw.quiz)) {
    raw = { ...raw, quiz: raw.quiz.map((q) => (isObject(q) ? { ...q, kind: quizKind(q.kind, q.options) } : q)) };
  }
  if (!isObject(raw) || !Array.isArray(raw.characters)) return raw;
  const names = raw.characters.filter(isObject).map((c) => c.name).filter((n): n is string => typeof n === "string" && n.trim() !== "");
  if (names.length === 0) return raw;
  const host = typeof raw.host === "string" ? raw.host.trim() : "";
  if (names.includes(host)) return raw;

  const lower = host.toLowerCase();
  const exact = names.find((n) => n.trim().toLowerCase() === lower);
  const mentioned = names.find((n) => lower.includes(n.trim().toLowerCase()));
  return { ...raw, host: exact ?? mentioned ?? names[0] };
}

/** Small stable hash, so the same kit always gets the same arrangement (repeatable tests, same quiz on reload). */
function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return h >>> 0;
}

function placeAnswer(question: QuizQuestion, target: number): QuizQuestion {
  const right = question.options[question.answer];
  const others = question.options.filter((_, i) => i !== question.answer);
  const slot = target % question.options.length;
  const options = [...others.slice(0, slot), right, ...others.slice(slot)];
  return { ...question, options, answer: slot };
}

/**
 * Keeps picture questions honest: with no picture, a "picture" question is an ordinary "what" one;
 * with a picture, at most one is kept (the rest become "what" too).
 */
export function pictureQuestions(kit: PageKit, picture?: string): PageKit {
  let kept = 0;
  const quiz = kit.quiz.map((q) => (q.kind === "picture" && (!picture || kept++ > 0) ? { ...q, kind: "what" as const } : q));
  return { ...kit, quiz };
}

export function arrangeQuiz(kit: PageKit): PageKit {
  const start = hash(kit.title + kit.quiz.map((q) => q.question).join("|"));
  let multiChoice = 0;
  const quiz = kit.quiz.map((question) => {
    if (question.kind === "truefalse" || question.options.length < 2) return question; // keep yes/no in its natural order
    return placeAnswer(question, start + multiChoice++);
  });
  return { ...kit, quiz };
}

const CROW_WORDS = /\bcrows?\b|कौआ|कौए|कौवा|कावळ|কাক|காகம்|காக்கை|కాకి|ಕಾಗೆ|കാക്ക|કાગડ|ਕਾਂ|କାଉ/i;
const BIRDS = new Set(["🦅", "🐦", "🕊", "🕊️", "🦜", "🐤", "🐥"]);
export const BLACK_BIRD = "🐦‍⬛";

/**
 * A card's first-person line in the wrong language is dropped rather than sent back for a retry (the card
 * then shows childText): a whole new kit for one line would cost far more than the line is worth.
 */
export function keepCardLines(kit: PageKit, inChildLanguage: (text: string) => boolean): PageKit {
  if (kit.events.every((e) => e.says === undefined || inChildLanguage(e.says))) return kit;
  return { ...kit, events: kit.events.map(({ says, ...e }) => (says !== undefined && inChildLanguage(says) ? { ...e, says } : e)) };
}

/**
 * A character or event "emoji" that is not an emoji (105B wrote " 母兔" for a mother rabbit, 28 Dec) would
 * show as stray letters. A character gets the host's sticker (a mother or a friend is usually the same
 * kind of animal), an event a sparkle.
 */
export function realEmoji(kit: PageKit): PageKit {
  if (kit.characters.every((c) => isEmoji(c.emoji)) && kit.events.every((e) => isEmoji(e.emoji))) return kit;
  const host = kit.characters.find((c) => c.name === kit.host);
  const stand = host && isEmoji(host.emoji) ? host.emoji.trim() : "🙂";
  return {
    ...kit,
    characters: kit.characters.map((c) => (isEmoji(c.emoji) ? c : { ...c, emoji: stand })),
    events: kit.events.map((e) => (isEmoji(e.emoji) ? e : { ...e, emoji: "✨" })),
  };
}

export function crowSticker(kit: PageKit, pages: string[]): PageKit {
  if (!CROW_WORDS.test(pages.join("\n"))) return kit;
  const birds = kit.characters.filter((c) => BIRDS.has(c.emoji.trim()));
  if (birds.length !== 1) return kit;
  const bird = birds[0];
  return { ...kit, characters: kit.characters.map((c) => (c === bird ? { ...c, emoji: BLACK_BIRD } : c)) };
}

/**
 * The hero a grown-up locked for a book hosts the page. 105B is told so; if it still picks another host
 * but did add the locked hero to characters, the locked hero hosts anyway.
 */
export function lockedHost(kit: PageKit, hero?: string): PageKit {
  if (!hero || kit.host === hero) return kit;
  const match = kit.characters.find((c) => c.name.trim() === hero.trim());
  return match ? { ...kit, host: match.name } : kit;
}
