import { resetRateLimits } from "@/lib/api/rate-limit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SarvamError } from "@/lib/sarvam/client";

const speak = vi.fn();
vi.mock("@/lib/sarvam/tts", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/sarvam/tts")>();
  return { ...real, speak: (...args: unknown[]) => speak(...args) };
});
const { POST } = await import("@/app/api/speak/route");

const post = (body: unknown) => POST(new Request("http://localhost/api/speak", { method: "POST", body: JSON.stringify(body) }));

describe("POST /api/speak", () => {
  beforeEach(() => {
    resetRateLimits();
    speak.mockReset();
  });

  it("returns the host's audio for one line", async () => {
    speak.mockResolvedValue("UklGRg==");
    const response = await post({ text: "नमस्ते", language: "hi-IN" });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ audio: "UklGRg==" });
    expect(speak).toHaveBeenCalledWith("नमस्ते", "hi-IN", expect.objectContaining({ gender: undefined }));
  });

  it("passes the character's voice on", async () => {
    speak.mockResolvedValue("UklGRg==");
    await post({ text: "मी कावळा", language: "mr-IN", gender: "male" });
    expect(speak).toHaveBeenCalledWith("मी कावळा", "mr-IN", expect.objectContaining({ gender: "male" }));
    expect((await post({ text: "hi", language: "mr-IN", gender: "robot" })).status).toBe(400);
  });

  it.each([
    ["missing fields", {}],
    ["a language without a voice", { text: "hi", language: "fr-FR" }],
    ["empty text", { text: "   ", language: "hi-IN" }],
    ["text over 2,500 characters", { text: "क".repeat(2501), language: "hi-IN" }],
  ])("refuses %s as 400 without calling Bulbul", async (_label, body) => {
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(speak).not.toHaveBeenCalled();
  });

  it("reports running out of credits as 402", async () => {
    speak.mockImplementation(async () => {
      throw new SarvamError("out of credits", 402, "Bulbul", "/text-to-speech");
    });
    const response = await post({ text: "नमस्ते", language: "hi-IN" });
    expect(response.status).toBe(402);
  });
});
