import { defineConfig } from "vitest/config";
import path from "node:path";

// Unit tests: fast, offline. Every Sarvam call is mocked.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: { include: ["tests/unit/**/*.test.{ts,tsx}"], environment: "node" },
});
