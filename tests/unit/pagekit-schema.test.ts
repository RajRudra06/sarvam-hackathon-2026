import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PageKitSchema, type PageKit } from "@/lib/pagekit/schema";

const crow: PageKit = JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8"));
const clone = (): PageKit => structuredClone(crow);

function issues(kit: unknown): string[] {
  const result = PageKitSchema.safeParse(kit);
  return result.success ? [] : result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
}

describe("page kit format", () => {
  it("accepts the reference crow kit", () => {
    expect(issues(crow)).toEqual([]);
  });

  it("rejects a quiz answer that points past the options", () => {
    const kit = clone();
    kit.quiz[0].answer = 3;
    expect(issues(kit).join("\n")).toMatch(/quiz\.0\.answer: answer 3 points past the 3 options/);
  });

  it("rejects a host who is not one of the characters", () => {
    const kit = clone();
    kit.host = "Fox";
    expect(issues(kit).join("\n")).toMatch(/host/);
  });

  it("rejects duplicate event ids", () => {
    const kit = clone();
    kit.events[1].id = "e1";
    expect(issues(kit).join("\n")).toMatch(/unique/);
  });

  it("rejects a page with fewer than 2 events or fewer than 3 quiz questions", () => {
    const kit = clone();
    kit.events = kit.events.slice(0, 1);
    kit.quiz = kit.quiz.slice(0, 2);
    const found = issues(kit).join("\n");
    expect(found).toMatch(/events/);
    expect(found).toMatch(/quiz/);
  });

  it("rejects an unknown quiz kind", () => {
    const kit = clone() as unknown as { quiz: { kind: string }[] };
    kit.quiz[0].kind = "essay";
    expect(issues(kit).length).toBeGreaterThan(0);
  });
});
