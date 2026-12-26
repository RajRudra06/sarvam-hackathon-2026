import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DICTATE_MODEL, MAX_NAMES, RETELLING_RULES, dictate, dictateLanguage, vocabularyFor } from "@/lib/sarvam/dictate";

const reply = (body: object, status = 200) => new Response(JSON.stringify(body), { status });
const speech = new Blob(["x"], { type: "audio/webm;codecs=opus" });

describe("dictateLanguage", () => {
  it("spells Odia the way Dictate wants it, and leaves the rest alone", () => {
    expect(dictateLanguage("od-IN")).toBe("or-IN");
    expect(dictateLanguage("mr-IN")).toBe("mr-IN");
    expect(dictateLanguage("en-IN")).toBe("en-IN");
  });
});

describe("vocabularyFor", () => {
  it("trims, drops empty and repeated names (any case), and keeps the order", () => {
    expect(vocabularyFor([" कावळा ", "", "Meera", "meera", "कावळा", "  "])).toEqual([{ word: "कावळा" }, { word: "Meera" }]);
  });
  it("drops names over 64 characters, which Dictate refuses", () => {
    expect(vocabularyFor(["x".repeat(65), "ससा"])).toEqual([{ word: "ससा" }]);
  });
  it(`sends at most ${MAX_NAMES} names`, () => {
    expect(vocabularyFor(Array.from({ length: 30 }, (_, i) => `name${i}`))).toHaveLength(MAX_NAMES);
  });
});

describe("Dictate dictate()", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = "k";
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
  });

  const call = async (body: object, names?: string[], language = "mr-IN") => {
    let sent: FormData | undefined;
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      sent = init?.body as FormData;
      return reply(body);
    });
    const result = await dictate(speech, language, { names, fetchImpl: fetchImpl as unknown as typeof fetch });
    return { result, sent: sent!, url: String(fetchImpl.mock.calls[0][0]) };
  };

  it("sends the piece with the pinned model, the language, transcribe mode, the clean style and the names", async () => {
    const { sent, url } = await call({ transcript: "x", text: "x", degraded: null, corrections: [] }, ["कावळा", "मीरा"]);
    expect(url).toMatch(/\/v2\/dictate$/);
    expect(sent.get("model")).toBe(DICTATE_MODEL);
    expect(sent.get("language_code")).toBe("mr-IN");
    expect(sent.get("mode")).toBe("transcribe");
    expect(JSON.parse(String(sent.get("style")))).toEqual({ preset: "clean", rules: RETELLING_RULES });
    expect(JSON.parse(String(sent.get("vocabulary")))).toEqual([{ word: "कावळा" }, { word: "मीरा" }]);
    // Browsers say "audio/webm;codecs=opus"; only the bare type goes out.
    expect((sent.get("file") as File).type).toBe("audio/webm");
    expect((sent.get("file") as File).name).toBe("retelling.webm");
  });

  it("leaves vocabulary out when there are no names (an empty part is a 400)", async () => {
    const { sent } = await call({ transcript: "x", text: "x" }, []);
    expect(sent.has("vocabulary")).toBe(false);
  });

  it("sends Odia as or-IN", async () => {
    const { sent } = await call({ transcript: "x", text: "x" }, [], "od-IN");
    expect(sent.get("language_code")).toBe("or-IN");
  });

  it("returns the raw transcript and the finished text separately", async () => {
    const { result } = await call({
      transcript: " अं कावला ने ने पाणी प्यायला ",
      text: "कावळ्याने पाणी प्यायले.",
      degraded: null,
      corrections: [{ heard: "कावला", wrote: "कावळा", source: "vocabulary" }],
      usage: { audio_duration_s: 6.4, words: 6 },
    });
    expect(result).toEqual({
      transcript: "अं कावला ने ने पाणी प्यायला",
      text: "कावळ्याने पाणी प्यायले.",
      degraded: null,
      corrections: [{ heard: "कावला", wrote: "कावळा" }],
      seconds: 6.4,
    });
  });

  it("falls back to the raw words when the clean-up did not run", async () => {
    const { result } = await call({ transcript: "कावळा पाणी", text: "", degraded: "llm_timeout", corrections: [] });
    expect(result.text).toBe("कावळा पाणी");
    expect(result.degraded).toBe("llm_timeout");
  });

  it("treats a reply without a transcript as an error", async () => {
    await expect(call({ text: "x" })).rejects.toThrow(/no transcript/);
  });

  it("names Dictate in the trace", async () => {
    const trace: { product: string }[] = [];
    const fetchImpl = vi.fn(async () => reply({ transcript: "x", text: "x" }));
    await dictate(speech, "mr-IN", { trace: trace as never, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(trace[0]).toMatchObject({ product: "Dictate", endpoint: "/v2/dictate", status: 200 });
  });
});
