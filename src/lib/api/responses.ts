import { NextResponse } from "next/server";
import { SarvamError, type TraceEntry } from "@/lib/sarvam/client";
import { RateLimitError } from "./rate-limit";

/** A problem with what the browser sent: reported as 400 before any credits are spent. */
export class InputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InputError";
  }
}

/**
 * Turns any error into a JSON response the app can show.
 * Sarvam failures become 502 (or 402 when out of credits); unknown errors become 500 without internals.
 * The trace is returned either way so a later "How it works" page can still show what was tried.
 */
export function errorResponse(error: unknown, trace: TraceEntry[] = []): NextResponse {
  if (error instanceof RateLimitError) {
    return NextResponse.json({ error: error.message, trace }, { status: 429 });
  }
  if (error instanceof InputError) {
    return NextResponse.json({ error: error.message, trace }, { status: 400 });
  }
  if (error instanceof SarvamError) {
    const status = error.status === 402 ? 402 : 502;
    const message =
      error.status === 402
        ? "The Sarvam credits for this demo have run out. Please try a sample page."
        : `${error.product} had a problem: ${error.message}`;
    return NextResponse.json({ error: message, product: error.product, trace }, { status });
  }
  console.error(error);
  return NextResponse.json({ error: "Something went wrong. Please try again.", trace }, { status: 500 });
}
