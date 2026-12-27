import { beforeEach, describe, expect, it, vi } from "vitest";
import { encodeWav, wavSeconds, CLIP_RATE } from "@/lib/client/wav";

// IndexedDB, faked with a Map (the unit tests run in Node).
const store = new Map<string, unknown>();
vi.mock("idb-keyval", () => ({
  get: async (key: string) => store.get(key),
  set: async (key: string, value: unknown) => void store.set(key, value),
  del: async (key: string) => void store.delete(key),
}));
const { deleteGrownUpVoice, loadGrownUpVoice, saveGrownUpVoice, sampleVoice, SAMPLE_VOICE_URL } = await import("@/lib/client/grown-up-voice");
const { fetchSpeechAs } = await import("@/lib/client/api");

describe("encodeWav", () => {
  it("writes a 16-bit mono PCM WAV at 22,050 Hz, clamping loud samples", async () => {
    const wav = encodeWav(new Float32Array([0, 0.5, -1, 2]));
    expect(wav.type).toBe("audio/wav");
    const view = new DataView(await wav.arrayBuffer());
    const text = (at: number) => String.fromCharCode(...new Uint8Array(view.buffer, at, 4));
    expect([text(0), text(8), text(12), text(36)]).toEqual(["RIFF", "WAVE", "fmt ", "data"]);
    expect(view.getUint16(20, true)).toBe(1); // PCM
    expect(view.getUint16(22, true)).toBe(1); // mono
    expect(view.getUint32(24, true)).toBe(CLIP_RATE);
    expect(view.getUint16(34, true)).toBe(16);
    expect(view.getUint32(40, true)).toBe(8);
    expect([view.getInt16(44, true), view.getInt16(46, true), view.getInt16(48, true), view.getInt16(50, true)]).toEqual([0, 16383, -32767, 32767]);
  });
  it("knows how long a clip is from its size", () => {
    expect(wavSeconds(44 + CLIP_RATE * 2 * 12)).toBe(12);
  });
});

describe("the grown-up's voice on this phone", () => {
  beforeEach(() => store.clear());
  const clip = () => new Blob([new Uint8Array(100)], { type: "audio/wav" });

  it("is saved with a name and a fresh id, loaded back, and deleted", async () => {
    expect(await loadGrownUpVoice()).toBeNull();
    const saved = await saveGrownUpVoice({ name: "  Aai  ", clip: clip(), sample: false }, 1000);
    expect(saved).toMatchObject({ name: "Aai", sample: false, savedAt: 1000 });
    expect((await loadGrownUpVoice())?.id).toBe(saved.id);
    const again = await saveGrownUpVoice({ name: "Aai", clip: clip(), sample: false }, 2000);
    expect(again.id).not.toBe(saved.id); // a new clip never reuses readings of the old one
    await deleteGrownUpVoice();
    expect(await loadGrownUpVoice()).toBeNull();
  });

  it("ignores something that isn't a voice", async () => {
    store.set("kahani-saathi:grown-up-voice", { name: "Aai" });
    expect(await loadGrownUpVoice()).toBeNull();
  });

  it("gives the sample voice to try, from the app's own files, marked as a sample and never saved", async () => {
    await deleteGrownUpVoice();
    const fetchImpl = vi.fn(async () => new Response(new Uint8Array(500)));
    const voice = await sampleVoice("Sample voice", fetchImpl as unknown as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledWith(SAMPLE_VOICE_URL);
    expect(voice).toMatchObject({ name: "Sample voice", sample: true });
    expect(voice.clip.size).toBe(500);
    expect(await loadGrownUpVoice()).toBeNull();
  });

  it("ignores a sample voice saved by an older version, so it never sticks", async () => {
    await saveGrownUpVoice({ name: "Sample voice", clip: clip(), sample: true });
    expect(await loadGrownUpVoice()).toBeNull();
  });
});

describe("fetchSpeechAs", () => {
  const voice = { id: "v1", clip: new Blob([new Uint8Array(10)], { type: "audio/wav" }) };
  const step = { product: "Voice cloning", endpoint: "/voices/clone", status: 200, ms: 2000, attempt: 1 };
  globalThis.URL.createObjectURL ??= () => "blob:x";

  it("sends each part with the clip, all at once, and keeps reading order and each part's share", async () => {
    const texts: string[] = [];
    let open = 0;
    let most = 0;
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const form = init?.body as FormData;
      texts.push(String(form.get("text")));
      expect(form.get("language")).toBe("hi-IN");
      expect((form.get("clip") as File).type).toBe("audio/wav");
      most = Math.max(most, ++open);
      await new Promise((r) => setTimeout(r, 5));
      open--;
      return new Response(JSON.stringify({ audio: "QUJD", trace: [step] }), { status: 200 });
    });
    const page = "कौआ प्यासा था। ".repeat(90); // ~1,350 characters: two parts
    const { parts, trace } = await fetchSpeechAs(page, "hi-IN", voice, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(parts).toHaveLength(2);
    expect(most).toBe(2);
    expect(parts.map((p) => p.chars)).toEqual(texts.map((t) => t.length));
    expect(trace).toHaveLength(2);
    // Hearing it again costs nothing.
    const again = await fetchSpeechAs(page, "hi-IN", voice, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(again.trace).toEqual([]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("a failed reading can be tried again", async () => {
    const fail = vi.fn(async () => new Response(JSON.stringify({ error: "busy", trace: [step] }), { status: 502 }));
    await expect(fetchSpeechAs("एक पंक्ति।", "hi-IN", voice, { fetchImpl: fail as unknown as typeof fetch })).rejects.toThrow(/busy/);
    const ok = vi.fn(async () => new Response(JSON.stringify({ audio: "QUJD" }), { status: 200 }));
    expect((await fetchSpeechAs("एक पंक्ति।", "hi-IN", voice, { fetchImpl: ok as unknown as typeof fetch })).parts).toHaveLength(1);
  });
});
