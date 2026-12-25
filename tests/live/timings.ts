import { appendFileSync, mkdirSync } from "node:fs";

/** Appends one measured live call to test-results/live-timings.jsonl (gitignored), for the results table and the README. */
export function recordTiming(label: string, ms: number, details: Record<string, unknown> = {}): void {
  mkdirSync("test-results", { recursive: true });
  appendFileSync("test-results/live-timings.jsonl", `${JSON.stringify({ at: new Date().toISOString(), label, ms, ...details })}\n`);
}
