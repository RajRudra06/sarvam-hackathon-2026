import { resetRateLimits } from "@/lib/api/rate-limit";
import { describe, expect, it, vi, beforeEach } from "vitest";

const buildPageKit = vi.fn();
vi.mock("@/lib/pagekit/build", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/pagekit/build")>();
  return { ...real, buildPageKit: (...args: unknown[]) => buildPageKit(...args) };
});
const { POST } = await import("@/app/api/page-kit/route");
const { PageKitRequestError } = await import("@/lib/pagekit/build");

const post = (body: unknown) => POST(new Request("http://localhost/api/page-kit", { method: "POST", body: JSON.stringify(body) }));

describe("POST /api/page-kit", () => {
  beforeEach(() => {
    resetRateLimits();
    buildPageKit.mockReset();
  });

  it("returns the kit and how many attempts it took", async () => {
    buildPageKit.mockResolvedValue({ kit: { title: "T" }, attempts: 1 });
    const response = await post({ pages: ["p"], childLanguage: "hi-IN", childAge: 9, bookLanguage: "en-IN" });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ kit: { title: "T" }, attempts: 1 });
  });

  it("passes a book's context on to the kit, and refuses a book with no title", async () => {
    buildPageKit.mockResolvedValue({ kit: { title: "T" }, attempts: 1 });
    const book = { title: "Panchatantra", storySoFar: ["The crow was thirsty."], characters: [], hero: "कौआ" };
    expect((await post({ pages: ["p"], childLanguage: "hi-IN", childAge: 9, bookLanguage: "en-IN", book })).status).toBe(200);
    expect(buildPageKit.mock.calls[0][0]).toMatchObject({ book });
    expect((await post({ pages: ["p"], childLanguage: "hi-IN", childAge: 9, bookLanguage: "en-IN", book: { ...book, title: " " } })).status).toBe(400);
  });

  it("passes what the picture shows on to the kit, and refuses an essay", async () => {
    buildPageKit.mockResolvedValue({ kit: { title: "T" }, attempts: 1 });
    const body = { pages: ["p"], childLanguage: "hi-IN", childAge: 9, bookLanguage: "en-IN" };
    expect((await post({ ...body, picture: "A crow on a pot." })).status).toBe(200);
    expect(buildPageKit.mock.calls[0][0]).toMatchObject({ picture: "A crow on a pot." });
    expect((await post({ ...body, picture: "x".repeat(801) })).status).toBe(400);
  });

  it("refuses a body with missing fields as 400", async () => {
    const response = await post({ pages: ["p"] });
    expect(response.status).toBe(400);
    expect(buildPageKit).not.toHaveBeenCalled();
  });

  it("turns a request problem into a 400 with its message", async () => {
    buildPageKit.mockImplementation(async () => {
      throw new PageKitRequestError("Child's age should be between 4 and 16.");
    });
    const response = await post({ pages: ["p"], childLanguage: "hi-IN", childAge: 40, bookLanguage: "en-IN" });
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/age/);
  });

  it("refuses a visitor's 21st kit in an hour with a friendly 429, before calling 105B", async () => {
    buildPageKit.mockResolvedValue({ kit: { title: "T" }, attempts: 1 });
    const body = { pages: ["p"], childLanguage: "hi-IN", childAge: 9, bookLanguage: "en-IN" };
    const send = () => POST(new Request("http://localhost/api/page-kit", { method: "POST", headers: { "x-forwarded-for": "203.0.113.9" }, body: JSON.stringify(body) }));
    for (let i = 0; i < 20; i++) expect((await send()).status).toBe(200);
    const blocked = await send();
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error).toMatch(/a lot of stories/);
    expect(buildPageKit).toHaveBeenCalledTimes(20);
  });
});
