import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_PICTURE_CHARS, VISION_MODEL, VISION_PROMPT, cleanDescription, describePicture } from "@/lib/sarvam/vision";

const reply = (content: string | null, status = 200) => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status });
const photo = (type = "image/jpeg") => new Blob([new Uint8Array([1, 2, 3])], { type });

describe("cleanDescription", () => {
  it("keeps a short description, on one line", () => {
    expect(cleanDescription("  A black crow sits on a clay pot.\n It holds a pebble.  ")).toBe("A black crow sits on a clay pot. It holds a pebble.");
  });
  it.each(["NONE", "none.", "  ", ""])("treats %j as no picture", (text) => {
    expect(cleanDescription(text)).toBeNull();
  });
  it(`cuts a long description at a sentence end, within ${MAX_PICTURE_CHARS} characters`, () => {
    const long = Array.from({ length: 40 }, (_, i) => `Sentence number ${i} about the crow.`).join(" ");
    const out = cleanDescription(long)!;
    expect(out.length).toBeLessThanOrEqual(MAX_PICTURE_CHARS);
    expect(out.endsWith(".")).toBe(true);
  });
});

describe("Token Factory describePicture()", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = "k";
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
  });

  it("sends Gemma 4 the prompt and each photo as a data URI, and returns the description", async () => {
    let body: { model: string; messages: { content: { type: string; text?: string; image_url?: { url: string } }[] }[]; max_tokens: number };
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      body = JSON.parse(String(init?.body));
      return reply("A black crow sits on the rim of a clay pot with a pebble in its beak.");
    });
    const trace: { product: string }[] = [];
    const text = await describePicture([photo("image/png"), photo("image/jpeg")], { trace: trace as never, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(text).toBe("A black crow sits on the rim of a clay pot with a pebble in its beak.");
    expect(String(fetchImpl.mock.calls[0][0])).toMatch(/\/v2\/chat\/completions$/);
    expect(body!.model).toBe(VISION_MODEL);
    const [prompt, first, second] = body!.messages[0].content;
    expect(prompt).toEqual({ type: "text", text: VISION_PROMPT });
    expect(first.image_url!.url).toBe("data:image/png;base64,AQID");
    expect(second.image_url!.url).toMatch(/^data:image\/jpeg;base64,/);
    expect(trace[0]).toMatchObject({ product: "Token Factory", status: 200 });
  });

  it("skips PDFs and makes no call when there is no photo to look at", async () => {
    const fetchImpl = vi.fn();
    expect(await describePicture([photo("application/pdf")], { fetchImpl: fetchImpl as unknown as typeof fetch })).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("returns null when Gemma sees no picture", async () => {
    const fetchImpl = vi.fn(async () => reply("NONE"));
    expect(await describePicture([photo()], { fetchImpl: fetchImpl as unknown as typeof fetch })).toBeNull();
  });
});
