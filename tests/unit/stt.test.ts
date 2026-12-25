import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { audioFileName, STT_MODEL, transcribe } from "@/lib/sarvam/stt";

describe("audioFileName", () => {
  it.each([
    ["audio/webm;codecs=opus", "retelling.webm"],
    ["audio/mp4", "retelling.m4a"],
    ["audio/ogg", "retelling.ogg"],
    ["audio/wav", "retelling.wav"],
    ["", "retelling.webm"],
  ])("%s → %s", (type, name) => expect(audioFileName(type)).toBe(name));
});

describe("Saaras transcribe()", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = "k";
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
  });

  it("sends the audio with saaras:v4, transcribe mode and the language, and returns the text", async () => {
    let sent: FormData | undefined;
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      sent = init?.body as FormData;
      return new Response(JSON.stringify({ transcript: "  कावळ्याला तहान लागली होती।  ", language_code: "mr-IN" }), { status: 200 });
    });
    const text = await transcribe(new Blob(["x"], { type: "audio/webm;codecs=opus" }), "mr-IN", { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(text).toBe("कावळ्याला तहान लागली होती।");
    expect(String(fetchImpl.mock.calls[0][0])).toMatch(/\/speech-to-text$/);
    expect(sent?.get("model")).toBe(STT_MODEL);
    expect(sent?.get("mode")).toBe("transcribe");
    expect(sent?.get("language_code")).toBe("mr-IN");
    expect((sent?.get("file") as File).name).toBe("retelling.webm");
    // Saaras refuses "audio/webm;codecs=opus" (found live on 25 Dec); only the bare type is sent.
    expect((sent?.get("file") as File).type).toBe("audio/webm");
  });

  it("treats a reply without a transcript as an error", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ language_code: "mr-IN" }), { status: 200 }));
    await expect(transcribe(new Blob(["x"], { type: "audio/webm" }), "mr-IN", { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow(/no transcript/);
  });
});
