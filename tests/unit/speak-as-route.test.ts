import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimits } from "@/lib/api/rate-limit";
import { SarvamError } from "@/lib/sarvam/client";

const wav = (bytes = 1000) => new Blob([new Uint8Array(bytes)], { type: "audio/wav" });

const speakInVoiceMock = vi.fn();
vi.mock("@/lib/sarvam/voice-clone", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/sarvam/voice-clone")>();
  return { ...real, speakInVoice: (...args: unknown[]) => speakInVoiceMock(...args) };
});
const { POST } = await import("@/app/api/speak-as/route");

function speakAsRequest(fields: { clip?: Blob | null; text?: string; language?: string }) {
  const form = new FormData();
  if (fields.clip !== null) form.append("clip", fields.clip ?? wav(), "grown-up.wav");
  form.append("text", fields.text ?? "कौआ प्यासा था।");
  form.append("language", fields.language ?? "hi-IN");
  return new Request("http://localhost/api/speak-as", { method: "POST", body: form });
}

describe("POST /api/speak-as", () => {
  beforeEach(() => {
    resetRateLimits();
    speakInVoiceMock.mockReset();
    speakInVoiceMock.mockImplementation(async () => ({ audio: "QUJD", seconds: 2 }));
  });

  it("reads the text in the clip's voice and returns the audio", async () => {
    const response = await POST(speakAsRequest({}));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ audio: "QUJD" });
    const [text, language, clip] = speakInVoiceMock.mock.calls[0];
    expect([text, language, (clip as File).type]).toEqual(["कौआ प्यासा था।", "hi-IN", "audio/wav"]);
  });

  it.each([
    ["no clip", { clip: null }, /voice clip/],
    ["a WebM clip", { clip: new Blob([new Uint8Array(10)], { type: "audio/webm" }) }, /must be a WAV/],
    ["a clip over 1.5 MB", { clip: wav(1_500_001) }, /too long/],
    ["no text", { text: " " }, /nothing to read/],
    ["1,001 characters", { text: "x".repeat(1001) }, /At most 1000/],
    ["an unknown language", { language: "fr-FR" }, /Unsupported language/],
  ])("refuses %s with 400 before calling Sarvam", async (_label, fields, message) => {
    const response = await POST(speakAsRequest(fields as never));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(message as RegExp);
    expect(speakInVoiceMock).not.toHaveBeenCalled();
  });

  it("passes a voice-cloning failure on as 502", async () => {
    speakInVoiceMock.mockImplementation(async () => {
      throw new SarvamError("overloaded", 503, "Voice cloning", "/voices/clone");
    });
    expect((await POST(speakAsRequest({}))).status).toBe(502);
  });
});
