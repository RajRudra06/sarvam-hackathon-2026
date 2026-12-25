import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimits } from "@/lib/api/rate-limit";
import { SarvamError } from "@/lib/sarvam/client";

const translateMock = vi.fn();
vi.mock("@/lib/sarvam/translate", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/sarvam/translate")>();
  return { ...real, translate: (...args: unknown[]) => translateMock(...args) };
});
const { POST } = await import("@/app/api/translate/route");

describe("POST /api/translate", () => {
  const post = (body: unknown) => POST(new Request("http://localhost/api/translate", { method: "POST", body: JSON.stringify(body) }));

  beforeEach(() => {
    resetRateLimits();
    translateMock.mockReset();
  });

  it("returns the page in the child's language", async () => {
    translateMock.mockResolvedValue("तो एक उष्ण दिवस होता.");
    const response = await post({ text: "It was a hot day.", source: "en-IN", target: "mr-IN" });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ text: "तो एक उष्ण दिवस होता." });
    expect(translateMock).toHaveBeenCalledWith("It was a hot day.", "en-IN", "mr-IN", expect.anything());
  });

  it.each([
    ["missing fields", {}],
    ["an unknown book language", { text: "hi", source: "fr-FR", target: "hi-IN" }],
    ["an unknown child language", { text: "hi", source: "en-IN", target: "fr-FR" }],
    ["empty text", { text: "  ", source: "en-IN", target: "hi-IN" }],
    ["text over 8,000 characters", { text: "a".repeat(8001), source: "en-IN", target: "hi-IN" }],
  ])("refuses %s as 400 without calling Sarvam", async (_label, body) => {
    translateMock.mockResolvedValue("x");
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(translateMock).not.toHaveBeenCalled();
  });

  it("reports running out of credits as 402", async () => {
    translateMock.mockImplementation(async () => {
      throw new SarvamError("no credits", 402, "Mayura", "/translate");
    });
    const response = await post({ text: "Hello", source: "en-IN", target: "hi-IN" });
    expect(response.status).toBe(402);
  });
});
