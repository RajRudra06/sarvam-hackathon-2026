import type { QuizQuestion } from "@/lib/pagekit/schema";

export type QuizLevel = "easy" | "tricky";

/**
 * Questions for the chosen level; if the kit has fewer than 3 at that level, others fill in. The picture
 * question (if any) is asked at both levels: looking at the picture is part of reading a picture book.
 */
export function questionsFor(quiz: QuizQuestion[], level: QuizLevel): QuizQuestion[] {
  const chosen = quiz.filter((q) => q.level === level || q.kind === "picture");
  return chosen.length >= 3 ? chosen : [...chosen, ...quiz.filter((q) => !chosen.includes(q))].slice(0, Math.max(3, chosen.length));
}
