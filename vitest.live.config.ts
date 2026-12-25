import { defineConfig } from "vitest/config";
import path from "node:path";

// Live tests: call the real Sarvam API (they use credits). Needs SARVAM_API_KEY in .env.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    include: ["tests/live/**/*.live.test.ts"],
    environment: "node",
    setupFiles: ["tests/live/setup.ts"],
    testTimeout: 180_000,
    fileParallelism: false,
  },
});
