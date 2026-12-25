import path from "node:path";
import { defineConfig } from "@playwright/test";

/**
 * End-to-end tests in the system Chrome (no browser download).
 * "offline" replaces the app's API routes with recorded replies: free, run before every push.
 * "live" uses the real Sarvam chain: costs credits, run once before a push.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  fullyParallel: false,
  reporter: [["list"]],
  // Its own folder: Playwright empties outputDir on every run, and test-results/ also holds the live timings.
  outputDir: "test-results/playwright",
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3100",
    channel: "chrome",
    headless: true,
    viewport: { width: 420, height: 900 },
    // Chrome's fake microphone gives a real audio stream, so the actual recorder runs in tests.
    permissions: ["microphone"],
    launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] },
  },
  // With BASE_URL (a deployment), no local server is started.
  webServer: process.env.BASE_URL ? undefined : { command: "npm run build && npm run start -- -p 3100", url: "http://localhost:3100", reuseExistingServer: false, timeout: 180_000 },
  projects: [
    { name: "offline", grepInvert: /@live/ },
    {
      name: "live",
      grep: /@live/,
      use: {
        // The fake microphone "speaks" a Marathi retelling (a Bulbul voice), so real Saaras hears real audio.
        launchOptions: {
          args: [
            "--use-fake-ui-for-media-stream",
            "--use-fake-device-for-media-stream",
            `--use-file-for-fake-audio-capture=${path.resolve("tests/fixtures/retelling-mr.wav")}%noloop`,
          ],
        },
      },
    },
  ],
});
