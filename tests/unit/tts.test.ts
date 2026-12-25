import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HOST_VOICES, speak, TTS_MODEL } from "@/lib/sarvam/tts";
import { SPOKEN_LANGUAGE_CODES } from "@/lib/languages";

describe("Bulbul speak()", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = "k";
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
  });

  it("has a host voice for every language the child can be spoken to in", () => {
    expect(Object.keys(HOST_VOICES).sort()).toEqual([...SPOKEN_LANGUAGE_CODES].sort());
  });

  it("asks bulbul:v4-flash for the language's host voice and returns the audio", async () => {
    let body: Record<string, unknown> = {};
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      body = JSON.parse(init?.body as string);
      return new Response(JSON.stringify({ audios: ["UklGRg=="] }), { status: 200 });
    });
    const audio = await speak("  मी कावळा आहे  ", "mr-IN", { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(audio).toBe("UklGRg==");
    expect(body).toEqual({ text: "मी कावळा आहे", target_language_code: "mr-IN", model: TTS_MODEL, speaker: "rupali_mr_stories" });
    expect(String(fetchImpl.mock.calls[0][0])).toMatch(/\/text-to-speech$/);
  });

  it("refuses a language without a voice before calling Sarvam", async () => {
    const fetchImpl = vi.fn();
    await expect(speak("hello", "fr-FR", { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow(/No voice/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("treats a reply with no audio as an error", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ audios: [] }), { status: 200 }));
    await expect(speak("hello", "en-IN", { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow(/no audio/);
  });
});
