import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { buildPageKitMessages } from "@/lib/pagekit/prompt";
import { buildPageKit, validatePageKitRequest } from "@/lib/pagekit/build";

const crowKit = readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8");
const base = { pages: ["A crow was thirsty."], childLanguage: "mr-IN", childAge: 9, bookLanguage: "en-IN" };

describe("page kit prompt", () => {
  it("asks for each event's scene from a fixed list, and a first-person card line in the child's language", () => {
    const [system, user] = buildPageKitMessages(base);
    expect(system.content).toMatch(/"scene": \{ "place": "forest" \| "jungle"/);
    expect(system.content).toMatch(/"weather": "clear" \| "cloudy" \| "rain" \| "storm"/);
    expect(system.content).toMatch(/"says": "<the host tells this moment as I, one short sentence, in Marathi>"/);
    expect(system.content).toMatch(/Keep place, time and weather the same from one event to the next unless the page changes them/);
    expect(user.content).toMatch(/events\[\]\.says and events\[\]\.askBackHome/);
    expect(user.content).toMatch(/Give every event its scene/);
  });

  it("names the child's language, the book's language and the age, and includes every page in order", () => {
    const [system, user] = buildPageKitMessages({ ...base, pages: ["First page.", "Second page."] });
    expect(system.content).toMatch(/talk to the child in Marathi/);
    expect(system.content).toMatch(/written in English/);
    expect(system.content).toMatch(/aged 9/);
    expect(system.content).toMatch(/ONLY what is on the page/);
    expect(user.content.indexOf("First page.")).toBeLessThan(user.content.indexOf("Second page."));
  });

  it("keeps the greeting a hello with one hint, so it never gives the story away", () => {
    const [system] = buildPageKitMessages(base);
    expect(system.content).toMatch(/The greeting is only a hello before the story/);
    expect(system.content).toMatch(/never what happens: no events, places or ending/);
  });

  it("gives a book page the story so far as context only, the names met earlier, and the locked hero", () => {
    const book = { title: "Panchatantra", storySoFar: ["The crow was thirsty.", "The crow found a pitcher."], characters: ["कावळा"], hero: "कावळा" };
    const [system] = buildPageKitMessages({ ...base, book });
    expect(system.content).toContain('This page is from the book "Panchatantra".');
    expect(system.content).toContain("- The crow was thirsty.\n- The crow found a pitcher.");
    expect(system.content).toMatch(/events, quiz, mixUp and hardWords still come only from this page/);
    expect(system.content).toContain('host must be exactly "कावळा"');
    // A single page says nothing about books.
    expect(buildPageKitMessages(base)[0].content).not.toMatch(/from the book/);
  });

  it("tells 105B what the picture shows, asks for one picture question, and keeps the words in charge", () => {
    const picture = "A black crow sits on a clay pot with a pebble in its beak.";
    const [system] = buildPageKitMessages({ ...base, picture });
    expect(system.content).toContain(picture);
    expect(system.content).toMatch(/exactly ONE quiz question with "kind": "picture"/);
    expect(system.content).toMatch(/"word" \| "picture"/);
    expect(system.content).toMatch(/If the picture and the words disagree, the words win/);
  });

  it("never mentions a picture question when there is no picture", () => {
    expect(buildPageKitMessages(base)[0].content).not.toMatch(/picture/);
  });

  it("asks for explanation rather than translation when the book is in the child's language", () => {
    const [system] = buildPageKitMessages({ ...base, bookLanguage: "mr-IN" });
    expect(system.content).toMatch(/already in the child's language/);
  });
});

describe("page kit request checks", () => {
  it.each([
    ["no text", { ...base, pages: ["   "] }, /no page text/],
    ["5 pages", { ...base, pages: ["a", "b", "c", "d", "e"] }, /At most 4/],
    ["too much text", { ...base, pages: ["x".repeat(12_001)] }, /too much text/],
    ["an unsupported child language", { ...base, childLanguage: "fr-FR" }, /child language/],
    ["an unsupported book language", { ...base, bookLanguage: "zz" }, /book language/],
    ["an impossible age", { ...base, childAge: 40 }, /age/],
    ["a picture description that is too long", { ...base, picture: "x".repeat(801) }, /picture description is too long/],
  ])("refuses %s", (_label, request, message) => {
    expect(() => validatePageKitRequest(request)).toThrow(message);
  });
});

describe("buildPageKit", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = "k";
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
  });

  const replyWith = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: "stop" }] }), { status: 200 });

  it("returns a validated kit from one 105B call with reasoning off", async () => {
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(init?.body as string);
      expect(body.reasoning_effort).toBe("none");
      expect(body.max_tokens).toBe(8192);
      return replyWith(crowKit);
    });
    const { kit, attempts } = await buildPageKit(base, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(attempts).toBe(1);
    expect(kit.host).toBe("कौआ");
    expect(kit.events).toHaveLength(4);
  });

  it("keeps the picture question only when the page had a picture", async () => {
    const parsed = JSON.parse(crowKit);
    parsed.quiz[0].kind = "picture";
    const fetchImpl = vi.fn(async () => replyWith(JSON.stringify(parsed)));
    const withPicture = await buildPageKit({ ...base, picture: "A crow on a pot." }, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(withPicture.kit.quiz.filter((q) => q.kind === "picture")).toHaveLength(1);
    const without = await buildPageKit({ ...base, picture: "   " }, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(without.kit.quiz.some((q) => q.kind === "picture")).toBe(false);
    expect(JSON.parse(String((fetchImpl.mock.calls[1] as unknown as [string, RequestInit])[1].body)).messages[0].content).not.toMatch(/picture/);
  });

  it("repairs a host written as a sentence without paying for a second call", async () => {
    const raw = JSON.parse(crowKit);
    raw.host = "मैं एक प्यासा कौआ हूँ और आज बहुत गर्मी थी"; // a sentence, as 105B wrote in a live run with reasoning off
    const fetchImpl = vi.fn(async () => replyWith(JSON.stringify(raw)));
    const { kit, attempts } = await buildPageKit(base, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(attempts).toBe(1);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(kit.host).toBe("कौआ");
  });

  it("spreads the right answers across positions and keeps each right answer's text", async () => {
    const raw = JSON.parse(crowKit);
    for (const q of raw.quiz) if (q.kind !== "truefalse") q.answer = 0; // every answer in slot 0, as models tend to do
    const rightTexts = raw.quiz.map((q: { options: string[]; answer: number }) => q.options[q.answer]);
    const fetchImpl = vi.fn(async () => replyWith(JSON.stringify(raw)));
    const { kit } = await buildPageKit(base, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(kit.quiz.map((q) => q.options[q.answer])).toEqual(rightTexts);
    const positions = kit.quiz.filter((q) => q.kind !== "truefalse").map((q) => q.answer);
    expect(new Set(positions).size).toBeGreaterThan(1);
  });

  it("sends wrong-language fields back as precise problems, then accepts the corrected kit", async () => {
    const drifted = JSON.parse(crowKit);
    drifted.events[0].text = "कौआ बहुत प्यासा था।"; // English field written in Hindi
    let secondPrompt = "";
    const replies = [replyWith(JSON.stringify(drifted)), replyWith(crowKit)];
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const messages = JSON.parse(init?.body as string).messages as { content: string }[];
      secondPrompt = messages[messages.length - 1].content;
      return replies.shift()!;
    });
    const { attempts, retryReasons } = await buildPageKit({ ...base, childLanguage: "hi-IN" }, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(attempts).toBe(2);
    expect(secondPrompt).toMatch(/events\[\]\.text: must be written in English; 1 of 4 are not/);
    expect(retryReasons[0]).toMatch(/events\[\]\.text/);
  });

  it("does not call Sarvam for an invalid request", async () => {
    const fetchImpl = vi.fn();
    await expect(buildPageKit({ ...base, pages: [] }, { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
