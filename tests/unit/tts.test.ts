import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { speak, TTS_MODEL, TTS_MODEL_V3, voiceFor, VOICES } from "@/lib/sarvam/tts";
import { SPOKEN_LANGUAGE_CODES } from "@/lib/languages";

describe("Bulbul speak()", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = "k";
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
  });

  it("has a female and a male voice for every language the child can be spoken to in", () => {
    expect(Object.keys(VOICES).sort()).toEqual([...SPOKEN_LANGUAGE_CODES].sort());
    for (const voices of Object.values(VOICES)) expect(voices.female.speaker).not.toBe(voices.male.speaker);
  });

  it("uses the male voice only for a male character; female for female, unknown or old kits", () => {
    expect(voiceFor("mr-IN", "male")).toEqual({ model: TTS_MODEL, speaker: "mukul_mr_stories" });
    for (const g of ["female", "unknown", undefined, null]) expect(voiceFor("mr-IN", g)).toEqual({ model: TTS_MODEL, speaker: "rupali_mr_stories" });
    expect(voiceFor("fr-FR", "male")).toBeUndefined();
  });

  it("borrows bulbul:v3 where v4-flash has no voice: a female Punjabi voice and a male Odia one", async () => {
    let body: Record<string, unknown> = {};
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      body = JSON.parse(init?.body as string);
      return new Response(JSON.stringify({ audios: ["UklGRg=="] }), { status: 200 });
    });
    await speak("ਸਤ ਸ੍ਰੀ ਅਕਾਲ", "pa-IN", { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(body).toMatchObject({ model: TTS_MODEL_V3, speaker: "ishita" });
    await speak("ନମସ୍କାର", "od-IN", { gender: "male", fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(body).toMatchObject({ model: TTS_MODEL_V3, speaker: "shubh" });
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
