import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { arrangeQuiz, repairPageKit } from "@/lib/pagekit/repair";
import { PageKitSchema, type PageKit, type QuizQuestion } from "@/lib/pagekit/schema";

const crow = (): PageKit => PageKitSchema.parse(JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8")));
const withHost = (host: unknown) => ({ ...crow(), characters: [{ name: "Crow", emoji: "🐦", role: "r" }, { name: "Farmer", emoji: "👨‍🌾", role: "r" }], host });

describe("repairPageKit (before validation)", () => {
  it("leaves a correct host alone", () => {
    expect((repairPageKit(withHost("Farmer")) as PageKit).host).toBe("Farmer");
  });
  it("fixes the case of a host name", () => {
    expect((repairPageKit(withHost("  farmer ")) as PageKit).host).toBe("Farmer");
  });
  it("picks the character a sentence-shaped host mentions", () => {
    expect((repairPageKit(withHost("The farmer tells this story")) as PageKit).host).toBe("Farmer");
  });
  it("falls back to the first character when the host names nobody", () => {
    expect((repairPageKit(withHost("मी एक कावळा आहे")) as PageKit).host).toBe("Crow");
    expect((repairPageKit(withHost(undefined)) as PageKit).host).toBe("Crow");
  });
  it("passes through input it cannot make sense of, for validation to reject", () => {
    expect(repairPageKit("not an object")).toBe("not an object");
    expect(repairPageKit({ host: "x" })).toEqual({ host: "x" });
  });
});

describe("arrangeQuiz (after validation)", () => {
  const q = (id: string, kind: QuizQuestion["kind"], options: string[], answer: number): QuizQuestion => ({ id, kind, level: "easy", question: `question ${id}`, options, answer });
  const kitWith = (quiz: QuizQuestion[]): PageKit => ({ ...crow(), quiz });

  it("keeps every right answer's text and every option", () => {
    const quiz = [q("q1", "what", ["water", "food", "a house"], 0), q("q2", "who", ["crow", "dog", "cat"], 0), q("q3", "why", ["a", "b", "c"], 0), q("q4", "order", ["x", "y", "z"], 0)];
    const arranged = arrangeQuiz(kitWith(quiz)).quiz;
    arranged.forEach((a, i) => {
      expect(a.options[a.answer]).toBe(quiz[i].options[quiz[i].answer]);
      expect([...a.options].sort()).toEqual([...quiz[i].options].sort());
    });
  });

  it("puts the right answer in more than one position across the quiz", () => {
    const quiz = ["q1", "q2", "q3", "q4"].map((id) => q(id, "what", ["right", "wrong 1", "wrong 2"], 0));
    expect(new Set(arrangeQuiz(kitWith(quiz)).quiz.map((x) => x.answer)).size).toBeGreaterThan(1);
  });

  it("leaves true/false questions in their natural order", () => {
    const tf = q("q1", "truefalse", ["हो", "नाही"], 1);
    expect(arrangeQuiz(kitWith([tf, q("q2", "what", ["a", "b", "c"], 0), q("q3", "what", ["a", "b", "c"], 0)])).quiz[0]).toEqual(tf);
  });

  it("gives the same arrangement every time for the same kit", () => {
    const kit = kitWith(["q1", "q2", "q3"].map((id) => q(id, "what", ["r", "w1", "w2"], 0)));
    expect(arrangeQuiz(kit)).toEqual(arrangeQuiz(kit));
  });

  it("still passes the schema", () => {
    expect(PageKitSchema.safeParse(arrangeQuiz(crow())).success).toBe(true);
  });
});
