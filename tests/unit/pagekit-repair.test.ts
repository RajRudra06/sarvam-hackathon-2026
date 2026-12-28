import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { arrangeQuiz, BLACK_BIRD, crowSticker, keepCardLines, lockedHost, pictureQuestions, realEmoji, repairPageKit } from "@/lib/pagekit/repair";
import { inChildLanguage } from "@/lib/pagekit/language-check";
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

describe("repairPageKit: quiz kinds the model made up", () => {
  const withKinds = (...kinds: [string, number][]) => ({ ...crow(), quiz: kinds.map(([kind, n], i) => ({ id: `q${i}`, kind, level: "easy", question: "प्रश्न?", options: Array.from({ length: n }, (_, j) => `o${j}`), answer: 0 })) });
  it("keeps our kinds and maps made-up ones to the nearest (a whole kit was refused live for this, 26 Dec)", () => {
    const fixed = repairPageKit(withKinds(["what", 3], ["where", 3], ["how", 3], ["yes/no", 2], ["When", 2], ["Sequence", 3], ["vocabulary", 3])) as PageKit;
    expect(fixed.quiz.map((q) => q.kind)).toEqual(["what", "what", "why", "truefalse", "truefalse", "order", "word"]);
    expect(PageKitSchema.safeParse(fixed).success).toBe(true);
  });
});

describe("pictureQuestions (after validation)", () => {
  const kinds = (kit: PageKit) => kit.quiz.map((q) => q.kind);
  const withPictureQs = (): PageKit => {
    const kit = crow();
    return { ...kit, quiz: kit.quiz.map((q, i) => (i < 2 ? { ...q, kind: "picture" as const } : q)) };
  };
  it("keeps one picture question when the page had a picture", () => {
    expect(kinds(pictureQuestions(withPictureQs(), "A crow on a pot.")).filter((k) => k === "picture")).toHaveLength(1);
  });
  it("turns picture questions into ordinary ones when there was no picture", () => {
    expect(kinds(pictureQuestions(withPictureQs()))).not.toContain("picture");
  });
  it("maps a made-up 'image' kind to picture", () => {
    const fixed = repairPageKit({ ...crow(), quiz: [{ ...crow().quiz[0], kind: "Image" }, ...crow().quiz.slice(1)] }) as PageKit;
    expect(fixed.quiz[0].kind).toBe("picture");
  });
});

describe("crowSticker (after validation)", () => {
  const withBirds = (...emojis: string[]): PageKit => ({ ...crow(), characters: emojis.map((emoji, i) => ({ name: `c${i}`, emoji, role: "r" })), host: "c0" });

  it("draws the crow as a black bird when the model picked an eagle (seen live, 26 Dec)", () => {
    const kit = crowSticker(withBirds("🦅"), ["It was a hot summer day. A crow had been flying for a long time."]);
    expect(kit.characters[0].emoji).toBe(BLACK_BIRD);
  });
  it("works for crow pages in Indian languages too", () => {
    expect(crowSticker(withBirds("🐦"), ["एक प्यासा कौआ था।"]).characters[0].emoji).toBe(BLACK_BIRD);
    expect(crowSticker(withBirds("🕊️"), ["एक तहानलेला कावळा होता."]).characters[0].emoji).toBe(BLACK_BIRD);
  });
  it("leaves birds alone on pages with no crow, and when it can't tell which bird is the crow", () => {
    expect(crowSticker(withBirds("🦅"), ["The eagle flew over the hill."]).characters[0].emoji).toBe("🦅");
    expect(crowSticker(withBirds("🐦", "🦜"), ["The crow and the parrot talked."]).characters.map((c) => c.emoji)).toEqual(["🐦", "🦜"]);
  });
  it("never touches characters that aren't birds", () => {
    expect(crowSticker(withBirds("🦊"), ["The fox looked at the crow."]).characters[0].emoji).toBe("🦊");
  });
});

describe("lockedHost: a book's chosen hero hosts the page", () => {
  it("moves the host to the locked hero when the kit has them, and leaves it otherwise", () => {
    const kit = { ...crow(), characters: [...crow().characters, { name: "गौरैया", emoji: "🐦", role: "x" }], host: "गौरैया" };
    expect(lockedHost(kit, crow().characters[0].name).host).toBe(crow().characters[0].name);
    expect(lockedHost(kit, "शेर").host).toBe("गौरैया");
    expect(lockedHost(kit, undefined).host).toBe("गौरैया");
  });
});

describe("scenes and first-person card lines (before and after validation)", () => {
  // The crow kit as it was before kits carried scenes.
  const base: PageKit = { ...crow(), events: crow().events.map(({ scene: _s, says: _l, ...e }) => e) };
  const host = base.characters[0].name;
  const withEvents = (extra: Record<string, unknown>[]) => ({ ...base, events: base.events.map((e, i) => ({ ...e, ...(extra[i] ?? {}) })) });

  it("makes the model's scene valid: its own words, exact character names, emoji props", () => {
    const raw = withEvents([{ scene: { place: "Village well", time: "Hot afternoon", weather: "very hot", mood: "worried", cast: [{ name: ` ${host} `, action: "searching", at: "left" }, { name: "Lion", action: "run" }], props: ["🏺", "pot"], effects: ["sparkles", "lasers"] } }]);
    const kit = PageKitSchema.parse(repairPageKit(raw));
    expect(kit.events[0].scene).toEqual({
      place: "well", time: "day", weather: "hot", mood: "tense",
      cast: [{ name: host, action: "walk", at: "left" }],
      props: [{ emoji: "🏺", motion: "bob", at: "center", size: "medium", count: 1 }],
      effects: ["sparkles"],
    });
  });

  it("drops a scene it can't read and an empty card line, and the kit still loads", () => {
    const raw = withEvents([{ scene: "a hot day", says: "  " }, { scene: { place: 7 }, says: 12 }, { scene: null }]);
    const kit = PageKitSchema.parse(repairPageKit(raw));
    expect(kit.events.slice(0, 3).map((e) => [e.scene, e.says])).toEqual([[undefined, undefined], [{ place: "field", time: "day", weather: "clear", mood: "calm", cast: [], props: [], effects: [] }, undefined], [undefined, undefined]]);
  });

  it("keeps a first-person line in the child's language and drops one in another", () => {
    const kit = PageKitSchema.parse(repairPageKit(withEvents([{ says: "मुझे बहुत प्यास लगी थी!" }, { says: "I found a pot!" }])));
    const kept = keepCardLines(kit, (t) => inChildLanguage(t, "hi-IN"));
    expect(kept.events[0].says).toBe("मुझे बहुत प्यास लगी थी!");
    expect(kept.events[1].says).toBeUndefined();
    expect(keepCardLines(kept, (t) => inChildLanguage(t, "hi-IN"))).toBe(kept);
  });
});

describe("realEmoji (after validation)", () => {
  it("gives a character whose emoji is letters the host's sticker, and an event a sparkle", () => {
    const base = crow();
    const kit: PageKit = { ...base, characters: [...base.characters, { name: "आई", emoji: " 母兔", role: "माँ" }], events: base.events.map((e, i) => (i === 0 ? { ...e, emoji: "water" } : e)) };
    const fixed = realEmoji(kit);
    expect(fixed.characters[1].emoji).toBe(base.characters[0].emoji);
    expect(fixed.events[0].emoji).toBe("✨");
    expect(realEmoji(base)).toBe(base);
  });
});
