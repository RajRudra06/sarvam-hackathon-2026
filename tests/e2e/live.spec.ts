import { expect, test, type Page } from "@playwright/test";

/**
 * Live: the real Sarvam chain from the browser, as a judge would use the live link.
 * Costs credits (one Document AI job, one or two 105B calls, a few Bulbul lines, one Saaras piece,
 * one Prism check), so it runs once before a push. Set BASE_URL to run it against a deployment.
 */
const MEERA = { id: "meera", name: "Meera", avatar: "🐼", language: "mr-IN", age: 8 };

/** Clicks the first enabled button among `names`; returns which one, or null if none showed up. */
async function clickFirst(page: Page, names: (string | RegExp)[], timeout = 5_000): Promise<string | RegExp | null> {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    for (const name of names) {
      const button = page.getByRole("button", typeof name === "string" ? { name, exact: true } : { name });
      if ((await button.count()) && (await button.first().isEnabled())) {
        await button.first().click();
        await page.waitForTimeout(450); // let the screen change settle
        return name;
      }
    }
    await page.waitForTimeout(150);
  }
  return null;
}

test("@live photo of the crow page → real scan → Marathi story → spoken retelling checked", async ({ page }) => {
  await page.addInitScript((profile) => {
    localStorage.setItem("kahani-saathi:profiles", JSON.stringify([profile]));
    localStorage.setItem("kahani-saathi:active-profile", profile.id);
    localStorage.setItem("kahani-saathi:story-map-seen", "1");
  }, MEERA);
  await page.goto("/read");
  await expect(page.locator("[data-ready]")).toBeAttached();

  await page.getByRole("button", { name: "Snap a page" }).click();
  await page.getByTestId("photo-input").setInputFiles("tests/fixtures/pages/thirsty-crow-en.png");
  await page.getByRole("button", { name: "Read this page" }).click();
  await expect(page.getByLabel("Text of page 1")).toHaveValue(/thirsty/i, { timeout: 60_000 });
  await page.getByRole("button", { name: "Yes, tell Meera the story" }).click();
  // It's from a book: the title is taken from the page's first line.
  await page.getByRole("button", { name: "A new book" }).click();
  await expect(page.getByLabel("The book's name")).toHaveValue(/thirsty crow/i);
  await page.getByRole("button", { name: "Tell Meera the story" }).click();

  // The hero greets Meera in Marathi, and Bulbul speaks it by itself.
  const greeting = page.getByTestId("greeting");
  await expect(greeting).toBeVisible({ timeout: 60_000 });
  await expect(greeting).toHaveText(/[\u0900-\u097F]/);
  await expect(greeting).toHaveAttribute("lang", "mr");
  const listen = page.getByRole("button", { name: /^Listen to / }).first();
  await expect(listen).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  await expect(listen).not.toHaveAttribute("data-state", "error");

  // Through the story, the mix-up and an easy quiz (whatever this kit's length is).
  await clickFirst(page, ["Tell me the story"]);

  // Word for word: the English page itself, translated into Marathi by Sarvam Translate.
  await page.getByRole("radio", { name: "Word for word" }).click();
  const exact = page.getByTestId("exact-text");
  await expect(exact).toBeVisible({ timeout: 30_000 });
  await expect(exact).toHaveText(/काव/); // the crow
  await expect(exact).not.toHaveText(/कबुतर/); // not a pigeon
  await expect(exact).toHaveAttribute("lang", "mr");

  while ((await clickFirst(page, ["New words", "Next: spot the mix-up"])) !== "Next: spot the mix-up") {
    /* the new words, then on to the game */
  }
  await clickFirst(page, [/That's wrong!/]);
  await clickFirst(page, ["Quiz time"]);
  await clickFirst(page, ["Easy"]);
  for (let guard = 0; guard < 20 && !(await page.getByTestId("quiz-score").count()); guard++) {
    if (await page.getByRole("button", { name: "Next", exact: true }).isEnabled()) await clickFirst(page, ["Next"]);
    else await page.locator("button.answer:enabled").first().click();
  }
  await clickFirst(page, ["Now you teach"]);

  // The child teaches it back out loud: Chrome's fake microphone plays a 10 s Marathi retelling
  // (tests/fixtures/retelling-mr.wav: thirsty, found a pot, dropped pebbles), real Saaras writes it down
  // and real Prism checks it. This is the path that broke when Saaras refused "audio/webm;codecs=opus".
  await page.getByRole("button", { name: /Teach my family/ }).click(); // Aai listens (the hero path calls the same APIs)
  await page.getByRole("button", { name: "Start telling" }).click();
  await expect(page.getByTestId("rec-time")).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(12_000);
  await page.getByRole("button", { name: /I'm done/ }).click();
  await expect(page.getByTestId("retelling")).toHaveText(/कावळ/, { timeout: 30_000 });
  await expect(page.getByTestId("told-count")).toContainText(/every part|You taught [1-9]/, { timeout: 30_000 });
  // Any part left out becomes a question for Aai, in Marathi.
  for (const question of await page.getByTestId("ask-back").locator('[lang="mr"]').allTextContents()) expect(question).toMatch(/[\u0900-\u097F]/);

  await clickFirst(page, ["Finish"]);
  await expect(page.getByRole("heading", { name: "Story star, Meera!" })).toBeVisible();
  // The parent's card: the dinner questions are in Marathi, by 105B.
  await page.locator("details summary").click();
  await expect(page.getByTestId("dinner-question").locator('[lang="mr"]').first()).toHaveText(/[\u0900-\u097F]/);
  console.log("dinner questions:", await page.getByTestId("dinner-question").allTextContents());
});
