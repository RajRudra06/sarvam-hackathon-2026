import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CloneTextError, MAX_CLONE_CHARACTERS, speakInVoice } from "@/lib/sarvam/voice-clone";
import { splitForVoice } from "@/lib/voice-parts";

const wav = (bytes = 1000) => new Blob([new Uint8Array(bytes)], { type: "audio/wav" });

describe("splitForVoice", () => {
  it("keeps a short page whole, on one line", () => {
    expect(splitForVoice("कौआ प्यासा था।\n\nउसने कंकड़ डाले।")).toEqual(["कौआ प्यासा था। उसने कंकड़ डाले।"]);
  });
  it("packs whole sentences into parts no longer than the limit", () => {
    const sentence = "The crow dropped one more pebble into the pot. ";
    const parts = splitForVoice(sentence.repeat(50), 200);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) {
      expect(p.length).toBeLessThanOrEqual(200);
      expect(p.endsWith(".")).toBe(true);
    }
    expect(parts.join(" ")).toBe(sentence.repeat(50).trim());
  });
  it("cuts a sentence longer than the limit at a space", () => {
    const parts = splitForVoice(`${"word ".repeat(300)}end.`, 100);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(100);
    expect(parts.join(" ").split(" ")).toHaveLength(301);
  });
  it("gives nothing for an empty page", () => {
    expect(splitForVoice("  \n ")).toEqual([]);
  });
});

describe("Voice cloning speakInVoice()", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = "k";
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
  });

  it("sends the clip inline as ref_audio with the text and language, and asks for MP3", async () => {
    let form: FormData | undefined;
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      form = init?.body as FormData;
      return new Response(JSON.stringify({ audio_b64: "QUJD", request_id: "r1", audio_duration: 3.2 }), { status: 200 });
    });
    const trace: { product: string }[] = [];
    const result = await speakInVoice("  कौआ प्यासा था।  ", "hi-IN", wav(), { trace: trace as never, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(result).toEqual({ audio: "QUJD", seconds: 3.2 });
    expect(String(fetchImpl.mock.calls[0][0])).toMatch(/\/voices\/clone$/);
    expect((form!.get("ref_audio") as File).type).toBe("audio/wav");
    expect(form!.get("voice_id")).toBeNull();
    expect(form!.get("text")).toBe("कौआ प्यासा था।");
    expect(form!.get("language_code")).toBe("hi-IN");
    expect(form!.get("output_audio_codec")).toBe("mp3");
    expect(trace[0]).toMatchObject({ product: "Voice cloning", status: 200 });
  });

  it("accepts the old 'audio' field too", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ audio: "WFla" }), { status: 200 }));
    expect((await speakInVoice("hi", "en-IN", wav(), { fetchImpl: fetchImpl as unknown as typeof fetch })).audio).toBe("WFla");
  });

  it("refuses empty or over-long text before calling Sarvam", async () => {
    const fetchImpl = vi.fn();
    await expect(speakInVoice("  ", "hi-IN", wav(), { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toBeInstanceOf(CloneTextError);
    await expect(speakInVoice("x".repeat(MAX_CLONE_CHARACTERS + 1), "hi-IN", wav(), { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow(/At most 1000/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
