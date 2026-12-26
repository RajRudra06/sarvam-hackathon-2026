import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { languageIssues, pageKitSchemaFor, scriptShare, guessLanguage } from "@/lib/pagekit/language-check";
import { PageKitSchema, type PageKit } from "@/lib/pagekit/schema";
import { buildPageKitMessages } from "@/lib/pagekit/prompt";

const hindiKit = (): PageKit => PageKitSchema.parse(JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8")));

describe("scriptShare", () => {
  it("measures letters only, ignoring spaces, digits and punctuation", () => {
    expect(scriptShare("कौआ 123!", /[\u0900-\u097F]/)).toBe(1);
    expect(scriptShare("कौआ crow", /[\u0900-\u097F]/)).toBeCloseTo(3 / 7);
    expect(scriptShare("", /[a-z]/)).toBe(0);
  });
});

describe("languageIssues", () => {
  it("passes the reference Hindi kit for a Hindi child", () => {
    expect(languageIssues(hindiKit(), "hi-IN")).toEqual([]);
  });

  it("allows English school words inside child-language text", () => {
    const kit = { ...hindiKit(), greeting: "Hello दोस्त! आज हम school वाली कहानी पढ़ेंगे।" };
    expect(languageIssues(kit, "hi-IN")).toEqual([]);
  });

  it("flags the drift seen live: a Hindi page for a Tamil child left childText and meanings in Hindi", () => {
    const issues = languageIssues(hindiKit(), "ta-IN");
    const fields = issues.map((i) => i.field);
    expect(fields).toContain("events[].childText");
    expect(fields).toContain("hardWords[].meaning");
    expect(fields).toContain("greeting");
    expect(issues.find((i) => i.field === "events[].childText")!.message).toBe("must be written in Tamil (Tamil script); 4 of 4 are not");
    expect(fields).not.toContain("events[].text"); // the English fields were fine
  });

  it("flags English fields written in an Indian script", () => {
    const kit = hindiKit();
    kit.events[1] = { ...kit.events[1], askBack: "कौए ने क्या देखा?" };
    expect(languageIssues(kit, "hi-IN")).toEqual([{ field: "events[].askBack", message: "must be written in English; 1 of 4 are not" }]);
  });

  it("needs each parent question in the home language too (a parent who can't read English)", () => {
    const missing = hindiKit();
    missing.events[0] = { ...missing.events[0], askBackHome: undefined };
    expect(languageIssues(missing, "hi-IN")).toEqual([{ field: "events[].askBackHome", message: "must be written in Hindi (Devanagari script); 1 of 4 are not" }]);
    const english = hindiKit();
    english.events[2] = { ...english.events[2], askBackHome: "What did the crow put in the pot?" };
    expect(languageIssues(english, "hi-IN").map((i) => i.field)).toEqual(["events[].askBackHome"]);
  });

  it("needs the explanation (meaning) and the child's questions in the child's language", () => {
    const kit = { ...hindiKit(), meaning: undefined, wonder: [{ q: "Why did you not break the pot?", a: "घड़ा तोड़ता तो पानी बह जाता।" }] };
    expect(languageIssues(kit, "hi-IN").map((i) => i.field)).toEqual(["meaning", "wonder"]);
  });

  it("still loads a kit saved before parent questions were translated", () => {
    const old = JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8"));
    for (const e of old.events) delete e.askBackHome;
    delete old.meaning;
    delete old.wonder;
    expect(PageKitSchema.safeParse(old).success).toBe(true);
  });

  it("checks an English-speaking child's fields for Latin letters", () => {
    expect(languageIssues(hindiKit(), "en-IN").map((i) => i.field)).toContain("explanation");
  });

  it("is enforced by the per-language schema", () => {
    expect(pageKitSchemaFor("hi-IN").safeParse(hindiKit()).success).toBe(true);
    expect(pageKitSchemaFor("ta-IN").safeParse(hindiKit()).success).toBe(false);
  });
});

describe("page kit prompt language labels", () => {
  const [system, user] = buildPageKitMessages({ pages: ["जंगल में एक शेर रहता था।"], childLanguage: "ta-IN", childAge: 8, bookLanguage: "hi-IN" });
  it("labels each field's language in the shape", () => {
    expect(system.content).toMatch(/"childText": "<the same event, in Tamil>"/);
    expect(system.content).toMatch(/"text": "<ENGLISH/);
  });
  it("ends the user message with a reminder naming both languages", () => {
    expect(user.content.trim().endsWith("Reply with only the JSON object.")).toBe(true);
    expect(user.content).toMatch(/the page is in Hindi, but write every child-facing field in Tamil/);
  });
});

describe("guessLanguage: a page whose script wasn't given", () => {
  it("goes by the script with the most letters, and Devanagari by the child's language", () => {
    expect(guessLanguage("এক কাক খুব তৃষ্ণার্ত ছিল।", "hi-IN")).toBe("bn-IN");
    expect(guessLanguage("एक कौआ प्यासा था।", "mr-IN")).toBe("mr-IN");
    expect(guessLanguage("एक कौआ प्यासा था।", "ta-IN")).toBe("hi-IN");
    expect(guessLanguage("A crow was thirsty.", "hi-IN")).toBe("en-IN");
  });
});
