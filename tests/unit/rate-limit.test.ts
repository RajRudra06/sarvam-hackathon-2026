import { beforeEach, describe, expect, it } from "vitest";
import { checkRate, clientIp, RATE_LIMITS, RateLimitError, resetRateLimits } from "@/lib/api/rate-limit";

describe("checkRate", () => {
  beforeEach(() => resetRateLimits());

  it("allows exactly the hourly limit, then refuses", () => {
    for (let i = 0; i < RATE_LIMITS["page-kit"]; i++) checkRate("page-kit", "1.2.3.4", 1000);
    expect(() => checkRate("page-kit", "1.2.3.4", 1000)).toThrow(RateLimitError);
  });

  it("counts each visitor and each kind of call separately", () => {
    for (let i = 0; i < RATE_LIMITS["page-kit"]; i++) checkRate("page-kit", "1.1.1.1", 1000);
    expect(() => checkRate("page-kit", "2.2.2.2", 1000)).not.toThrow();
    expect(() => checkRate("speak", "1.1.1.1", 1000)).not.toThrow();
  });

  it("starts a fresh hour after the window passes", () => {
    for (let i = 0; i < RATE_LIMITS.scan; i++) checkRate("scan", "9.9.9.9", 0);
    expect(() => checkRate("scan", "9.9.9.9", 60 * 60 * 1000 + 1)).not.toThrow();
  });
});

describe("clientIp", () => {
  const req = (headers: Record<string, string>) => new Request("http://x", { headers });
  it("uses the first address Vercel forwards", () => {
    expect(clientIp(req({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
  });
  it("falls back to x-real-ip, then to 'local'", () => {
    expect(clientIp(req({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientIp(req({}))).toBe("local");
  });
});
