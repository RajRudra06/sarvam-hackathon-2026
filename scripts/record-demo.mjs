/**
 * Records a demo of the real flow in Chrome (silent .webm): crow sample → scan → Marathi story kit →
 * the crow reads it aloud → spot the mix-up → a quiz answer → behind the scenes.
 *
 *   npm run build && npm start -- -p 3100        (in another terminal; needs SARVAM_API_KEY)
 *   node scripts/record-demo.mjs <output-folder> (uses Sarvam credits: one scan, one kit, one spoken line)
 */
import { renameSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const base = process.env.BASE_URL ?? "http://localhost:3100";
const outDir = process.argv[2] ?? "demo-video";
const size = { width: 540, height: 960 };

const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({ viewport: size, recordVideo: { dir: outDir, size } });
const page = await context.newPage();
const pause = (ms) => page.waitForTimeout(ms);
const glide = async (dy, steps = 8) => {
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, dy / steps);
    await pause(60);
  }
};

let kit;
page.on("response", async (response) => {
  if (response.url().endsWith("/api/page-kit") && response.ok()) kit = (await response.json()).kit;
});

await page.goto(base);
await page.locator("main[data-ready]").waitFor({ state: "attached" });
await pause(1500);
await page.getByLabel("Talk to my child in").selectOption("mr-IN");
await pause(1200);
await page.getByRole("button", { name: /The Thirsty Crow/ }).click();
await page.getByRole("heading", { name: "Is this your page?" }).waitFor({ timeout: 60_000 });
await pause(2500);
await page.getByRole("button", { name: "Yes, this is my page" }).click();
await page.getByTestId("greeting").waitFor({ timeout: 60_000 });
await pause(2000);

// The crow reads the page aloud (audio isn't captured; the button shows it playing).
await page.getByRole("button", { name: /^Listen to / }).click();
await pause(3500);
await glide(420);
await pause(1500);
await page.getByRole("button", { name: "Show English (for parents)" }).click();
await pause(2200);

const mixUp = page.getByRole("region", { name: "Spot the mix-up" });
await mixUp.scrollIntoViewIfNeeded();
await pause(2200);
await page.getByRole("button", { name: /That's wrong!/ }).click();
await pause(2500);

const quiz = page.getByRole("region", { name: "Quiz" });
await quiz.scrollIntoViewIfNeeded();
await pause(1200);
await page.getByRole("button", { name: /Easy/ }).click();
await pause(1500);
// Same rule as src/lib/quiz.ts: easy questions first, topped up to 3.
const easy = kit.quiz.filter((q) => q.level === "easy");
const questions = easy.length >= 3 ? easy : [...easy, ...kit.quiz.filter((q) => q.level !== "easy")].slice(0, 3);
for (const q of questions.slice(0, 2)) {
  await page.getByRole("button", { name: q.options[q.answer], exact: true }).click();
  await pause(1800);
  await page.getByRole("button", { name: "Next" }).click();
  await pause(1200);
}

const scenes = page.getByTestId("behind-the-scenes");
await scenes.scrollIntoViewIfNeeded();
await scenes.click();
await pause(600);
await glide(400);
await pause(3500);

const video = page.video();
await context.close();
await browser.close();
const target = join(outDir, "kahani-saathi-demo.webm");
renameSync(await video.path(), target);
console.log(`Saved ${target}`);
