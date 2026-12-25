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
const step = (product: string, endpoint: string, ms: number) => ({ product, endpoint, status: 200, ms, attempt: 1 });

interface Mocks {
  scanCalls: number;
  kitRequests: Record<string, unknown>[];
}

/** Opens the app and waits until React has hydrated, so taps are not lost. */
async function open(page: Page) {
  await page.goto("/");
  await expect(page.locator("main[data-ready]")).toBeAttached();
}

async function mockApi(page: Page, options: { scanError?: { status: number; error: string } } = {}): Promise<Mocks> {
  const mocks: Mocks = { scanCalls: 0, kitRequests: [] };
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
