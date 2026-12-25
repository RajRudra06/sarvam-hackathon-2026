import { readFileSync } from "node:fs";
import { expect, test, type Page, type Route } from "@playwright/test";
import { questionsFor } from "@/lib/quiz";
import type { PageKit } from "@/lib/pagekit/schema";

/**
 * Offline: the app's own API routes are replaced with recorded replies, so these check the screen's
 * logic (flow, errors, settings) without spending Sarvam credits.
 */
const kit: PageKit = JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8"));
const PAGE_TEXT = "The Thirsty Crow\n\nIt was a hot summer day. A crow had been flying for a long time, and he was very thirsty.";
const RETELLING = "कौआ प्यासा था। उसने घड़े में कंकड़ डाले।";
const step = (product: string, endpoint: string, ms: number) => ({ product, endpoint, status: 200, ms, attempt: 1 });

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
  kitRequests: Record<string, unknown>[];
  speakRequests: Record<string, unknown>[];
  transcribeRequests: { language: string; audioBytes: number }[];
  checkRequests: { retelling: string; events: { id: string }[] }[];
}

/** Opens the app and waits until React has hydrated, so taps are not lost. */
async function open(page: Page) {
  await page.goto("/");
  await expect(page.locator("main[data-ready]")).toBeAttached();
}

async function mockApi(page: Page, options: { scanError?: { status: number; error: string } } = {}): Promise<Mocks> {
  const mocks: Mocks = { scanCalls: 0, kitRequests: [], speakRequests: [], transcribeRequests: [], checkRequests: [] };
  let polls = 0;
  await page.route("**/api/scan", async (route: Route) => {
    mocks.scanCalls++;
    if (options.scanError) return route.fulfill({ status: options.scanError.status, json: { error: options.scanError.error, trace: [] } });
    return route.fulfill({ json: { jobId: "job_e2e", trace: [step("Document AI", "/doc-ai/v1/job/parse", 400)] } });
  });
  await page.route("**/api/scan/job_e2e", async (route: Route) => {
    polls++;
    if (polls === 1) return route.fulfill({ json: { done: false, status: "running", trace: [step("Document AI", "/doc-ai/v1/job/job_e2e/status", 80)] } });
    return route.fulfill({ json: { done: true, status: "completed", pages: [{ pageNum: 1, text: PAGE_TEXT }], trace: [step("Document AI", "/doc-ai/v1/job/job_e2e/results", 120)] } });
  });
  await page.route("**/api/page-kit", async (route: Route) => {
    mocks.kitRequests.push(route.request().postDataJSON());
    return route.fulfill({ json: { kit, attempts: 1, trace: [step("Sarvam 105B", "/v2/chat/completions", 2600)] } });
  });
  await page.route("**/api/transcribe", async (route: Route) => {
    const body = route.request().postDataBuffer() ?? Buffer.alloc(0);
    const language = /name="language"\r\n\r\n([^\r]+)/.exec(body.toString("latin1"))?.[1] ?? "";
    mocks.transcribeRequests.push({ language, audioBytes: body.length });
    return route.fulfill({ json: { text: RETELLING, trace: [step("Saaras", "/speech-to-text", 400)] } });
  });
  await page.route("**/api/check-retelling", async (route: Route) => {
    const body = route.request().postDataJSON();
    mocks.checkRequests.push(body);
    const told = new Set(["e1", "e3"]);
    const events = body.events.map((e: { id: string }) => ({ id: e.id, probability: told.has(e.id) ? 0.9 : 0.1, told: told.has(e.id) }));
    return route.fulfill({ json: { check: { onTopic: true, onTopicProbability: 0.9, events, told: 2, total: events.length }, trace: [step("Sarvam Prism", "/v2/systemone", 230)] } });
  });
  await page.route("**/api/speak", async (route: Route) => {
    mocks.speakRequests.push(route.request().postDataJSON());
    return route.fulfill({ json: { audio: silentWav(), trace: [step("Bulbul", "/text-to-speech", 500)] } });
  });
  return mocks;
}

test("sample page → check the text → story kit, mix-up and a full quiz", async ({ page }) => {
  const mocks = await mockApi(page);
  await open(page);
  await page.getByRole("button", { name: /The Thirsty Crow/ }).click();

  await expect(page.getByRole("heading", { name: "Is this your page?" })).toBeVisible();
  await expect(page.getByLabel("Text of page 1")).toHaveValue(PAGE_TEXT);
  await page.getByRole("button", { name: "Yes, this is my page" }).click();

  await expect(page.getByTestId("greeting")).toHaveText(kit.greeting);
  expect(mocks.kitRequests[0]).toEqual({ pages: [PAGE_TEXT], childLanguage: "hi-IN", childAge: 8, bookLanguage: "en-IN" });
  await expect(page.getByTestId("greeting")).toHaveAttribute("lang", "hi");

  // Parents can see the English events.
  await page.getByRole("button", { name: "Show English (for parents)" }).click();
  await expect(page.getByText(kit.events[0].text)).toBeVisible();

  // Spot the mix-up.
  await page.getByRole("button", { name: /That's wrong!/ }).click();
  await expect(page.getByText(/You caught me!/)).toBeVisible();

  // Easy quiz, answered right every time.
  await page.getByRole("button", { name: /Easy/ }).click();
  const questions = questionsFor(kit.quiz, "easy");
  for (const question of questions) {
    await expect(page.getByText(question.question)).toBeVisible();
    await page.getByRole("button", { name: question.options[question.answer], exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Yes!" })).toBeVisible();
    await page.getByRole("button", { name: "Next" }).click();
  }
  await expect(page.getByTestId("quiz-score")).toHaveText(`${questions.length} / ${questions.length}`);

  // Behind the scenes lists every Sarvam call: parse, status, results, 105B.
  await expect(page.getByTestId("behind-the-scenes")).toContainText("4 Sarvam calls");
});

test("a wrong quiz answer shows the right one", async ({ page }) => {
  await mockApi(page);
  await open(page);
  await page.getByRole("button", { name: /The Thirsty Crow/ }).click();
  await page.getByRole("button", { name: "Yes, this is my page" }).click();
  await page.getByRole("button", { name: /Easy/ }).click();
  const first = questionsFor(kit.quiz, "easy")[0];
  const wrong = first.options.findIndex((_, i) => i !== first.answer);
  await page.getByRole("button", { name: first.options[wrong], exact: true }).click();
  await expect(page.getByText("Almost! The green one is right.")).toBeVisible();
  await expect(page.getByRole("button", { name: first.options[first.answer], exact: true })).toHaveClass(/option-right/);
});

test("a typed page skips the scan, and fixes to scanned text reach 105B", async ({ page }) => {
  const mocks = await mockApi(page);
  await open(page);
  await page.getByRole("tab", { name: /Type it/ }).click();
  await page.getByLabel("Page text").fill("Once upon a time a thirsty crow found a pitcher with very little water in it.");
  await page.getByRole("button", { name: "Use this text" }).click();
  await page.getByLabel("Text of page 1").fill("Once upon a time a thirsty crow found a pitcher. (fixed by a parent)");
  await page.getByRole("button", { name: "Yes, this is my page" }).click();
  await expect(page.getByTestId("greeting")).toBeVisible();
  expect(mocks.scanCalls).toBe(0);
  expect(mocks.kitRequests[0].pages).toEqual(["Once upon a time a thirsty crow found a pitcher. (fixed by a parent)"]);
});

test("running out of credits shows a clear message and goes back to the page picker", async ({ page }) => {
  await mockApi(page, { scanError: { status: 402, error: "The Sarvam credits for this demo have run out. Please try a sample page." } });
  await open(page);
  await page.getByRole("button", { name: /चतुर खरगोश/ }).click();
  // Next.js has its own (empty) alert region for route changes, so match ours by its text.
  await expect(page.getByRole("alert").filter({ hasText: /credits for this demo have run out/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Which page did you read today?" })).toBeVisible();
});

test("the family's settings are remembered after a reload", async ({ page }) => {
  await open(page);
  await page.getByLabel("Talk to my child in").selectOption("ta-IN");
  await page.getByLabel("Child's age").selectOption("10");
  await page.reload();
  await expect(page.locator("main[data-ready]")).toBeAttached();
  await expect(page.getByLabel("Talk to my child in")).toHaveValue("ta-IN");
  await expect(page.getByLabel("Child's age")).toHaveValue("10");
});

test("the host reads the page aloud in the child's language, and a second tap costs nothing", async ({ page }) => {
  const mocks = await mockApi(page);
  await open(page);
  await page.getByRole("button", { name: /The Thirsty Crow/ }).click();
  await page.getByRole("button", { name: "Yes, this is my page" }).click();

  const listen = page.getByRole("button", { name: `Listen to ${kit.host}` });
  await listen.click();
  await expect.poll(() => mocks.speakRequests.length).toBe(1);
  expect(mocks.speakRequests[0]).toEqual({ text: `${kit.greeting} ${kit.explanation}`, language: "hi-IN" });
  await expect(page.getByTestId("behind-the-scenes")).toContainText("5 Sarvam calls");

  // The 0.1 s clip ends, the button is ready again, and replaying uses the saved audio.
  await expect(listen).toHaveAttribute("data-state", "idle");
  await listen.click();
  await expect(listen).not.toHaveAttribute("data-state", "error");
  expect(mocks.speakRequests).toHaveLength(1);
});

test("the child tells the story back by voice and sees what Saaras heard", async ({ page }) => {
  const mocks = await mockApi(page);
  await open(page);
  await page.getByRole("button", { name: /The Thirsty Crow/ }).click();
  await page.getByRole("button", { name: "Yes, this is my page" }).click();

  await page.getByRole("button", { name: /Start telling/ }).click();
  // The fake mic can take a few seconds to start the first time; then the real recorder's timer must count.
  await expect(page.getByTestId("rec-time")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("rec-time")).toHaveText(/0:0[1-9]/);
  await page.getByRole("button", { name: /I'm done/ }).click();

  await expect(page.getByTestId("retelling")).toHaveText(RETELLING);
  await expect(page.getByTestId("retelling")).toHaveAttribute("lang", "hi");
  expect(mocks.transcribeRequests).toHaveLength(1);
  expect(mocks.transcribeRequests[0].language).toBe("hi-IN");
  expect(mocks.transcribeRequests[0].audioBytes).toBeGreaterThan(1000); // real recorded audio was sent
  // Prism's check: told parts get a tick, missed parts become questions for the grown-up.
  await expect(page.getByTestId("told-count")).toContainText("You taught 2 of 4 parts!");
  await expect(page.getByTestId("ask-back")).toHaveCount(2);
  expect(mocks.checkRequests[0].retelling).toBe(RETELLING);
  expect(mocks.checkRequests[0].events.map((e) => e.id)).toEqual(["e1", "e2", "e3", "e4"]);
  await expect(page.getByTestId("behind-the-scenes")).toContainText("6 Sarvam calls");
  await expect(page.getByTestId("behind-the-scenes")).toContainText("Sarvam Prism");
});

test("a child without a mic can type the retelling instead", async ({ page }) => {
  const mocks = await mockApi(page);
  await open(page);
  await page.getByRole("button", { name: /The Thirsty Crow/ }).click();
  await page.getByRole("button", { name: "Yes, this is my page" }).click();
  await page.getByRole("button", { name: "Type it instead" }).click();
  await page.getByLabel("Your retelling").fill("कौआ प्यासा था और उसने कंकड़ डाले।");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByTestId("retelling")).toHaveText("कौआ प्यासा था और उसने कंकड़ डाले।");
  expect(mocks.transcribeRequests).toHaveLength(0);
  await expect(page.getByTestId("told-count")).toContainText("2 of 4");
  expect(mocks.checkRequests[0].retelling).toBe("कौआ प्यासा था और उसने कंकड़ डाले।");
});
