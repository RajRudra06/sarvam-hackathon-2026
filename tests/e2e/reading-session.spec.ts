import { readFileSync } from "node:fs";
import { expect, test, type Page, type Route } from "@playwright/test";
import { heroLines } from "@/lib/hero-lines";
import { questionsFor } from "@/lib/quiz";
import { cardLine, type PageKit } from "@/lib/pagekit/schema";
import { storyScenes } from "@/lib/scene/story";
import mr from "@/lib/i18n/messages/mr-IN.json";
import hi from "@/lib/i18n/messages/hi-IN.json";
import ta from "@/lib/i18n/messages/ta-IN.json";

/**
 * Offline: the app's own API routes are replaced with recorded replies, so these check the screens'
 * logic (flow, errors, profiles, language) without spending Sarvam credits.
 */
const kit: PageKit = JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8"));
const PAGE_PHOTO = "tests/fixtures/pages/thirsty-crow-en.png";
const PAGE_TEXT = "The Thirsty Crow\n\nIt was a hot summer day. A crow had been flying for a long time, and he was very thirsty.";
const RETELLING = "कौआ प्यासा था। उसने घड़े में कंकड़ डाले।";
/** What Dictate's speech recognition heard, before the clean-up: Prism must check these words. */
const RETELLING_RAW = "अं कौआ कौआ प्यासा था उसने घड़े में कंकड़ डाले";
const TRANSLATED = "प्यासा कौआ\n\nगर्मी का दिन था। एक कौआ बहुत देर से उड़ रहा था, और उसे बहुत प्यास लगी थी।";
const step = (product: string, endpoint: string, ms: number) => ({ product, endpoint, status: 200, ms, attempt: 1 });
const ASHA = { id: "asha", name: "Asha", avatar: "🦊", language: "hi-IN", age: 8 };

/** A real 0.1 s silent WAV (8 kHz, 16-bit mono), so the browser can actually play the mocked voice. */
function silentWav(): string {
  const samples = 800;
  const b = Buffer.alloc(44 + samples * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + samples * 2, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(samples * 2, 40);
  return b.toString("base64");
}

interface Mocks {
  scanCalls: number;
  pictureCalls: number;
  speakAsRequests: { text: string; language: string; clipBytes: number; clipType: string }[];
  kitRequests: Record<string, unknown>[];
  speakRequests: Record<string, unknown>[];
  transcribeRequests: { language: string; audioBytes: number }[];
  dictateRequests: { language: string; names: string[]; audioBytes: number }[];
  checkRequests: { retelling: string; events: { id: string }[] }[];
  translateRequests: Record<string, unknown>[];
}

/** Children already set up on this phone (skips the first-visit questions). */
/** A phone that already has these children. `mapSeen`: the story map (shown before a first story) is behind them. */
async function seed(page: Page, profiles = [ASHA], active: string | null = profiles[0]?.id ?? null, mapSeen = true) {
  await page.addInitScript(({ profiles, active, mapSeen }) => {
    localStorage.setItem("kahani-saathi:profiles", JSON.stringify(profiles));
    if (active) localStorage.setItem("kahani-saathi:active-profile", active);
    if (mapSeen) localStorage.setItem("kahani-saathi:story-map-seen", "1");
  }, { profiles, active, mapSeen });
}

/** Opens the app and waits until React has hydrated, so taps are not lost. */
async function open(page: Page) {
  await page.goto("/read");
  await expect(page.locator("[data-ready]")).toBeAttached();
}

async function mockApi(page: Page, options: { scanError?: { status: number; error: string }; speakDelayMs?: number; heard?: string[]; dictateDown?: boolean; picture?: string; pictureDelayMs?: number; kit?: PageKit } = {}): Promise<Mocks> {
  const heard = [...(options.heard ?? [])];
  const mocks: Mocks = { scanCalls: 0, pictureCalls: 0, speakAsRequests: [], kitRequests: [], speakRequests: [], transcribeRequests: [], dictateRequests: [], checkRequests: [], translateRequests: [] };
  let polls = 0;
  await page.route("**/api/scan", async (route: Route) => {
    mocks.scanCalls++;
    if (options.scanError) return route.fulfill({ status: options.scanError.status, json: { error: options.scanError.error, trace: [] } });
    return route.fulfill({ json: { jobId: "job_e2e", trace: [step("Document AI", "/doc-ai/v1/job/parse", 400)] } });
  });
  await page.route("**/api/picture", async (route: Route) => {
    mocks.pictureCalls++;
    if (options.pictureDelayMs) await new Promise((r) => setTimeout(r, options.pictureDelayMs));
    return route.fulfill({ json: { picture: options.picture ?? null, trace: [step("Token Factory", "/v2/chat/completions", 4000)] } });
  });
  await page.route("**/api/scan/job_e2e", async (route: Route) => {
    polls++;
    if (polls === 1) return route.fulfill({ json: { done: false, status: "running", trace: [step("Document AI", "/doc-ai/v1/job/job_e2e/status", 80)] } });
    return route.fulfill({ json: { done: true, status: "completed", pages: [{ pageNum: 1, text: PAGE_TEXT }], trace: [step("Document AI", "/doc-ai/v1/job/job_e2e/results", 120)] } });
  });
  await page.route("**/api/page-kit", async (route: Route) => {
    mocks.kitRequests.push(route.request().postDataJSON());
    return route.fulfill({ json: { kit: options.kit ?? kit, attempts: 1, trace: [step("Sarvam 105B", "/v2/chat/completions", 2600)] } });
  });
  await page.route("**/api/transcribe", async (route: Route) => {
    const body = route.request().postDataBuffer() ?? Buffer.alloc(0);
    const language = /name="language"\r\n\r\n([^\r]+)/.exec(body.toString("latin1"))?.[1] ?? "";
    mocks.transcribeRequests.push({ language, audioBytes: body.length });
    return route.fulfill({ json: { text: heard.shift() ?? RETELLING, trace: [step("Saaras", "/speech-to-text", 400)] } });
  });
  await page.route("**/api/dictate", async (route: Route) => {
    const body = (route.request().postDataBuffer() ?? Buffer.alloc(0)).toString("utf8");
    const field = (name: string) => new RegExp(`name="${name}"\r\n\r\n([^\r]+)`).exec(body)?.[1];
    mocks.dictateRequests.push({ language: field("language") ?? "", names: JSON.parse(field("names") ?? "[]"), audioBytes: body.length });
    if (options.dictateDown) return route.fulfill({ status: 502, json: { error: "Dictate had a problem", trace: [step("Dictate", "/v2/dictate", 300)] } });
    return route.fulfill({ json: { transcript: RETELLING_RAW, text: RETELLING, degraded: null, trace: [step("Dictate", "/v2/dictate", 700)] } });
  });
  await page.route("**/api/check-retelling", async (route: Route) => {
    const body = route.request().postDataJSON();
    mocks.checkRequests.push(body);
    const told = new Set(["e1", "e3"]);
    const events = body.events.map((e: { id: string }) => ({ id: e.id, probability: told.has(e.id) ? 0.9 : 0.1, told: told.has(e.id) }));
    return route.fulfill({ json: { check: { onTopic: true, onTopicProbability: 0.9, events, told: 2, total: events.length }, trace: [step("Sarvam Prism", "/v2/systemone", 230)] } });
  });
  await page.route("**/api/translate", async (route: Route) => {
    mocks.translateRequests.push(route.request().postDataJSON());
    return route.fulfill({ json: { text: TRANSLATED, trace: [step("Mayura", "/translate", 900)] } });
  });
  await page.route("**/api/speak-as", async (route: Route) => {
    const body = route.request().postDataBuffer() ?? Buffer.alloc(0);
    const field = (name: string) => new RegExp(`name="${name}"\r\n\r\n([^\r]+)`).exec(body.toString("utf8"))?.[1] ?? "";
    const clip = /name="clip"; filename="[^"]*"\r\nContent-Type: ([^\r]+)\r\n\r\n/.exec(body.toString("latin1"));
    mocks.speakAsRequests.push({ text: field("text"), language: field("language"), clipBytes: body.length, clipType: clip?.[1] ?? "" });
    return route.fulfill({ json: { audio: silentWav(), trace: [step("Voice cloning", "/voices/clone", 2600)] } });
  });
  await page.route("**/api/speak", async (route: Route) => {
    mocks.speakRequests.push(route.request().postDataJSON());
    if (options.speakDelayMs) await new Promise((r) => setTimeout(r, options.speakDelayMs));
    return route.fulfill({ json: { audio: silentWav(), trace: [step("Bulbul", "/text-to-speech", 500)] } });
  });
  return mocks;
}

/**
 * The voice buddy's server and Sarvam's socket, faked: /api/buddy answers with a signed URL, and the
 * "socket" at that URL answers the SDK's start message like the agent would (connected, then one line).
 */
async function mockBuddy(page: Page, options: { ready?: boolean } = {}) {
  const seen = { urlCalls: 0, device: "", start: null as null | { agent_variables?: Record<string, string>; initial_language_name?: string }, closed: false };
  await page.route("**/api/buddy/status", (route) => route.fulfill({ json: { ready: options.ready ?? true } }));
  await page.route("**/api/buddy/orgs/**", (route) => {
    seen.urlCalls++;
    seen.device = route.request().headers()["x-kahani-device"] ?? "";
    return route.fulfill({ json: { url: "wss://buddy.test/socket?sig=e2e", reference_id: "ref-e2e" } });
  });
  await page.routeWebSocket(/buddy\.test/, (ws) => {
    ws.onMessage((raw) => {
      let msg: { type?: string };
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      if (msg.type === "client.action.interaction_start") {
        seen.start = msg as typeof seen.start;
        ws.send(JSON.stringify({ type: "server.action.interaction_connected", interaction_id: "i-e2e" }));
        ws.send(JSON.stringify({ type: "server.event.transcription", role: "bot", content: "नमस्कार आशा! चल, क्विझ खेळूया." }));
        ws.send(JSON.stringify({ type: "server.event.transcription", role: "user", content: "हो!" }));
      }
    });
    ws.onClose(() => {
      seen.closed = true;
    });
  });
  return seen;
}

/** From home: snap the crow page with the gallery button, then confirm the text. Ends on "Meet". */
async function snapAndConfirm(page: Page, name = "Asha") {
  await page.getByRole("button", { name: "Snap a page" }).click();
  await page.getByTestId("photo-input").setInputFiles(PAGE_PHOTO);
  await page.getByRole("button", { name: "Read this page" }).click();
  await expect(page.getByLabel("Text of page 1")).toHaveValue(PAGE_TEXT);
  await page.getByRole("button", { name: `Yes, tell ${name} the story` }).click();
  await page.getByRole("button", { name: "Just this page" }).click();
  await expect(page.getByTestId("greeting")).toHaveText(kit.greeting);
}

/** Meet → the telling → every event card → new words → the mix-up. */
async function throughStory(page: Page) {
  // A young reader hears the story one card at a time, each card read out as it comes up.
  const heard = page.waitForRequest((r) => r.url().endsWith("/api/speak") && (r.postDataJSON() as { text?: string })?.text === cardLine(kit.events[0]));
  await page.getByRole("button", { name: "Tell me the story" }).click();
  await heard;
  for (let i = 0; i < kit.events.length - 1; i++) await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "New words" }).click();
  await page.getByRole("button", { name: "Next: spot the mix-up" }).click();
}

/** The mix-up, then an easy quiz answered right every time. Ends on "Teach". */
async function throughPlayAndQuiz(page: Page) {
  await page.getByRole("button", { name: /That's wrong!/ }).click();
  await expect(page.getByText("You caught me!")).toBeVisible();
  await page.getByRole("button", { name: "Quiz time" }).click();
  // The hero offers the quiz in the child's language, not English.
  await expect(page.getByText(heroLines("hi-IN").quiz)).toBeVisible();
  await page.getByRole("button", { name: "Easy", exact: true }).click();
  const questions = questionsFor(kit.quiz, "easy");
  for (const question of questions) {
    await expect(page.getByText(question.question)).toBeVisible();
    await page.getByRole("button", { name: question.options[question.answer], exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Yes!" })).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
  }
  await expect(page.getByTestId("quiz-score")).toHaveText(`${questions.length} / ${questions.length}`);
  await page.getByRole("button", { name: "Now you teach" }).click();
}

test("first visit: three questions set up a child, and the app switches to the language a grown-up picks for it", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("heading", { name: "Who's reading tonight?" })).toBeVisible();
  await page.getByPlaceholder("Aarav").fill("Meera");
  await page.getByRole("radio", { name: "Animal 🐼" }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("radio", { name: "मराठी" }).click();
  // Picking the home language doesn't change the app's own words: they stay English until a grown-up picks.
  const app = page.getByRole("radiogroup", { name: "App language" });
  await expect(app.getByRole("radio", { name: "English" })).toHaveAttribute("aria-checked", "true");
  await app.getByRole("radio", { name: "मराठी" }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: mr["onboard.age"].replace("{name}", "Meera") })).toBeVisible();
  await page.getByRole("radio", { name: "7", exact: true }).click();
  await page.getByRole("button", { name: mr["onboard.start"] }).click();

  await expect(page.getByRole("heading", { name: "Meera!" })).toBeVisible();
  await expect(page.getByText(mr["home.empty"])).toBeVisible();
  await expect(page.locator("[data-ready]").locator("xpath=..")).toHaveAttribute("lang", "mr");
  await page.reload();
  await expect(page.getByRole("button", { name: mr["home.snap"] })).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("kahani-saathi:profiles") ?? "[]"));
  expect(saved).toEqual([expect.objectContaining({ name: "Meera", avatar: "🐼", language: "mr-IN", age: 7 })]);
});

test("first visit: picking Marathi for the hero keeps the app in English", async ({ page }) => {
  await open(page);
  await page.getByPlaceholder("Aarav").fill("Meera");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("radiogroup", { name: "Home language" }).getByRole("radio", { name: "मराठी" }).click();
  await expect(page.getByRole("radiogroup", { name: "App language" }).getByRole("radio", { name: "English" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Start reading" }).click();
  await expect(page.getByText("No stories yet.")).toBeVisible();
});

test("first visit: the app-language choice stays when English is the home language, and any language can be picked", async ({ page }) => {
  await open(page);
  await page.getByPlaceholder("Aarav").fill("Meera");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  const app = page.getByRole("radiogroup", { name: "App language" });
  await page.getByRole("radiogroup", { name: "Home language" }).getByRole("radio", { name: "English" }).click();
  await expect(app).toBeVisible(); // it used to vanish here
  await expect(app.getByRole("radio", { name: "English" })).toHaveAttribute("aria-checked", "true");
  await app.getByRole("button", { name: "Another language" }).click();
  await page.getByRole("dialog", { name: "Show the app in…" }).getByRole("radio", { name: /தமிழ்/ }).click();
  await expect(app.getByRole("radio", { name: "தமிழ்" })).toHaveAttribute("aria-checked", "true");
  await expect(app.getByRole("radio", { name: "English" })).toBeVisible(); // both choices stay
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: ta["onboard.age"].replace("{name}", "Meera") })).toBeVisible();
});

test("snap → check → the hero tells the story in the child's language → mix-up → full quiz", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);

  expect(mocks.kitRequests[0]).toEqual({ pages: [PAGE_TEXT], childLanguage: "hi-IN", childAge: 8, bookLanguage: "en-IN" });
  await expect(page.getByTestId("greeting")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("heading", { name: kit.host })).toBeVisible();

  // Grown-ups can see each event in English.
  await page.getByRole("button", { name: "Tell me the story" }).click();
  await page.getByRole("button", { name: "English for grown-ups" }).click();
  await expect(page.getByText(kit.events[0].text)).toBeVisible();
  for (let i = 0; i < kit.events.length - 1; i++) await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "New words" }).click();
  // The words are said once as they come up; a tapped word is said with its meaning.
  await expect.poll(() => mocks.speakRequests.some((r) => r.text === kit.hardWords.map((w) => w.word).join(", "))).toBe(true);
  await page.getByRole("button", { name: kit.hardWords[0].word }).click();
  await expect(page.getByText(kit.hardWords[0].meaning)).toBeVisible();
  await expect.poll(() => mocks.speakRequests.some((r) => r.text === `${kit.hardWords[0].word}. ${kit.hardWords[0].meaning}`)).toBe(true);
  await page.getByRole("button", { name: "Next: spot the mix-up" }).click();

  await throughPlayAndQuiz(page);
  await expect(page.getByRole("heading", { name: "Now you teach!" })).toBeVisible();
});

test("word for word: the book page itself in the child's language, read aloud, with the original for grown-ups", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Tell me the story" }).click();
  await expect(page.getByRole("radio", { name: /tells the story/ })).toHaveAttribute("aria-checked", "true");

  await page.getByRole("radio", { name: "Word for word" }).click();
  const exact = page.getByTestId("exact-text");
  await expect(exact).toContainText("गर्मी का दिन था।");
  await expect(exact).toHaveAttribute("lang", "hi");
  expect(mocks.translateRequests).toEqual([{ text: PAGE_TEXT, source: "en-IN", target: "hi-IN" }]);

  await page.getByRole("button", { name: "Show the book's words" }).click();
  await expect(page.getByTestId("book-text")).toContainText("It was a hot summer day.");
  await expect(page.getByTestId("book-text")).toHaveAttribute("lang", "en");

  // Switching back and forth translates only once.
  await page.getByRole("radio", { name: /tells the story/ }).click();
  await page.getByRole("radio", { name: "Word for word" }).click();
  await expect(exact).toBeVisible();
  expect(mocks.translateRequests).toHaveLength(1);

  // Bulbul reads the translated page.
  await page.getByRole("button", { name: "Listen to the page" }).click();
  await expect.poll(() => mocks.speakRequests.some((r) => r.text === TRANSLATED && r.language === "hi-IN")).toBe(true);
});

test("the picture: Token Factory looks while Document AI reads, the card fills in late, a grown-up's fix reaches 105B, and the picture question points at the book", async ({ page }) => {
  const firstEasy = questionsFor(kit.quiz, "easy")[0];
  const pictureKit: PageKit = { ...kit, quiz: kit.quiz.map((q) => (q.id === firstEasy.id ? { ...q, kind: "picture" } : q)) };
  const mocks = await mockApi(page, { picture: "A black crow sits on a brown pitcher with a pebble in its beak.", pictureDelayMs: 4000, kit: pictureKit });
  await seed(page);
  await open(page);
  await page.getByRole("button", { name: "Snap a page" }).click();
  await page.getByTestId("photo-input").setInputFiles(PAGE_PHOTO);
  await page.getByRole("button", { name: "Read this page" }).click();

  // The words don't wait for the picture: the page shows first, then the picture card arrives.
  await expect(page.getByLabel("Text of page 1")).toHaveValue(PAGE_TEXT);
  await expect(page.getByTestId("picture")).toHaveCount(0);
  expect(mocks.pictureCalls).toBe(1);
  const seen = page.getByRole("textbox", { name: "In the picture" });
  await expect(seen).toHaveValue("A black crow sits on a brown pitcher with a pebble in its beak.");
  await seen.fill("A black crow sits on a clay pot with a pebble in its beak.");
  await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
  await page.getByRole("button", { name: "Just this page" }).click();
  await expect(page.getByTestId("greeting")).toHaveText(kit.greeting);
  expect(mocks.kitRequests[0]).toMatchObject({ pages: [PAGE_TEXT], picture: "A black crow sits on a clay pot with a pebble in its beak." });

  await throughStory(page);
  await page.getByRole("button", { name: /That's wrong!/ }).click();
  await page.getByRole("button", { name: "Quiz time" }).click();
  await page.getByRole("button", { name: "Easy", exact: true }).click();
  await expect(page.getByText(firstEasy.question)).toBeVisible();
  await expect(page.getByTestId("look-at-picture")).toHaveText(/Look at the picture in your book!/);
  await page.getByRole("button", { name: firstEasy.options[firstEasy.answer], exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByTestId("look-at-picture")).toHaveCount(0);
});

test("a page with no picture shows no picture card and sends 105B no picture", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await page.getByRole("button", { name: "Snap a page" }).click();
  await page.getByTestId("photo-input").setInputFiles(PAGE_PHOTO);
  await page.getByRole("button", { name: "Read this page" }).click();
  await expect(page.getByLabel("Text of page 1")).toHaveValue(PAGE_TEXT);
  await page.waitForTimeout(300);
  await expect(page.getByTestId("picture")).toHaveCount(0);
  await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
  await page.getByRole("button", { name: "Just this page" }).click();
  await expect(page.getByTestId("greeting")).toBeVisible();
  expect(mocks.kitRequests[0]).not.toHaveProperty("picture");
});

test("a grown-up reads it: with no voice saved, the sample voice (made with Bulbul, and labelled so) reads the page word for word", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Tell me the story" }).click();

  await page.getByRole("radio", { name: "A grown-up reads it" }).click();
  await expect(page.getByTestId("voice-intro")).toBeVisible();
  await page.getByTestId("voice-intro").getByRole("button", { name: "Try a sample voice" }).click();

  await expect(page.getByRole("radio", { name: "Sample voice reads the page" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("sample-note")).toContainText("made with Bulbul");
  await expect(page.getByTestId("exact-text")).toContainText("गर्मी का दिन था।");
  await page.getByRole("button", { name: "Listen to Sample voice" }).click();
  await expect.poll(() => mocks.speakAsRequests.length).toBe(1);
  expect(mocks.speakAsRequests[0]).toMatchObject({ text: TRANSLATED.replace(/\s+/g, " "), language: "hi-IN", clipType: "audio/wav" });
  expect(mocks.speakAsRequests[0].clipBytes).toBeGreaterThan(400_000); // the 10 s sample clip
  expect(mocks.speakRequests.some((r) => r.text === TRANSLATED)).toBe(false); // not Bulbul

  // The sample is for this page only: it is never saved as the phone's grown-up voice.
  await page.reload();
  await expect(page.locator("[data-ready]")).toBeAttached();
  await openGrownUps(page);
  await expect(page.getByTestId("grown-up-voice")).toBeVisible();
  await expect(page.getByTestId("saved-voice")).toHaveCount(0);
});

test("a grown-up reads it: a grown-up records their voice inside the story, and the page is read in it straight away", async ({ page }) => {
  test.setTimeout(60_000);
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Tell me the story" }).click();
  await page.getByRole("radio", { name: "A grown-up reads it" }).click();
  await page.getByTestId("voice-intro").getByRole("button", { name: "Record my voice" }).click();

  const section = page.getByTestId("record-in-story").getByTestId("grown-up-voice");
  await section.getByLabel("What does your child call you?").fill("Aai");
  await section.getByRole("checkbox").check();
  await section.getByRole("button", { name: "Record (15 seconds)" }).click();
  const stop = section.getByRole("button", { name: "Stop" });
  await expect(stop).toBeEnabled({ timeout: 12_000 });
  await stop.click();
  await section.getByRole("button", { name: "Save my voice" }).click();

  await expect(page.getByRole("radio", { name: "Aai reads the page" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("record-in-story")).toHaveCount(0);
  await expect.poll(() => mocks.speakAsRequests.length).toBe(1); // read in Aai's voice without another tap
  expect(mocks.speakAsRequests[0]).toMatchObject({ text: TRANSLATED.replace(/\s+/g, " "), language: "hi-IN", clipType: "audio/wav" });
});

test("a grown-up records their own voice: name and consent first, at least 10 s, saved on the phone, then deleted", async ({ page }) => {
  test.setTimeout(60_000);
  await mockApi(page);
  await seed(page);
  await open(page);
  await openGrownUps(page);
  const section = page.getByTestId("grown-up-voice");
  const record = section.getByRole("button", { name: "Record (15 seconds)" });
  await expect(record).toBeDisabled();
  await section.getByLabel("What does your child call you?").fill("Aai");
  await expect(record).toBeDisabled(); // consent too
  await section.getByRole("checkbox").check();
  await record.click();

  const stop = section.getByRole("button", { name: "Stop" });
  await expect(section.getByRole("status")).toContainText("Recording…");
  await expect(stop).toBeDisabled(); // at least 10 s
  await expect(stop).toBeEnabled({ timeout: 12_000 });
  await stop.click();
  await expect(section.getByTestId("voice-preview")).toBeVisible({ timeout: 10_000 });
  await section.getByRole("button", { name: "Save my voice" }).click();
  await expect(section.getByTestId("saved-voice")).toHaveText("Aai's voice is saved on this phone.");

  // The clip is a real WAV of 10–15 s, kept in this browser.
  const stored = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("keyval-store");
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    const voice = await new Promise<{ name: string; clip: Blob; sample: boolean }>((resolve) => {
      const r = db.transaction("keyval").objectStore("keyval").get("kahani-saathi:grown-up-voice");
      r.onsuccess = () => resolve(r.result);
    });
    const head = new Uint8Array(await voice.clip.slice(0, 4).arrayBuffer());
    return { name: voice.name, sample: voice.sample, type: voice.clip.type, size: voice.clip.size, riff: String.fromCharCode(...head) };
  });
  expect(stored).toMatchObject({ name: "Aai", sample: false, type: "audio/wav", riff: "RIFF" });
  const seconds = (stored.size - 44) / (22050 * 2);
  expect(seconds).toBeGreaterThanOrEqual(9.5);
  expect(seconds).toBeLessThanOrEqual(15);

  await section.getByRole("button", { name: "Delete voice" }).click();
  await section.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(section.getByLabel("What does your child call you?")).toBeVisible();
});

test("the voice buddy: the child's own animal, from home; says so kindly when it isn't set up yet", async ({ page }) => {
  await mockApi(page);
  const buddy = await mockBuddy(page, { ready: false });
  await seed(page);
  await open(page);
  // An empty shelf: the buddy says to read a page first; its five choices are all on the card.
  const card = page.getByTestId("buddy-card");
  await expect(card.getByTestId("buddy-says")).toContainText("Read a page with a grown-up, and I'll remember it.");
  await expect(card.getByTestId("buddy-knows")).toHaveCount(0);
  await expect(card.getByRole("group").getByRole("button")).toHaveText([/Let's just talk/, /Quiz me/, /Read me a page/, /Spelling game/, /The story so far/]);
  await card.getByRole("button", { name: /Let's just talk/ }).click();
  const sheet = page.getByTestId("buddy");
  await expect(sheet.getByRole("status").filter({ hasText: "I'm still getting ready! Ask a grown-up to set me up." })).toBeVisible();
  await expect(sheet.getByRole("button", { name: /Quiz me/ })).toHaveCount(0);
  expect(buddy.urlCalls).toBe(0);
});

test("the voice buddy: a quiz chat in the child's home language, with the shelf, a live transcript, a 3-minute clock and 5 chats a day", async ({ page }) => {
  const mocks = await mockApi(page);
  const buddy = await mockBuddy(page);
  await seed(page, [{ ...ASHA, language: "mr-IN" }]);
  await open(page);
  // A story on the shelf first, so the buddy has something to quiz.
  await page.getByRole("button", { name: "Snap a page" }).click();
  await page.getByTestId("photo-input").setInputFiles(PAGE_PHOTO);
  await page.getByRole("button", { name: "Read this page" }).click();
  await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
  await page.getByRole("button", { name: "Just this page" }).click();
  await expect(page.getByTestId("greeting")).toBeVisible();
  expect(mocks.kitRequests).toHaveLength(1);
  await page.getByRole("button", { name: "Close the story" }).click();

  // The buddy card knows the story, says so, and starts a quiz on it in one tap: no second choice.
  const card = page.getByTestId("buddy-card");
  await expect(card.getByTestId("buddy-knows")).toContainText(kit.title);
  await expect(card.getByTestId("buddy-says")).toContainText(`I remember our story, ${kit.title}!`);
  await expect(card).toContainText("talks with you in मराठी");
  await card.getByRole("button", { name: /Quiz me/ }).click();
  const sheet = page.getByTestId("buddy");

  await expect(sheet.getByTestId("buddy-transcript")).toContainText("नमस्कार आशा! चल, क्विझ खेळूया.");
  await expect(sheet.getByTestId("buddy-transcript").locator("li").last()).toHaveText(/हो!/);
  await expect(sheet.getByTestId("buddy-transcript").locator("li").first()).toHaveAttribute("lang", "mr");
  await expect(sheet.getByRole("status").first()).toContainText(/[23]:\d\d/);
  expect(buddy.urlCalls).toBe(1);
  expect(buddy.device).toMatch(/^d-[0-9a-f-]{36}$/);
  expect(buddy.start?.initial_language_name).toBe("Marathi");
  expect(buddy.start?.agent_variables).toMatchObject({ child_name: "Asha", home_language: "Marathi", buddy: "fox", start_with: "quiz" });
  expect(buddy.start?.agent_variables?.shelf).toContain(`STORY 1: "${kit.title}"`);

  await sheet.getByRole("button", { name: "Stop" }).click();
  await expect(sheet.getByText("That was fun! See you soon.")).toBeVisible();
  await expect.poll(() => buddy.closed).toBe(true);
  await expect(sheet.getByTestId("chats-left")).toHaveText("Chats left today: 4");
});

test("the voice buddy: each fox on home alive its own way; on a phone, the corner button comes back only when the card is away", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 560 });
  await mockApi(page);
  await mockBuddy(page);
  await seed(page);
  await open(page);
  // The greeting's fox is Noto's still drawing with moves of its own, so it never plays the buddy's loop in step.
  await expect(page.locator("main section").first().locator("[data-alive] [data-still]")).toHaveCount(1);
  await expect(page.getByTestId("buddy-card").locator("[data-alive] [data-still]")).toHaveCount(0);
  // A short phone: the card starts below the fold, so the corner button shows the way to the buddy.
  await expect(page.getByTestId("talk-to-buddy")).toBeVisible();
  await page.getByTestId("buddy-card").scrollIntoViewIfNeeded();
  await expect(page.getByTestId("talk-to-buddy")).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByTestId("talk-to-buddy")).toBeVisible();
  await page.getByTestId("talk-to-buddy").click();
  await expect(page.getByTestId("buddy").getByRole("button", { name: /Spelling game/ })).toBeVisible(); // from the corner, the choice
  await page.getByTestId("buddy").getByRole("button", { name: "Close", exact: true }).click();
  // A wide screen never shows it: the card is right there.
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(page.getByTestId("talk-to-buddy")).toBeHidden();
});

test("the voice buddy: tapping the animal on its card opens all five choices, as 'Talk with me!' did", async ({ page }) => {
  await mockApi(page);
  const buddy = await mockBuddy(page);
  await seed(page);
  await open(page);
  await page.getByTestId("buddy-card-animal").click();
  const sheet = page.getByTestId("buddy");
  await expect(sheet.getByRole("group").getByRole("button")).toHaveText([/Let's just talk/, /Quiz me/, /Read me a page/, /Spelling game/, /The story so far/]);
  await expect(sheet.getByTestId("chats-left")).toHaveText("Chats left today: 5");
  expect(buddy.urlCalls).toBe(0); // nothing starts until the child picks
});

test("on a laptop, the sidebar's shelf button scrolls home down to the shelf", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await mockApi(page);
  await mockBuddy(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Close the story" }).click();
  const shelf = page.getByRole("heading", { name: "Asha's shelf" });
  await expect(shelf).not.toBeInViewport(); // under the page card and the buddy card
  await page.getByRole("button", { name: "Asha's shelf" }).click();
  await expect(shelf).toBeInViewport();
  await expect(shelf).toBeFocused();
  await expect(page.getByRole("button", { name: `Open ${kit.title}` })).toBeInViewport();
});

test("the voice buddy: no chats left today means no new chat", async ({ page }) => {
  await mockApi(page);
  const buddy = await mockBuddy(page);
  await page.addInitScript(() => {
    const day = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
    localStorage.setItem("kahani-saathi:buddy-chats", JSON.stringify({ day, count: 5 }));
  });
  await seed(page);
  await open(page);
  await page.getByTestId("buddy-card").getByRole("button", { name: /Let's just talk/ }).click();
  const sheet = page.getByTestId("buddy");
  await expect(sheet.getByRole("alert")).toHaveText("That's all our chats for today. See you tomorrow!");
  await expect(sheet.getByTestId("chats-left")).toHaveText("Chats left today: 0");
  await expect(sheet.getByRole("button", { name: /Spelling game/ })).toBeDisabled();
  expect(buddy.urlCalls).toBe(0);
});

test("a wrong quiz answer gets an amber hint and a second try, then the answer is shown", async ({ page }) => {
  await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await throughStory(page);
  await page.getByRole("button", { name: /That's right/ }).click();
  await expect(page.getByText("Got you! I mixed it up.")).toBeVisible();
  await page.getByRole("button", { name: "Quiz time" }).click();
  await page.getByRole("button", { name: "Easy", exact: true }).click();

  const first = questionsFor(kit.quiz, "easy")[0];
  const wrong = first.options.map((_, i) => i).filter((i) => i !== first.answer);
  await page.getByRole("button", { name: first.options[wrong[0]], exact: true }).click();
  await expect(page.getByRole("button", { name: first.options[wrong[0]], exact: true })).toHaveAttribute("data-state", "try");
  await expect(page.getByText("Almost! Think about the story, then try once more.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeDisabled();

  await page.getByRole("button", { name: first.options[wrong[1]], exact: true }).click();
  await expect(page.getByRole("button", { name: first.options[first.answer], exact: true })).toHaveAttribute("data-state", "right");
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeEnabled();
});

test("a typed page skips the scan, and a grown-up's fixes reach 105B", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await page.getByRole("button", { name: "Type it" }).click();
  await page.getByLabel("Page text").fill("Once upon a time a thirsty crow found a pitcher with very little water in it.");
  await page.getByRole("button", { name: "Use this text" }).click();
  await page.getByLabel("Text of page 1").fill("Once upon a time a thirsty crow found a pitcher. (fixed by a parent)");
  await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
  await page.getByRole("button", { name: "Just this page" }).click();
  await expect(page.getByTestId("greeting")).toBeVisible();
  expect(mocks.scanCalls).toBe(0);
  expect(mocks.kitRequests[0].book).toBeUndefined();
  expect(mocks.kitRequests[0].pages).toEqual(["Once upon a time a thirsty crow found a pitcher. (fixed by a parent)"]);
});

test("running out of credits shows a clear message and goes back to the camera", async ({ page }) => {
  await mockApi(page, { scanError: { status: 402, error: "The Sarvam credits for this demo have run out. Please try again later." } });
  await seed(page);
  await open(page);
  await page.getByRole("button", { name: "Snap a page" }).click();
  await page.getByTestId("photo-input").setInputFiles(PAGE_PHOTO);
  await page.getByRole("button", { name: "Read this page" }).click();
  // Next.js has its own (empty) alert region for route changes, so match ours by its text.
  await expect(page.getByRole("alert").filter({ hasText: /credits for this demo have run out/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Snap the page" })).toBeVisible();
});

test("the hero says hello by itself, and hearing it again costs nothing", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);

  await expect.poll(() => mocks.speakRequests.length).toBe(1);
  expect(mocks.speakRequests[0]).toEqual({ text: kit.greeting, language: "hi-IN", gender: "male" }); // the crow is "he"

  // The 0.1 s clip ends, the button is ready again, and replaying uses the saved audio.
  const listen = page.getByRole("button", { name: `Listen to ${kit.host}` });
  await expect(listen).toHaveAttribute("data-state", "idle");
  await listen.click();
  await expect(listen).not.toHaveAttribute("data-state", "error");
  expect(mocks.speakRequests).toHaveLength(1);
});

test("leaving a screen while the hero's voice is still loading keeps it quiet", async ({ page }) => {
  // Bulbul answers slowly; the child (or a parent adding a child) leaves the greeting before it arrives.
  await page.addInitScript(() => {
    const w = window as unknown as { plays: number };
    w.plays = 0;
    const play = HTMLMediaElement.prototype.play;
    // Count voices only: the camera's live <video> also calls play() on the snap screen.
    HTMLMediaElement.prototype.play = function () { if (this instanceof HTMLAudioElement) w.plays++; return play.call(this); };
  });
  const mocks = await mockApi(page, { speakDelayMs: 4000 }); // long enough that closing always wins, even on a busy machine
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await expect.poll(() => mocks.speakRequests.length).toBe(1);
  await page.getByRole("button", { name: "Close the story" }).click();
  await expect(page.getByRole("heading", { name: "Asha!" })).toBeVisible();
  await page.waitForTimeout(5000); // the slow voice has arrived by now
  expect(await page.evaluate(() => (window as unknown as { plays: number }).plays)).toBe(0);
});

test("a young reader hears the story one card at a time, each read aloud by itself, and the last card's button glows", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Tell me the story" }).click();
  await expect(page.getByTestId("card-text")).toHaveText(cardLine(kit.events[0]));
  await expect.poll(() => mocks.speakRequests.some((r) => r.text === cardLine(kit.events[0]))).toBe(true); // no tap needed
  expect(mocks.speakRequests.some((r) => r.text === kit.explanation)).toBe(false); // told once, as cards
  await expect(page.getByTestId("listen")).toHaveCount(0); // each card has its own speaker
  for (let i = 1; i < kit.events.length; i++) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByTestId("card-text")).toHaveText(cardLine(kit.events[i]));
  }
  await expect.poll(() => mocks.speakRequests.filter((r) => kit.events.some((e) => cardLine(e) === r.text)).length).toBe(kit.events.length);
  // The last card goes straight on to the new words: no second retelling.
  await expect(page.getByRole("button", { name: "New words" })).toHaveAttribute("data-nudge", "true", { timeout: 10_000 });
});

test("changing the language mid-story retells it in the new language", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: /^Language: / }).click();
  await page.getByRole("radio", { name: /தமிழ்/ }).click();
  await expect(page.getByTestId("greeting")).toHaveAttribute("lang", "ta");
  expect(mocks.kitRequests).toHaveLength(2);
  expect(mocks.kitRequests[1]).toEqual({ pages: [PAGE_TEXT], childLanguage: "ta-IN", childAge: 8, bookLanguage: "en-IN" });
});

test("changing the language keeps the child on the same step, and switching back costs no new call", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Tell me the story" }).click();
  const onStory = page.locator("main[data-step='Story']");
  await expect(onStory).toBeVisible();

  // The new kit takes a moment: the story stays underneath a small note, not the full "getting ready" screen.
  await page.route("**/api/page-kit", async (route) => {
    await new Promise((r) => setTimeout(r, 800));
    return route.fallback();
  });
  await page.getByRole("button", { name: /^Language: / }).click();
  await page.getByRole("radio", { name: /தமிழ்/ }).click();
  await expect(page.getByTestId("switching")).toBeVisible();
  await expect(onStory).toBeVisible();
  await expect(page.getByTestId("switching")).toBeHidden();
  await expect(page.getByRole("button", { name: /^Language: தமிழ்/ })).toBeVisible();
  await expect(onStory).toBeVisible();
  expect(mocks.kitRequests).toHaveLength(2);

  // Back to Hindi: the page's Hindi kit was kept, so no new call.
  await page.getByRole("button", { name: /^Language: / }).click();
  await page.getByRole("radio", { name: /हिन्दी/ }).click();
  await expect(page.getByRole("button", { name: /^Language: हिन्दी/ })).toBeVisible();
  await expect(onStory).toBeVisible();
  expect(mocks.kitRequests).toHaveLength(2);
});

test("the child teaches the story back by voice, then it lands on their shelf", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await throughStory(page);
  await throughPlayAndQuiz(page);

  // The hero asks whom the child will teach (out loud, without a tap); here, the family listens.
  await expect(page.getByText(`Asha! ${heroLines("hi-IN").teachWho}`)).toBeVisible();
  await expect.poll(() => mocks.speakRequests.some((r) => r.text === `Asha! ${heroLines("hi-IN").teachWho}`)).toBe(true);
  await page.getByRole("button", { name: /Teach my family/ }).click();
  // The hero hands over in Hindi, by name.
  await expect(page.getByText(`Asha! ${heroLines("hi-IN").teach}`)).toBeVisible();
  await page.getByRole("button", { name: "Start telling" }).click();
  // The fake mic can take a few seconds to start the first time; then the real recorder's timer must count.
  await expect(page.getByTestId("rec-time")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("rec-time")).toHaveText(/0:0[1-9]/);
  await page.getByRole("button", { name: /I'm done/ }).click();

  // Dictate wrote it down, with the story's names; the grown-up reads the clean text, the raw words are one tap away.
  await expect(page.getByTestId("retelling")).toHaveText(RETELLING);
  await expect(page.getByTestId("retelling")).toHaveAttribute("lang", "hi");
  await page.getByTestId("exact-words").locator("summary").click();
  await expect(page.getByTestId("exact-words")).toContainText(RETELLING_RAW);
  expect(mocks.dictateRequests).toHaveLength(1);
  expect(mocks.dictateRequests[0].language).toBe("hi-IN");
  expect(mocks.dictateRequests[0].names).toContain(kit.host);
  expect(mocks.dictateRequests[0].audioBytes).toBeGreaterThan(1000); // real recorded audio was sent
  expect(mocks.transcribeRequests).toHaveLength(0);
  // Prism's check: told parts get a tick, missed parts become questions for the grown-up.
  await expect(page.getByTestId("told-count")).toContainText("You taught 2 of 4 parts!");
  await expect(page.getByTestId("ask-back")).toHaveCount(2);
  // Each question for the parent is in the home language first, with the English under it.
  await expect(page.getByTestId("ask-back").locator('[lang="hi"]')).toHaveCount(2);
  await expect(page.getByText(heroLines("hi-IN").askMissed)).toBeVisible();
  // Prism checks the raw words, never the cleaned-up text.
  expect(mocks.checkRequests[0].retelling).toBe(RETELLING_RAW);
  expect(mocks.checkRequests[0].events.map((e) => e.id)).toEqual(["e1", "e2", "e3", "e4"]);

  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByRole("heading", { name: "Story star, Asha!" })).toBeVisible();
  await expect(page.getByText("Taught 2 of 4 parts")).toBeVisible();
  // The parent's card is in the home language: what happened, and questions to ask at dinner.
  await page.getByText(heroLines("hi-IN").grownUps).click();
  await expect(page.getByTestId("grown-up-events").locator('[lang="hi"]')).toHaveCount(4);
  await expect(page.getByTestId("dinner-question").locator('[lang="hi"]')).toHaveText(kit.events.slice(0, 3).map((e) => e.askBackHome!));
  await page.getByRole("button", { name: "Back to the shelf" }).click();
  await expect(page.getByRole("button", { name: `Open ${kit.title}` })).toContainText("Taught 2/4");
});

test("a child without a mic can type the retelling instead", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await throughStory(page);
  await throughPlayAndQuiz(page);
  await expect(page.getByTestId("where-now")).toHaveText("Step 5/5: Teach");
  await expect(page.getByTestId("where-next")).toHaveText("The last step");
  await page.getByRole("button", { name: /Teach my family/ }).click();
  await page.getByRole("button", { name: "Type it instead" }).click();
  await page.getByLabel("Your retelling").fill("कौआ प्यासा था और उसने कंकड़ डाले।");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByTestId("retelling")).toHaveText("कौआ प्यासा था और उसने कंकड़ डाले।");
  expect(mocks.transcribeRequests).toHaveLength(0);
  await expect(page.getByTestId("told-count")).toContainText("2 of 4");
});

test("teach the hero: a child alone teaches the crow, the crow asks about the missed parts, and the grown-ups find a note", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await throughStory(page);
  await throughPlayAndQuiz(page);
  const host = kit.characters.find((c) => c.name === kit.host)!;
  await page.getByRole("button", { name: new RegExp(`Teach ${host.name}`) }).click();
  // The hero is the student now: it can't remember its own story.
  await expect(page.getByText(`Asha! ${heroLines("hi-IN").teachHero}`)).toBeVisible();
  await page.getByRole("button", { name: "Type it instead" }).click();
  await page.getByLabel("Your retelling").fill("कौआ प्यासा था और उसने कंकड़ डाले।");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByTestId("told-count")).toContainText("You taught 2 of 4 parts!");
  // The crow asks the child about the two parts left out, in Hindi; no questions for a parent here.
  const wonders = page.getByTestId("hero-wonders");
  await expect(wonders).toContainText(heroLines("hi-IN").heroWonders);
  for (const e of [kit.events[1], kit.events[3]]) await expect(wonders).toContainText(e.askBackHome!);
  await expect(page.getByTestId("ask-back")).toHaveCount(0);
  expect(mocks.checkRequests).toHaveLength(1);

  // Back on the shelf: a note for the grown-ups, with the same two questions.
  await page.getByRole("button", { name: "Finish" }).click();
  await page.getByRole("button", { name: "Back to the shelf" }).click();
  const note = page.getByTestId("grown-up-note");
  await expect(note).toHaveCount(1);
  await expect(note).toContainText("Asha taught");
  await expect(note).toContainText("2/4 parts");
  await expect(note.locator('li [lang="hi"]')).toHaveText([kit.events[1].askBackHome!, kit.events[3].askBackHome!]);
  // "Got it" puts it away, for good.
  await note.getByRole("button", { name: "Got it" }).click();
  await expect(note).toHaveCount(0);
  // Saved on the phone (IndexedDB) before the page goes away.
  await expect.poll(() => page.evaluate(() => new Promise((resolve) => {
    const open = indexedDB.open("keyval-store");
    open.onsuccess = () => {
      const read = open.result.transaction("keyval").objectStore("keyval").get("kahani-saathi:shelf");
      read.onsuccess = () => resolve((read.result ?? []).map((e: { taught?: { seen?: boolean } }) => e.taught?.seen ?? null));
    };
  })), { timeout: 5000 }).toEqual([true]);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Asha!" })).toBeVisible();
  await expect(page.getByTestId("grown-up-note")).toHaveCount(0);
});

test("two children on one phone: pick who is reading", async ({ page }) => {
  await seed(page, [ASHA, { id: "kabir", name: "Kabir", avatar: "🦁", language: "ta-IN", age: 6 }], null);
  await open(page);
  await expect(page.getByRole("heading", { name: "Who's reading tonight?" })).toBeVisible();
  await page.getByRole("button", { name: /Kabir/ }).click();
  await expect(page.getByRole("heading", { name: "Kabir!" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Language: தமிழ்/ })).toBeVisible();
});

test("the landing page leads into the app and to the demo video", async ({ page }) => {
  await page.goto("/");
  const demo = page.getByRole("link", { name: "Watch the demo" });
  await expect(demo).toHaveAttribute("href", /^https:\/\/drive\.google\.com\/file\/d\/1bpDH4Ru8UfsSKDvmPnVkN85yRPZ1I9sq\//);
  await expect(demo).toHaveAttribute("target", "_blank");
  await page.getByRole("link", { name: "Start reading" }).first().click();
  await expect(page).toHaveURL(/\/read$/);
  await expect(page.getByRole("heading", { name: "Who's reading tonight?" })).toBeVisible();
});

/** Opens the grown-ups' area from home and holds the lock for two seconds. */
test("start over: a grown-up deletes everything on the phone, and the app sets up from the beginning", async ({ page }) => {
  await mockApi(page);
  // Seeded once (not on every load), so the reload after starting over shows what is really left.
  await page.addInitScript((profile) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("kahani-saathi:profiles", JSON.stringify([profile]));
    localStorage.setItem("kahani-saathi:active-profile", profile.id);
    localStorage.setItem("kahani-saathi:settings", JSON.stringify({ theme: "night" }));
    localStorage.setItem("kahani-saathi:buddy-chats", JSON.stringify({ day: "2026-12-27", count: 3 }));
  }, ASHA);
  await open(page);
  await openGrownUps(page);
  const area = page.getByRole("region", { name: "Start over" });
  await area.getByRole("button", { name: "Delete everything" }).click();
  await expect(area.getByRole("alertdialog", { name: "Delete everything?" })).toBeVisible();
  await area.getByRole("button", { name: "Keep" }).click(); // changing your mind keeps everything
  await expect(page.getByText("Asha", { exact: true }).first()).toBeVisible();
  await area.getByRole("button", { name: "Delete everything" }).click();
  await area.getByRole("button", { name: "Yes, delete everything" }).click();

  await expect(page.getByRole("heading", { name: "Who's reading tonight?" })).toBeVisible();
  const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("kahani-saathi:")).sort());
  expect(left).toEqual(["kahani-saathi:buddy-chats"]); // the buddy's daily count stays
});

/** Taps "Grown-ups": in the sidebar on a wide screen, in the menu on a phone. */
async function tapGrownUps(page: Page) {
  const menu = page.getByRole("button", { name: "Menu" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("button", { name: "Grown-ups" }).first().click();
}

async function openGrownUps(page: Page) {
  await tapGrownUps(page);
  const lock = page.getByRole("button", { name: "Hold for two seconds to open" });
  await lock.click(); // a quick tap is not enough
  await expect(lock).toBeVisible();
  await lock.hover();
  await page.mouse.down();
  await page.waitForTimeout(2300);
  await page.mouse.up();
  await expect(page.getByRole("heading", { name: "Children" })).toBeVisible();
}

test("grown-ups can change a child and remove one, behind a hold-to-open gate", async ({ page }) => {
  const mocks = await mockApi(page);
  const RAVI = { id: "ravi", name: "Ravi", avatar: "🐼", language: "ta-IN", age: 6 };
  await seed(page, [ASHA, RAVI], "asha");
  await open(page);
  // Asha reads one story, so removing her has something to take with it.
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Close the story" }).click();
  await openGrownUps(page);
  await expect(page.getByTestId("parent-child")).toHaveCount(2);
  await expect(page.getByTestId("parent-child").first()).toContainText("1 story");

  // Change Ravi: new name, Marathi at home.
  await page.getByRole("button", { name: "Change Ravi" }).click();
  await expect(page.getByRole("heading", { name: "Change Ravi" })).toBeVisible();
  await page.getByPlaceholder("Aarav").fill("Ravi K");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("radio", { name: "मराठी" }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("parent-child").nth(1)).toContainText("Ravi K");
  await expect(page.getByTestId("parent-child").nth(1)).toContainText("मराठी");

  // Remove Asha: asks first, then she and her story are gone, and Ravi K is the one reading.
  await page.getByRole("button", { name: "Remove Asha" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Remove Asha and 1 story?");
  await page.getByRole("button", { name: "Remove Asha", exact: true }).last().click();
  await expect(page.getByTestId("parent-child")).toHaveCount(1);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("kahani-saathi:profiles") ?? "[]"));
  expect(saved.map((p: { name: string }) => p.name)).toEqual(["Ravi K"]);
  await page.getByRole("button", { name: "Close the grown-ups' area" }).click();
  // The lock closes again behind them: the next visit needs the hold again.
  await tapGrownUps(page);
  await expect(page.getByRole("button", { name: "Hold for two seconds to open" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Children" })).toHaveCount(0);
  await page.getByRole("button", { name: "Close the grown-ups' area" }).click();
  await expect(page.getByRole("heading", { name: "Ravi K!" })).toBeVisible();
  await expect(page.getByText("No stories yet")).toBeVisible();
  expect(mocks.kitRequests).toHaveLength(1);
});

test("a backup saved on one phone restores the children and stories on another", async ({ page, browser }) => {
  await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Close the story" }).click();
  await openGrownUps(page);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save a backup" }).click();
  const file = await (await download).path();

  // A fresh phone with a different child already on it.
  const other = await browser.newPage();
  await mockApi(other);
  await seed(other, [{ id: "meera", name: "Meera", avatar: "🐼", language: "mr-IN", age: 7 }]);
  await open(other);
  await openGrownUps(other);
  await other.getByTestId("restore-input").setInputFiles(file);
  await expect(other.getByRole("status")).toHaveText("Restored 1 child and 1 story.");
  await expect(other.getByTestId("parent-child")).toHaveCount(2);
  // Restoring again adds nothing twice.
  await other.getByTestId("restore-input").setInputFiles(file);
  await expect(other.getByRole("status")).toHaveText("Restored 0 children and 0 stories.");
  await other.close();
});

test("the child can go back to any step reached, and forward again, even after the quiz", async ({ page }) => {
  await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  // At the start only the current step exists: nothing ahead can be tapped yet.
  await expect(page.getByRole("button", { name: "Go to Quiz" })).toHaveCount(0);
  await throughStory(page);
  await throughPlayAndQuiz(page);
  await expect(page.locator("[data-step]")).toHaveAttribute("data-step", "Teach");

  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.locator("[data-step]")).toHaveAttribute("data-step", "Quiz");
  await page.getByRole("button", { name: "Go to Meet" }).click();
  await expect(page.getByTestId("greeting")).toHaveText(kit.greeting);
  await page.getByRole("button", { name: "Go to Teach" }).click();
  await expect(page.locator("[data-step]")).toHaveAttribute("data-step", "Teach");
  await expect(page.getByRole("button", { name: /Teach my family/ })).toBeVisible();
});

test("explains: the hero says what the page means, and answers the child's own questions aloud", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Tell me the story" }).click();
  await page.getByRole("radio", { name: `${kit.host} explains the page` }).click();
  await expect(page.getByTestId("meaning-text")).toContainText(kit.meaning!.split("।")[0]);
  await page.getByRole("button", { name: `Listen to ${kit.host}` }).click();
  await expect.poll(() => mocks.speakRequests.some((r) => r.text === kit.meaning)).toBe(true);

  const question = kit.wonder![0];
  await page.getByRole("button", { name: question.q }).click();
  await expect(page.getByTestId("wonder-answer")).toContainText(question.a);
  await expect.poll(() => mocks.speakRequests.at(-1)).toEqual({ text: question.a, language: "hi-IN", gender: "male" });
});

test("if Dictate is down, Saaras writes the retelling down and the child's turn still works", async ({ page }) => {
  const mocks = await mockApi(page, { dictateDown: true });
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await throughStory(page);
  await throughPlayAndQuiz(page);
  await page.getByRole("button", { name: /Teach my family/ }).click();
  await page.getByRole("button", { name: "Start telling" }).click();
  await expect(page.getByTestId("rec-time")).toHaveText(/0:0[1-9]/, { timeout: 15_000 });
  await page.getByRole("button", { name: /I'm done/ }).click();
  await expect(page.getByTestId("retelling")).toHaveText(RETELLING);
  await expect(page.getByTestId("told-count")).toContainText("You taught 2 of 4 parts!");
  expect(mocks.dictateRequests).toHaveLength(1);
  expect(mocks.transcribeRequests).toHaveLength(1);
  expect(mocks.checkRequests[0].retelling).toBe(RETELLING);
  await expect(page.getByTestId("exact-words")).toHaveCount(0); // Saaras has no separate clean text
});

test("repeat after me: the hero reads the book's own sentence, the child says it back, and gets a gentle check", async ({ page }) => {
  const mocks = await mockApi(page, { heard: ["it was a hot summer day", "it was a hot summer day"] });
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Tell me the story" }).click();
  await page.getByRole("radio", { name: "Repeat after me" }).click();

  // The book is English, so the hero reads in English (the title line is skipped).
  const sentence = page.getByTestId("repeat-sentence");
  await expect(sentence).toHaveText("It was a hot summer day.");
  await expect(sentence).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: `${kit.host} reads it` }).click();
  await expect.poll(() => mocks.speakRequests.at(-1)).toEqual({ text: "It was a hot summer day.", language: "en-IN", gender: "male" });

  const sayIt = async () => {
    await page.getByRole("button", { name: "Say it" }).click();
    await expect(page.getByText("Listening…")).toBeVisible();
    await page.waitForTimeout(1200);
    await page.getByRole("button", { name: "I'm done" }).click();
  };
  await sayIt();
  await expect(page.getByTestId("repeat-result")).toContainText("Perfect!");
  expect(mocks.transcribeRequests.at(-1)?.language).toBe("en-IN");
  expect(mocks.dictateRequests).toHaveLength(0); // exact words matter here: Saaras, not Dictate

  // A sentence said quite differently is never "wrong": the hero asks for one more try.
  await page.getByRole("button", { name: "Next sentence" }).click();
  await expect(sentence).toHaveText("A crow had been flying for a long time, and he was very thirsty.");
  await sayIt();
  await expect(page.getByTestId("repeat-result")).toContainText("Let's listen again and try once more.");

  // The story cards show grown-ups the book's own sentence each event comes from.
  await page.getByRole("radio", { name: /tells the story/ }).click();
  await page.getByRole("button", { name: "English for grown-ups" }).click();
  await expect(page.getByTestId("book-line")).toContainText("very thirsty");
});

test("books: a page goes into a new book, the next page goes straight in with the story so far, and a grown-up can pick the hero", async ({ page }) => {
  const mocks = await mockApi(page);
  await seed(page);
  await open(page);

  // Page 1: "Is this from a book?" → a new book, named from the page's title line, page 1.
  await page.getByRole("button", { name: "Snap a page" }).click();
  await page.getByTestId("photo-input").setInputFiles(PAGE_PHOTO);
  await page.getByRole("button", { name: "Read this page" }).click();
  await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
  await expect(page.getByRole("heading", { name: "Is this from a book?" })).toBeVisible();
  await page.getByRole("button", { name: "A new book" }).click();
  await expect(page.getByLabel("The book's name")).toHaveValue("The Thirsty Crow");
  await page.getByLabel("Page number").fill("1");
  await page.getByRole("button", { name: "Tell Asha the story" }).click();
  await expect(page.getByTestId("greeting")).toHaveText(kit.greeting);
  expect(mocks.kitRequests[0].book).toEqual({ title: "The Thirsty Crow", storySoFar: [], characters: [] });

  // The shelf shows the book; its page shows the story so far.
  await page.getByRole("button", { name: "Close the story" }).click();
  await page.getByRole("button", { name: "Open the book The Thirsty Crow" }).click();
  await expect(page.getByRole("heading", { name: "The Thirsty Crow" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open page 1" })).toContainText(kit.events[0].childText);

  // A grown-up picks the crow to tell the whole book.
  await page.getByRole("button", { name: "For grown-ups" }).click();
  await page.getByRole("radio", { name: new RegExp(kit.host) }).click();
  await expect(page.getByRole("radio", { name: new RegExp(kit.host) })).toHaveAttribute("aria-checked", "true");

  // Page 2 goes straight into the book (no question), numbered 2, and 105B hears page 1's events.
  await page.getByRole("button", { name: "Read the next page" }).click();
  await expect(page.getByTestId("next-book-page")).toHaveText("Page 2 of The Thirsty Crow");
  await page.getByTestId("photo-input").setInputFiles(PAGE_PHOTO);
  await page.getByRole("button", { name: "Read this page" }).click();
  await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
  await expect(page.getByTestId("greeting")).toBeVisible();
  expect(mocks.kitRequests[1].book).toEqual({ title: "The Thirsty Crow", storySoFar: kit.events.map((e) => e.text), characters: kit.characters.map((c) => c.name), hero: kit.host });

  await page.getByRole("button", { name: "Close the story" }).click();
  await expect(page.getByRole("button", { name: "Open the book The Thirsty Crow" })).toContainText("2 pages");

  // The book survives a reload, and a grown-up can remove it with its pages.
  await page.reload();
  await page.getByRole("button", { name: "Open the book The Thirsty Crow" }).click();
  await page.getByRole("button", { name: "For grown-ups" }).click();
  await page.getByRole("button", { name: "Remove this book" }).click();
  await page.getByRole("button", { name: "Remove the book" }).click();
  await expect(page.getByText("No stories yet.")).toBeVisible();
});

test("grown-ups can change the app language, and the whole app follows", async ({ page }) => {
  await seed(page);
  await open(page);
  await openGrownUps(page);
  await page.getByTestId("app-language").click();
  await page.getByRole("dialog").getByRole("radio", { name: /हिन्दी/ }).click();
  await expect(page.getByRole("heading", { name: hi["parent.backup"] })).toBeVisible();
  await page.getByRole("button", { name: hi["parent.closeArea"] }).click();
  await expect(page.getByRole("heading", { name: hi["home.which"] })).toBeVisible();
  await expect(page.getByRole("button", { name: hi["home.snap"] })).toBeVisible();
  // Kept for the next visit.
  await page.reload();
  await expect(page.getByRole("heading", { name: hi["home.which"] })).toBeVisible();
});

test("morning or night: a grown-up can fix the sky, it stays after a reload, and the landing page follows it", async ({ page }) => {
  await seed(page);
  await open(page);
  await openGrownUps(page);
  const html = page.locator("html");
  await page.getByRole("radio", { name: "Morning" }).click();
  await expect(html).toHaveAttribute("data-theme", "morning");
  await expect(page.getByRole("button", { name: /Follow the clock/ })).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "morning"); // set before the first paint
  await page.goto("/");
  await expect(html).toHaveAttribute("data-theme", "morning"); // the landing page follows the same choice
  await page.getByRole("button", { name: "Open the menu" }).click();
  await page.getByRole("radio", { name: "Night" }).click();
  await expect(html).not.toHaveAttribute("data-theme", "morning");
  await open(page);
  await expect(html).not.toHaveAttribute("data-theme", "morning");
});

test("by the clock: morning at 8:30 am and night at 8:30 pm, in the app and on the landing page", async ({ page }) => {
  await seed(page);
  const html = page.locator("html");
  await page.clock.setFixedTime(new Date("2026-12-26T08:30:00"));
  await open(page);
  await expect(html).toHaveAttribute("data-theme", "morning");
  await page.goto("/");
  await expect(html).toHaveAttribute("data-theme", "morning");
  await page.clock.setFixedTime(new Date("2026-12-26T20:30:00"));
  await page.reload();
  await expect(html).not.toHaveAttribute("data-theme", "morning");
  // Picking a look turns the clock off; the clock button turns it back on.
  await page.setViewportSize({ width: 1280, height: 800 });
  const clock = page.getByRole("button", { name: /Follow the clock/ });
  await expect(clock).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("radio", { name: "Morning" }).click();
  await expect(clock).toHaveAttribute("aria-pressed", "false");
  await expect(html).toHaveAttribute("data-theme", "morning");
  await clock.click();
  await expect(clock).toHaveAttribute("aria-pressed", "true");
  await expect(html).not.toHaveAttribute("data-theme", "morning"); // 8:30 pm: night again
});

test("landing: the top bar reaches every section, and tapping a language plays the crow's hello in it", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { heard: string[] };
    w.heard = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { w.heard.push(this.currentSrc || this.src); return play.call(this); };
  });
  await page.setViewportSize({ width: 1280, height: 800 }); // the full top bar
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Kahani Saathi" });
  for (const [name, id] of [["How it works", "how"], ["Languages", "languages"], ["For parents", "parents"], ["Demo", "demo"]]) {
    await expect(nav.getByRole("link", { name })).toHaveAttribute("href", `#${id}`);
    await expect(page.locator(`section#${id}`)).toHaveCount(1);
  }
  await expect(nav.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/RajRudra06/sarvam-hackathon-2026");
  await expect(page.getByRole("heading", { name: "Reading, together." })).toBeVisible();

  await nav.getByRole("link", { name: "Languages" }).click();
  const clip = page.waitForResponse((r) => r.url().endsWith("/hello/ta-IN.mp3"));
  await page.getByRole("button", { name: "தமிழ்" }).click();
  expect([200, 206]).toContain((await clip).status()); // 206: browsers fetch audio in ranges
  await expect(page.getByTestId("hello-text")).toHaveText("வணக்கம் நண்பா! நான் காகம்.");
  await expect(page.getByRole("button", { name: "தமிழ்" })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => page.evaluate(() => (window as unknown as { heard: string[] }).heard)).toEqual([expect.stringMatching(/\/hello\/ta-IN\.mp3$/)]);

  // On a phone the same links fold into a menu.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(nav.getByRole("link", { name: "For parents" })).toBeHidden();
  await nav.getByRole("button", { name: "Open the menu" }).click();
  await nav.getByRole("link", { name: "For parents" }).click();
  await expect(page).toHaveURL(/#parents$/);
  await expect(nav.getByRole("button", { name: "Open the menu" })).toBeVisible(); // the menu closed again
});

test("sidebar on wide screens: this child's books open from it, the sky switches, and About opens; phones find it all in the menu", async ({ page }) => {
  await mockApi(page);
  await seed(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const sidebar = page.getByRole("complementary", { name: "Kahani Saathi" });
  await expect(sidebar.getByRole("group", { name: "Books" })).toHaveCount(0); // no books yet

  await sidebar.getByRole("button", { name: "New page" }).click();
  await page.getByTestId("photo-input").setInputFiles(PAGE_PHOTO);
  await page.getByRole("button", { name: "Read this page" }).click();
  await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
  await page.getByRole("button", { name: "A new book" }).click();
  await page.getByLabel("Page number").fill("1");
  await page.getByRole("button", { name: "Tell Asha the story" }).click();
  await page.getByRole("button", { name: "Close the story" }).click();

  const book = sidebar.getByRole("group", { name: "Books" }).getByRole("button", { name: /The Thirsty Crow/ });
  await expect(book).toContainText("1 page");
  await expect(sidebar.getByRole("button", { name: "Asha's shelf" })).toHaveAttribute("aria-current", "page");
  await book.click();
  await expect(page.getByRole("button", { name: "Read the next page" })).toBeVisible();
  await expect(book).toHaveAttribute("aria-current", "page");

  const html = page.locator("html");
  await sidebar.getByRole("radio", { name: "Night" }).click();
  await expect(html).not.toHaveAttribute("data-theme", "morning");
  await sidebar.getByRole("radio", { name: "Morning" }).click();
  await expect(html).toHaveAttribute("data-theme", "morning");

  await sidebar.getByRole("button", { name: "About Kahani Saathi" }).click();
  const about = page.getByRole("dialog", { name: "About Kahani Saathi" });
  await expect(about).toContainText("Bulbul");
  await expect(about.getByRole("link", { name: "Code on GitHub" })).toHaveAttribute("href", "https://github.com/RajRudra06/sarvam-hackathon-2026");
  await page.keyboard.press("Escape");
  await expect(about).toHaveCount(0);

  // Phones have no sidebar: the menu button in the top bar opens all of it, and a choice closes the menu.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(sidebar).toBeHidden();
  await open(page); // back to the shelf, where the phone's top bar is
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await menu.getByRole("button", { name: "About Kahani Saathi" }).click();
  await expect(menu).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "About Kahani Saathi" })).toBeVisible();
});

test("on a phone, the menu holds everything the sidebar has, and takes you to the shelf", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await mockApi(page);
  await mockBuddy(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Close the story" }).click();
  // The top bar stays one line on a small phone: the name, the hero's language, the child, the menu.
  const bar = (await page.getByRole("button", { name: "Menu" }).boundingBox())!;
  const logo = (await page.getByRole("link", { name: "कहानी साथी" }).first().boundingBox())!;
  expect(logo.height).toBeLessThan(40);
  expect(bar.x + bar.width).toBeLessThanOrEqual(360);

  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(page.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "true");
  for (const name of ["New page", "Asha's shelf", "Add a child", "Grown-ups", "About Kahani Saathi"]) await expect(menu.getByRole("button", { name })).toBeVisible();
  await expect(menu.getByRole("radiogroup")).toBeVisible(); // the sky
  await expect(menu.getByText("The hero speaks")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);

  // The shelf: the menu closes and home scrolls down to it.
  await page.getByRole("button", { name: "Menu" }).click();
  await menu.getByRole("button", { name: "Asha's shelf" }).click();
  await expect(menu).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Asha's shelf" })).toBeInViewport();
});

test("older readers (9+): the story starts at the telling, opens on 'explains', and offers the tricky quiz first", async ({ page }) => {
  await mockApi(page);
  await seed(page, [{ ...ASHA, age: 10 }], "asha");
  await open(page);
  await page.getByRole("button", { name: "Snap a page" }).click();
  await page.getByTestId("photo-input").setInputFiles(PAGE_PHOTO);
  await page.getByRole("button", { name: "Read this page" }).click();
  await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
  await page.getByRole("button", { name: "Just this page" }).click();
  await expect(page.locator("[data-step]")).toHaveAttribute("data-step", "Story");
  await expect(page.getByRole("radio", { name: /explains the page/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("meaning-text")).toBeVisible();
  // The hello is still there, one tap back.
  await page.getByRole("button", { name: "Go to Meet" }).click();
  await expect(page.getByTestId("greeting")).toHaveText(kit.greeting);
  await page.getByRole("button", { name: "Go to Story" }).click();
  // An older reader gets the whole telling at once, with a play button that says what it reads.
  await page.getByRole("radio", { name: /tells the story/ }).click();
  await expect(page.getByTestId("story-cards")).toHaveCount(0);
  await expect(page.getByTestId("listen")).toHaveText(`Listen to ${kit.host}`);
  // Heard once is enough: the step goes straight on to the new words.
  await page.getByRole("button", { name: "New words" }).click();
  await page.getByRole("button", { name: "Next: spot the mix-up" }).click();
  await page.getByRole("button", { name: /That's wrong!/ }).click();
  await page.getByRole("button", { name: "Quiz time" }).click();
  const levels = page.locator("button.answer");
  await expect(levels).toHaveText(["Tricky", "Easy"]);
  await expect(levels.first()).toHaveAttribute("data-suggested", "true");
});

test("each story card draws its own moment: 105B's scene, the hero in it, the hero's own line", async ({ page }) => {
  await mockApi(page);
  await seed(page, [{ ...ASHA, age: 6 }]);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Tell me the story" }).click();
  const scene = page.getByTestId("story-card").getByTestId("scene");
  // Card 1: the crow flies over the hot sky, as 105B described it; the line is the crow's own "I".
  await expect(scene).toHaveAttribute("data-place", kit.events[0].scene!.place);
  await expect(scene).toHaveAttribute("data-weather", "hot");
  await expect(page.getByTestId("card-text")).toHaveText(kit.events[0].says!);
  await expect(scene.getByTestId("scene-actor")).toHaveCount(1);
  // Card 3: in the garden, the pebbles drop into the pot, which stayed from the card before.
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(scene).toHaveAttribute("data-place", "garden");
  await expect(scene.getByTestId("scene-prop")).toHaveCount(4); // the pot and three pebbles
  await expect(scene.locator("img").first()).toHaveAttribute("src", /fonts\.gstatic\.com\/s\/e\/notoemoji/);
});

test("the hero says hello in their own story's world, alone, with nothing from the story given away", async ({ page }) => {
  await mockApi(page);
  await seed(page, [{ ...ASHA, age: 6 }]);
  await open(page);
  await snapAndConfirm(page);
  const meet = page.getByTestId("meet-scene");
  await expect(meet.getByRole("img", { name: kit.host })).toBeVisible();
  // Where the story starts (the crow's hot sky), the crow alone, and none of the story's things yet.
  await expect(meet.getByTestId("scene")).toHaveAttribute("data-place", kit.events[0].scene!.place);
  await expect(meet.getByTestId("scene")).toHaveAttribute("data-weather", kit.events[0].scene!.weather);
  await expect(meet.getByTestId("scene-actor")).toHaveCount(1);
  await expect(meet.getByTestId("scene-prop")).toHaveCount(0);
  const box = await meet.getByTestId("scene-actor").boundingBox();
  const frame = await meet.boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(frame!.y); // the whole hero is inside the picture
});

test("a story kit made before scenes still gets one per card, read from each card's sentence", async ({ page }) => {
  const old: PageKit = { ...kit, events: kit.events.map(({ scene: _s, says: _l, ...e }) => e) };
  await mockApi(page, { kit: old });
  await seed(page, [{ ...ASHA, age: 6 }]);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Tell me the story" }).click();
  const scene = page.getByTestId("story-card").getByTestId("scene");
  await expect(page.getByTestId("card-text")).toHaveText(old.events[0].childText);
  await expect(scene).toHaveAttribute("data-weather", "hot"); // "thirsty", and the 🥵
  await expect(scene).toHaveAttribute("data-mood", "sad");
  await expect(scene.getByTestId("scene-actor")).toHaveCount(1);
});

test("an older reader's scene follows the hero's voice through the story's moments", async ({ page }) => {
  await mockApi(page);
  await seed(page, [{ ...ASHA, age: 10 }], "asha");
  await open(page);
  await page.getByRole("button", { name: "Snap a page" }).click();
  await page.getByTestId("photo-input").setInputFiles(PAGE_PHOTO);
  await page.getByRole("button", { name: "Read this page" }).click();
  await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
  await page.getByRole("button", { name: "Just this page" }).click();
  const scene = page.getByTestId("story-scene");
  await expect(scene).toBeVisible();
  // The explanation plays by itself; by its end the scene has moved on to the story's last moment.
  await expect(scene).toHaveAttribute("data-moment", String(kit.events.length - 1));
  await expect(scene.getByTestId("scene")).toHaveAttribute("data-place", kit.events.at(-1)!.scene!.place);
  await page.getByRole("radio", { name: /tells the story/ }).click();
  await expect(scene).toBeVisible();
});

test("the grown-ups' recap at the end shows each part with the same small scene as its story card", async ({ page }) => {
  await mockApi(page);
  await seed(page);
  await open(page);
  await snapAndConfirm(page);
  await throughStory(page);
  await throughPlayAndQuiz(page);
  await page.getByRole("button", { name: /Teach my family/ }).click();
  await page.getByRole("button", { name: "Type it instead" }).click();
  await page.getByLabel("Your retelling").fill("कौआ प्यासा था और उसने कंकड़ डाले।");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("button", { name: "Finish" }).click();
  await page.getByText(heroLines("hi-IN").grownUps).click();
  const parts = page.getByTestId("grown-up-event");
  await expect(parts).toHaveCount(kit.events.length);
  const scenes = storyScenes(kit);
  for (const [i, scene] of scenes.entries()) {
    const thumb = parts.nth(i).getByTestId("scene");
    await expect(thumb).toBeVisible();
    await expect(thumb).toHaveAttribute("data-small", "true");
    await expect(thumb).toHaveAttribute("data-place", scene.place);
    await expect(thumb).toHaveAttribute("data-weather", scene.weather);
    await expect(thumb.getByTestId("scene-actor")).toHaveCount(scene.cast.length);
  }
  // Card 3's pot and three pebbles are there too, and the words sit beside their picture.
  await expect(parts.nth(2).getByTestId("scene-prop")).toHaveCount(4);
  await expect(parts.nth(2).locator('[lang="hi"]')).toHaveText(kit.events[2].childText);
  // Shut, the recap's scenes stop moving.
  await page.getByText(heroLines("hi-IN").grownUps).click();
  await expect(parts.first().getByTestId("scene")).toHaveAttribute("data-paused", "true");
});

test("younger readers keep the full flow: the hello first, then the story as told", async ({ page }) => {
  await mockApi(page);
  await seed(page, [{ ...ASHA, age: 6 }], "asha");
  await open(page);
  await snapAndConfirm(page);
  await expect(page.locator("[data-step]")).toHaveAttribute("data-step", "Meet");
  await page.getByRole("button", { name: "Tell me the story" }).click();
  await expect(page.getByRole("radio", { name: /tells the story/ })).toHaveAttribute("aria-checked", "true");
});

// ---------- Checkpoint 3: a parent trying the app for the first time lost the flow on a phone ----------

/** Snap, read and confirm one page, ending on whatever the story opens with. */
async function snapOnly(page: Page, name = "Asha") {
  await page.getByRole("button", { name: "Snap a page" }).click();
  await page.getByTestId("photo-input").setInputFiles(PAGE_PHOTO);
  await page.getByRole("button", { name: "Read this page" }).click();
  await page.getByRole("button", { name: `Yes, tell ${name} the story` }).click();
  await page.getByRole("button", { name: "Just this page" }).click();
}

/** The button is fully on screen while the page is scrolled to the top. */
async function onScreen(page: Page, name: string) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const box = await page.getByRole("button", { name, exact: true }).boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y).toBeGreaterThan(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
}

const overflows = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight + 40);

test("a family's first story opens on the story map, only once, and grown-ups can open it again", async ({ page }) => {
  await mockApi(page);
  await seed(page, [ASHA], ASHA.id, false);
  await open(page);
  await snapOnly(page);
  const map = page.getByTestId("story-map");
  await expect(map.getByRole("heading", { name: "How a story goes" })).toBeVisible();
  for (const step of ["1. Meet", "2. Story", "3. Play", "4. Quiz", "5. Teach"]) await expect(map.getByText(step, { exact: true })).toBeVisible();
  await expect(map).toContainText("The yellow button at the bottom always takes you to the next step.");
  await expect(page.getByTestId("greeting")).toHaveCount(0); // the hero waits for the map
  await page.getByRole("button", { name: "Let's start" }).click();
  await expect(page.getByTestId("greeting")).toHaveText(kit.greeting);
  await expect(page.getByTestId("where-now")).toHaveText("Step 1/5: Meet");
  await expect(page.getByTestId("where-next")).toHaveText("Next: Story");

  // The next story goes straight to the hero.
  await page.getByRole("button", { name: "Close the story" }).click();
  await snapOnly(page);
  await expect(page.getByTestId("greeting")).toHaveText(kit.greeting);
  await expect(map).toHaveCount(0);

  // A grown-up can show it again.
  await page.getByRole("button", { name: "Close the story" }).click();
  await openGrownUps(page);
  await page.getByRole("button", { name: "Show the story map" }).click();
  await expect(page.getByRole("dialog", { name: "How a story goes" })).toBeVisible();
  await page.getByTestId("story-map").getByRole("button", { name: "Close", exact: true }).click();
  await expect(map).toHaveCount(0);
});

test("on a phone, the yellow button stays on screen however long the screen is", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await mockApi(page);
  await open(page);

  // First setup: the home-language list runs past the bottom, and Next is still there.
  await page.getByPlaceholder("Aarav").fill("Asha");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("radiogroup", { name: "Home language" })).toBeVisible();
  expect(await overflows(page)).toBe(true);
  await onScreen(page, "Next");
  await page.getByRole("radiogroup", { name: "Home language" }).getByRole("radio", { name: "हिन्दी" }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("radio", { name: "10", exact: true }).click(); // an older reader: the story opens on a long explanation
  await page.getByRole("button", { name: "Start reading" }).click();

  // Two photos push "Read these 2 pages" past the camera view, and it stays on screen.
  await page.getByRole("button", { name: "Snap a page" }).click();
  await page.getByTestId("photo-input").setInputFiles([PAGE_PHOTO, PAGE_PHOTO]);
  expect(await overflows(page)).toBe(true);
  await onScreen(page, "Read these 2 pages");
  await page.getByRole("button", { name: "Read these 2 pages" }).click();
  await onScreen(page, "Yes, tell Asha the story");
  await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
  await page.getByRole("button", { name: "Just this page" }).click();
  await page.getByRole("button", { name: "Let's start" }).click();

  // The explanation and the hero's questions run past the bottom; "New words" doesn't.
  await expect(page.getByRole("radio", { name: /explains the page/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("where-now")).toHaveText("Step 2/5: Story");
  await expect(page.getByTestId("where-next")).toHaveText("Next: Play");
  // On a phone, where the child is gets the whole width: under the buttons, right above the pills.
  const where = (await page.getByTestId("where").boundingBox())!;
  const close = (await page.getByRole("button", { name: "Close the story" }).boundingBox())!;
  const pills = (await page.getByRole("list", { name: /Step 2\/5/ }).boundingBox())!;
  expect(where.y).toBeGreaterThanOrEqual(close.y + close.height - 1);
  expect(where.width).toBeGreaterThan(330);
  expect(pills.y).toBeGreaterThan(where.y);
  expect(await overflows(page)).toBe(true);
  await onScreen(page, "New words");
});

test("waiting on a step: after 8 quiet seconds the yellow button glows and a hint says to tap it, in the story's language", async ({ page }) => {
  await mockApi(page);
  await seed(page);
  await open(page);
  const hints: string[] = [];
  page.on("request", (r) => { if (r.url().includes("/hint/")) hints.push(new URL(r.url()).pathname); });
  await snapAndConfirm(page);
  // Nobody taps after the hello: the hint comes, in Hindi (the story's language), and the button glows.
  await expect(page.getByTestId("wait-hint")).toHaveText("Tap the yellow button to go on.", { timeout: 15_000 });
  expect(hints).toEqual(["/hint/hi-IN.mp3"]);
  await expect(page.locator("main[data-waiting]")).toHaveCount(1);
  // A tap ends it.
  await page.getByRole("button", { name: "Tell me the story" }).click();
  await expect(page.getByTestId("wait-hint")).toHaveCount(0);
  await expect(page.locator("main[data-waiting]")).toHaveCount(0);

  // A quiz question waits for an answer, not the yellow button: no hint, however long the wait.
  for (let i = 0; i < kit.events.length - 1; i++) await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "New words" }).click();
  await page.getByRole("button", { name: "Next: spot the mix-up" }).click();
  await page.getByRole("button", { name: /That's wrong!/ }).click();
  await page.getByRole("button", { name: "Quiz time" }).click();
  await page.getByRole("button", { name: "Easy", exact: true }).click();
  const before = hints.length;
  await page.waitForTimeout(10_000);
  expect(hints).toHaveLength(before);
  await expect(page.getByTestId("wait-hint")).toHaveCount(0);
});

test("on a laptop (1366×768), the story card fits, and a long explanation keeps its yellow button on screen", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await mockApi(page);
  await seed(page, [{ ...ASHA, age: 6 }]);
  await open(page);
  await snapAndConfirm(page);
  await page.getByRole("button", { name: "Tell me the story" }).click();
  await expect(page.getByTestId("card-text")).toHaveText(cardLine(kit.events[0]));
  // On a laptop, where the child is sits above the pills, between the buttons, on the buttons' row.
  const where = (await page.getByTestId("where").boundingBox())!;
  const close = (await page.getByRole("button", { name: "Close the story" }).boundingBox())!;
  expect(where.x).toBeGreaterThan(close.x + close.width);
  expect(where.y).toBeLessThan(close.y + close.height / 2);
  // The card's picture and words sit side by side, so the whole card fits (29 Dec).
  expect(await overflows(page)).toBe(false);
  await onScreen(page, "Next");
  // The explanation is long and runs past the bottom; its button still stays on screen.
  await page.getByRole("radio", { name: /explains the page/ }).click();
  expect(await overflows(page)).toBe(true);
  await onScreen(page, "New words");
});

test("a link to the app unfurls into a card with the landing page (Discord, X, WhatsApp)", async ({ page, request }) => {
  await page.goto("/");
  const meta = (p: string) => page.locator(`meta[property="${p}"], meta[name="${p}"]`).first().getAttribute("content");
  expect(await meta("og:title")).toBe("Kahani Saathi: the story's hero tells it in your language");
  expect(await meta("og:description")).toContain("Snap a page of your child's book");
  expect(await meta("twitter:card")).toBe("summary_large_image");
  for (const tag of ["og:image", "twitter:image"]) {
    const url = await meta(tag);
    expect(url).toMatch(/^https:\/\/kahani-saathi-liard\.vercel\.app\//); // absolute, on the live address
    const local = await request.get(new URL(url!).pathname + new URL(url!).search);
    expect(local.status()).toBe(200);
    expect(local.headers()["content-type"]).toBe("image/jpeg");
  }
  expect(await meta("og:image:width")).toBe("1200");
  expect(await meta("og:image:height")).toBe("630");
});

/** No book at hand (a judge, or a family trying the app): the sample library on the photo screen. */
test.describe("sample books", () => {
  test("the sheet lists real books and printed ones; a sample is read in its own language, straight into its book", async ({ page }) => {
    const mocks = await mockApi(page);
    await seed(page);
    await open(page);
    await page.getByRole("button", { name: "Snap a page" }).click();
    await page.getByTestId("samples-button").click();
    const sheet = page.getByTestId("sample-sheet");
    await expect(sheet.getByTestId("samples-real")).toContainText("लाल बरसाती");
    await expect(sheet.getByTestId("samples-real")).toContainText("CC BY 4.0");
    await expect(sheet.getByTestId("samples-printed").getByRole("listitem").filter({ has: page.locator("b") })).toHaveCount(6);
    const scan = page.waitForRequest((r) => r.url().endsWith("/api/scan"));
    await sheet.getByTestId("sample-meenu-1").click();
    const body = (await scan).postDataBuffer()!.toString("latin1");
    expect(body).toMatch(/name="language"\r\n\r\nta-IN/);
    await expect(page.getByLabel("Text of page 1")).toHaveValue(PAGE_TEXT);
    await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
    // No "which book?": the sample's own book is made, and this is its page 1.
    await expect(page.getByTestId("greeting")).toHaveText(kit.greeting);
    expect(mocks.kitRequests[0]).toMatchObject({ bookLanguage: "ta-IN", book: { title: "மீனு என்ற சிறிய மீன்", storySoFar: [] } });
    await page.getByRole("button", { name: "Close the story" }).click();
    await expect(page.getByRole("button", { name: "Open the book மீனு என்ற சிறிய மீன்" })).toBeVisible();
  });

  test("a real book's part is three photos read together, and 'Read the next page' offers its next part", async ({ page }) => {
    const mocks = await mockApi(page);
    await seed(page);
    await open(page);
    await page.getByRole("button", { name: "Snap a page" }).click();
    await page.getByTestId("samples-button").click();
    const scan = page.waitForRequest((r) => r.url().endsWith("/api/scan"));
    await page.getByTestId("sample-red-raincoat-1").click();
    const body = (await scan).postDataBuffer()!.toString("latin1");
    expect(body.match(/filename="red-raincoat-1-\d\.jpg"/g)).toHaveLength(3);
    await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
    await expect(page.getByTestId("greeting")).toBeVisible();
    await page.getByRole("button", { name: "Close the story" }).click();
    await page.getByRole("button", { name: "Open the book लाल बरसाती" }).click();
    await page.getByRole("button", { name: "Read the next page" }).click();
    // The book's next part is offered first; one tap reads it into the book after part 1.
    const next = page.getByTestId("sample-next");
    await expect(next).toContainText("Pages 5–7");
    await next.click();
    await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
    await expect(page.getByTestId("greeting")).toBeVisible();
    expect(mocks.kitRequests[1].book).toMatchObject({ title: "लाल बरसाती", storySoFar: kit.events.map((e) => e.text) });
  });

  test("behind the scenes lists the visit's Sarvam calls, from the phone menu", async ({ page }) => {
    await mockApi(page);
    await seed(page);
    await open(page);
    await page.getByRole("button", { name: "Snap a page" }).click();
    await page.getByTestId("samples-button").click();
    await page.getByTestId("sample-crow-1").click();
    await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
    await expect(page.getByTestId("greeting")).toBeVisible();
    await page.getByRole("button", { name: "Close the story" }).click();
    await page.getByTestId("menu-button").click();
    await page.getByTestId("phone-menu").getByTestId("calls-button").click();
    const calls = page.getByTestId("calls-sheet");
    for (const product of ["Document AI", "Sarvam 105B", "Bulbul"]) await expect(calls).toContainText(product);
  });
});

/** Shown without scrolling: above the yellow bar when one shows, else above the bottom of the window. */
async function inFirstView(page: Page, target: ReturnType<Page["locator"]>) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const box = (await target.boundingBox())!;
  const limit = await page.evaluate(() => {
    const bars = [...document.querySelectorAll(".action-bar")].map((b) => b.getBoundingClientRect()).filter((r) => r.height > 0 && r.top < innerHeight);
    return bars.length ? Math.min(...bars.map((r) => r.top)) + 24 : innerHeight;
  });
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(limit);
}

// Rudra, 29 Dec: on a laptop the photo box was taller than the window, so "No book?" needed a scroll.
test("the photo screen, the hero's greeting and the story card's words fit in one view on phones and laptops", async ({ page }) => {
  await mockApi(page);
  await seed(page);
  for (const [width, height] of [[1512, 841], [1280, 650], [390, 844], [360, 800]] as const) {
    await page.setViewportSize({ width, height });
    await open(page);
    await page.getByRole("button", { name: "Snap a page" }).click();
    await inFirstView(page, page.getByTestId("samples-button"));
    await page.getByTestId("samples-button").click();
    await page.getByTestId("sample-crow-1").click();
    await page.getByRole("button", { name: "Yes, tell Asha the story" }).click();
    await inFirstView(page, page.getByTestId("greeting"));
    await page.getByRole("button", { name: "Tell me the story" }).click();
    await inFirstView(page, page.getByTestId("card-text"));
    await page.getByRole("button", { name: "Close the story" }).click();
  }
});
