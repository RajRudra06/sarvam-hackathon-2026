/**
 * A per-visitor hourly limit on the calls that spend Sarvam credits, so a public link can't be drained.
 * It lives in each server instance's memory: enough to stop a runaway script or a stuck loop, not a
 * determined attacker (that would need a shared store).
 */
export const RATE_LIMITS = { scan: 20, picture: 20, "page-kit": 20, speak: 150, "speak-as": 60, transcribe: 120, check: 60, translate: 40 } as const;
export type RateBucket = keyof typeof RATE_LIMITS;
const WINDOW_MS = 60 * 60 * 1000;

const windows = new Map<string, { start: number; count: number }>();

export class RateLimitError extends Error {
  constructor() {
    super("That's a lot of stories for one hour! Please try again a little later.");
    this.name = "RateLimitError";
  }
}

/** The visitor's address as Vercel (or any proxy) reports it; "local" when there is none. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "local";
}

/** Counts one call; throws RateLimitError once the visitor is over the bucket's hourly limit. */
export function checkRate(bucket: RateBucket, ip: string, now = Date.now()): void {
  if (windows.size > 5000) {
    for (const [key, w] of windows) if (now - w.start > WINDOW_MS) windows.delete(key);
  }
  const key = `${bucket}:${ip}`;
  const current = windows.get(key);
  if (!current || now - current.start > WINDOW_MS) {
    windows.set(key, { start: now, count: 1 });
    return;
  }
  if (current.count >= RATE_LIMITS[bucket]) throw new RateLimitError();
  current.count++;
}

/** For tests. */
export function resetRateLimits(): void {
  windows.clear();
}
