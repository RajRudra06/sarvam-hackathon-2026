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
  use: { baseURL: "http://localhost:3100", channel: "chrome", headless: true, viewport: { width: 420, height: 900 } },
  webServer: { command: "npm run build && npm run start -- -p 3100", url: "http://localhost:3100", reuseExistingServer: false, timeout: 180_000 },
  projects: [
    { name: "offline", grepInvert: /@live/ },
    { name: "live", grep: /@live/ },
  ],
});
