import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimits } from "@/lib/api/rate-limit";
import { SarvamError } from "@/lib/sarvam/client";

const transcribe = vi.fn();
vi.mock("@/lib/sarvam/stt", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/sarvam/stt")>();
  return { ...real, transcribe: (...args: unknown[]) => transcribe(...args) };
});
const { POST } = await import("@/app/api/transcribe/route");

function post(fields: { audio?: Blob; language?: string }) {
  const form = new FormData();
  if (fields.audio) form.append("audio", fields.audio, "piece-1");
  if (fields.language) form.append("language", fields.language);
  return POST(new Request("http://localhost/api/transcribe", { method: "POST", body: form }));
}
const speech = new Blob([new Uint8Array(1000)], { type: "audio/webm;codecs=opus" });

describe("POST /api/transcribe", () => {
  beforeEach(() => {
    transcribe.mockReset();
    resetRateLimits();
  });

  it("returns what Saaras wrote down", async () => {
    transcribe.mockResolvedValue("कावळ्याला तहान लागली होती।");
    const response = await post({ audio: speech, language: "mr-IN" });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ text: "कावळ्याला तहान लागली होती।" });
    expect(transcribe.mock.calls[0][1]).toBe("mr-IN");
  });

  it.each([
    ["no recording", { language: "mr-IN" }],
    ["an unsupported language", { audio: speech, language: "fr-FR" }],
    ["a file that isn't audio", { audio: new Blob(["x"], { type: "text/plain" }), language: "mr-IN" }],
    ["a recording over 2 MB", { audio: new Blob([new Uint8Array(2_000_001)], { type: "audio/webm" }), language: "mr-IN" }],
  ])("refuses %s as 400 without calling Saaras", async (_label, fields) => {
    const response = await post(fields);
    expect(response.status).toBe(400);
    expect(transcribe).not.toHaveBeenCalled();
  });

  it("reports running out of credits as 402", async () => {
    transcribe.mockImplementation(async () => {
      throw new SarvamError("out of credits", 402, "Saaras", "/speech-to-text");
    });
    expect((await post({ audio: speech, language: "mr-IN" })).status).toBe(402);
  });
});
