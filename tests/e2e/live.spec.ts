import { expect, test } from "@playwright/test";

/**
 * Live: the real Sarvam chain from the browser, as a judge would use the live link.
 * Costs credits (one Document AI job, one or two 105B calls, one Bulbul line, one Prism check), so it runs once before a push.
 */
test("@live crow sample → real scan → Marathi story kit, read aloud, retelling checked", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main[data-ready]")).toBeAttached();
  await page.getByLabel("Talk to my child in").selectOption("mr-IN");
  await page.getByRole("button", { name: /The Thirsty Crow/ }).click();

  await expect(page.getByLabel("Text of page 1")).toHaveValue(/thirsty/i, { timeout: 60_000 });
  await page.getByRole("button", { name: "Yes, this is my page" }).click();

  const greeting = page.getByTestId("greeting");
  await expect(greeting).toBeVisible({ timeout: 60_000 });
  await expect(greeting).toHaveText(/[\u0900-\u097F]/);
  await expect(greeting).toHaveAttribute("lang", "mr");

  // The host reads it aloud with Bulbul.
  const listen = page.getByRole("button", { name: /^Listen to / });
  await listen.click();
  await expect(listen).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  await expect(listen).not.toHaveAttribute("data-state", "error");

  // The child teaches it back (typed, so the test needs no microphone) and real Prism checks it.
  await page.getByRole("button", { name: "Type it instead" }).click();
  await page.getByLabel("Your retelling").fill("कावळ्याला खूप तहान लागली होती. त्याला एक माठ दिसला, त्यात थोडं पाणी होतं. त्याने खडे टाकले, पाणी वर आलं आणि तो प्यायला.");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByTestId("told-count")).toContainText(/every part|You taught [1-9]/, { timeout: 30_000 });

  const scenes = page.getByTestId("behind-the-scenes");
  await expect(scenes).toContainText("Sarvam call");
  await scenes.click();
  await expect(scenes).toContainText("Document AI");
  await expect(scenes).toContainText("Sarvam 105B");
  await expect(scenes).toContainText("Bulbul");
  await expect(scenes).toContainText("Sarvam Prism");
});
