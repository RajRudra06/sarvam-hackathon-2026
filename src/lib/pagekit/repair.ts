/**
 * Code-side fixes for a page kit, so the app doesn't depend on the model for structure.
 *
 * - repairPageKit runs on the raw JSON before validation: if "host" isn't one of the characters'
 *   names (the model sometimes writes a sentence there), it is set to the closest character.
 * - arrangeQuiz runs after validation: it places each right answer at a varied position, because
 *   models tend to put it in the same slot every time, which gives the answer away.
 */
import type { PageKit, QuizQuestion } from "./schema";

type Raw = Record<string, unknown>;
const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);

export function repairPageKit(raw: unknown): unknown {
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

export function arrangeQuiz(kit: PageKit): PageKit {
  const start = hash(kit.title + kit.quiz.map((q) => q.question).join("|"));
  let multiChoice = 0;
  const quiz = kit.quiz.map((question) => {
    if (question.kind === "truefalse" || question.options.length < 2) return question; // keep yes/no in its natural order
    return placeAnswer(question, start + multiChoice++);
  });
  return { ...kit, quiz };
}
