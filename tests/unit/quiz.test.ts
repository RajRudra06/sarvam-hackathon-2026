import { describe, expect, it } from "vitest";
import { questionsFor } from "@/lib/quiz";
import type { QuizQuestion } from "@/lib/pagekit/schema";

const q = (id: string, level: "easy" | "tricky", kind: QuizQuestion["kind"] = "what"): QuizQuestion => ({ id, kind, level, question: id, options: ["a", "b"], answer: 0 });

describe("questionsFor", () => {
  it("gives only the chosen level when there are at least 3", () => {
    const quiz = [q("e1", "easy"), q("t1", "tricky"), q("e2", "easy"), q("e3", "easy")];
    expect(questionsFor(quiz, "easy").map((x) => x.id)).toEqual(["e1", "e2", "e3"]);
  });
  it("tops up to 3 with the other level, chosen level first", () => {
    const quiz = [q("e1", "easy"), q("e2", "easy"), q("e3", "easy"), q("t1", "tricky")];
    expect(questionsFor(quiz, "tricky").map((x) => x.id)).toEqual(["t1", "e1", "e2"]);
  });
  it("asks the picture question at both levels, in its place, and never twice", () => {
    const quiz = [q("e1", "easy"), q("p1", "easy", "picture"), q("t1", "tricky"), q("e2", "easy"), q("t2", "tricky")];
    expect(questionsFor(quiz, "easy").map((x) => x.id)).toEqual(["e1", "p1", "e2"]);
    expect(questionsFor(quiz, "tricky").map((x) => x.id)).toEqual(["p1", "t1", "t2"]);
    const few = [q("p1", "easy", "picture"), q("t1", "tricky"), q("e1", "easy")];
    expect(questionsFor(few, "tricky").map((x) => x.id)).toEqual(["p1", "t1", "e1"]);
  });
});
