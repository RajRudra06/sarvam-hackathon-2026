import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePages } from "@/lib/sarvam/docai";
import { buildPageKit } from "@/lib/pagekit/build";
import { describePicture } from "@/lib/sarvam/vision";
import type { PageKit } from "@/lib/pagekit/schema";
import type { TraceEntry } from "@/lib/sarvam/client";
import { recordTiming } from "./timings";

const DEVANAGARI = /[\u0900-\u097F]/;
const TAMIL = /[\u0B80-\u0BFF]/;

function samplePage(file: string) {
  return { name: file, data: new Blob([readFileSync(`tests/fixtures/pages/${file}`)], { type: "image/png" }) };
}

/** Scan the sample page with Document AI, then build the page kit with Sarvam 105B: the real backend chain. */
async function scanAndBuild(file: string, bookLanguage: string, childLanguage: string): Promise<PageKit> {
  const { pages } = await parsePages([samplePage(file)], bookLanguage);
  const trace: TraceEntry[] = [];
  const started = Date.now();
  const { kit, attempts, retryReasons } = await buildPageKit({ pages: pages.map((p) => p.text), childLanguage, childAge: 9, bookLanguage }, { trace });
  recordTiming(`Sarvam 105B: page kit (${file} → ${childLanguage})`, Date.now() - started, { attempts, retryReasons, apiCalls: trace.length });
  mkdirSync("test-results", { recursive: true });
  writeFileSync(`test-results/pagekit-${file.replace(".png", "")}-${childLanguage}.json`, JSON.stringify(kit, null, 2));
  return kit;
}

const englishFields = (kit: PageKit) => kit.events.map((e) => `${e.text} ${e.askBack}`).join(" ").toLowerCase();
const childFields = (kit: PageKit) => [kit.greeting, kit.explanation, kit.nextHook, kit.mixUp.line, ...kit.events.map((e) => e.childText), ...kit.quiz.map((q) => q.question)].join(" ");

describe("Page kit from a real scanned page (live: Document AI → Sarvam 105B)", () => {
  it("English crow page → kit in Marathi", async () => {
    const kit = await scanAndBuild("thirsty-crow-en.png", "en-IN", "mr-IN");
    expect(kit.events.length).toBeGreaterThanOrEqual(3);
    expect(kit.events.length).toBeLessThanOrEqual(6);
    expect(englishFields(kit)).toMatch(/pebble|stone/);
    expect(englishFields(kit)).toMatch(/water/);
    expect(JSON.stringify(kit).toLowerCase()).not.toMatch(/\bfox\b/); // nothing invented
    expect(childFields(kit)).toMatch(DEVANAGARI);
    expect(childFields(kit)).toMatch(/आहे|होतो|होता|होती|मी|आणि|मला|मध्ये/); // Marathi, not Hindi
    // The prompt asks for 4 to 6; the schema (and the quiz screen) need 3, and 105B sometimes gives exactly 3.
    expect(kit.quiz.length).toBeGreaterThanOrEqual(3);
    // Aai's questions come in Marathi too, one per event; and the crow is drawn as a crow, not an eagle.
    expect(kit.events.every((e) => e.askBackHome && DEVANAGARI.test(e.askBackHome))).toBe(true);
    expect(kit.characters.map((c) => c.emoji)).not.toContain("🦅");
    // Explains mode and the child's questions come in Marathi.
    expect(kit.meaning).toMatch(DEVANAGARI);
    expect(kit.wonder?.length).toBeGreaterThanOrEqual(2);
    for (const w of kit.wonder ?? []) expect(w.a).toMatch(DEVANAGARI);
    // The page calls the crow "he", so the hero speaks in the male voice.
    expect(kit.characters.find((c) => c.name === kit.host)?.gender).toBe("male");
    // Every card has a scene 105B described (the app draws it), and the crow tells each card as "I", in Marathi.
    expect(kit.events.filter((e) => e.scene).length).toBeGreaterThanOrEqual(kit.events.length - 1);
    expect(kit.events.some((e) => e.scene?.props.some((p) => p.emoji === "🪨" || p.emoji === "🏺"))).toBe(true);
    expect(kit.events.filter((e) => e.says && DEVANAGARI.test(e.says)).length).toBeGreaterThanOrEqual(kit.events.length - 1);
    expect(kit.events.map((e) => e.says ?? "").join(" ")).toMatch(/मी|मला|माझ/); // "I", "me", "my"
    console.log("Marathi parent questions:", kit.events.map((e) => e.askBackHome), "hero:", kit.characters.map((c) => c.emoji));
    console.log("Scenes:", kit.events.map((e) => e.scene && `${e.scene.place}/${e.scene.time}/${e.scene.weather} ${e.scene.props.map((p) => p.emoji).join("")}`), "says:", kit.events.map((e) => e.says));
  });

  it("Hindi rabbit page → kit in Tamil", async () => {
    const kit = await scanAndBuild("clever-rabbit-hi.png", "hi-IN", "ta-IN");
    expect(englishFields(kit)).toMatch(/lion/);
    expect(englishFields(kit)).toMatch(/well|reflection/);
    expect(childFields(kit)).toMatch(TAMIL);
    expect(kit.events.length).toBeGreaterThanOrEqual(3);
    expect(kit.events.every((e) => e.askBackHome && TAMIL.test(e.askBackHome))).toBe(true);
  });

  it("a page with no character still gets a kid-friendly host who speaks for it (typed text → Hindi)", async () => {
    const page = "The Water Cycle\n\nThe sun heats the water in rivers, lakes and seas. The water turns into vapour and rises into the sky. High up, the vapour cools and becomes tiny drops that make clouds. When the drops get heavy, they fall as rain.";
    const started = Date.now();
    const { kit, attempts } = await buildPageKit({ pages: [page], childLanguage: "hi-IN", childAge: 8, bookLanguage: "en-IN" });
    recordTiming("Sarvam 105B: page kit (water cycle, no character → hi-IN)", Date.now() - started, { attempts });
    writeFileSync("test-results/pagekit-water-cycle-hi-IN.json", JSON.stringify(kit, null, 2));
    // Something from the page speaks for it (seen: the Sun, "मैं सूरज हूँ"), or a guide animal if nothing fits.
    const host = kit.characters.find((c) => c.name === kit.host)!;
    expect(host.name).toMatch(DEVANAGARI);
    expect(kit.characters.filter((c) => c.guide).length).toBeLessThanOrEqual(1);
    expect(englishFields(kit)).toMatch(/rain|cloud|vapou?r/);
  });

  it("a book's next page: the locked hero hosts even when not on the page, with the story so far as context", async () => {
    const page = "Next morning, a little sparrow came to the same garden. She saw the pebbles in the pitcher and wondered who had put them there.";
    const book = { title: "The Thirsty Crow", storySoFar: ["The crow was very thirsty.", "The crow dropped pebbles into a pitcher.", "The water rose and the crow drank it."], characters: ["कौआ"], hero: "कौआ" };
    const started = Date.now();
    const { kit, attempts } = await buildPageKit({ pages: [page], childLanguage: "hi-IN", childAge: 8, bookLanguage: "en-IN", book });
    recordTiming("Sarvam 105B: page kit (book page 2, hero locked → hi-IN)", Date.now() - started, { attempts });
    writeFileSync("test-results/pagekit-book-page2-hi-IN.json", JSON.stringify(kit, null, 2));
    expect(kit.host).toBe("कौआ");
    expect(kit.characters.map((c) => c.name)).toContain("कौआ");
    // Events stay on this page: the sparrow, not the crow's drink from before.
    expect(englishFields(kit)).toMatch(/sparrow/);
  });
});

/** The illustrated crow page: its words, as printed (so this skips Document AI and its cost). */
const PICTURE_PAGE = "The Thirsty Crow\n\nIt was a hot summer day. A crow had been flying for a long time, and he was very thirsty. He flew here and there, looking for water, but every pond and river had dried up.\n\nAt last he saw a pitcher in a garden. There was only a little water at the bottom, and his beak could not reach it. So, one by one, he dropped pebbles into the pitcher until the water came up to the top.";

describe("Page kit with the page's picture (live: Token Factory → Sarvam 105B)", () => {
  it("Gemma 4 describes the picture, and 105B asks one Hindi question about it", async () => {
    const picture = await describePicture([samplePage("thirsty-crow-picture-en.png").data]);
    expect(picture).toMatch(/crow|bird/i);
    const started = Date.now();
    const { kit, attempts } = await buildPageKit({ pages: [PICTURE_PAGE], childLanguage: "hi-IN", childAge: 7, bookLanguage: "en-IN", picture: picture! });
    recordTiming("Sarvam 105B: page kit with a picture (crow → hi-IN)", Date.now() - started, { attempts });
    writeFileSync("test-results/pagekit-picture-hi-IN.json", JSON.stringify({ picture, kit }, null, 2));
    const asked = kit.quiz.filter((q) => q.kind === "picture");
    expect(asked).toHaveLength(1);
    expect(asked[0].question).toMatch(DEVANAGARI);
    expect(asked[0].options).toHaveLength(3);
    // The words still lead: the events are the page's, not the drawing's.
    expect(englishFields(kit)).toMatch(/pebble|stone/);
  });
});
