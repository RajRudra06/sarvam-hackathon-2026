import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sarvamRequest, SarvamError, type TraceEntry } from "@/lib/sarvam/client";

const FAKE_KEY = "test-key-should-never-appear";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
}

const noSleep = async () => {};

describe("sarvamRequest", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = FAKE_KEY;
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
  });

  it("sends the key header and JSON body, and returns parsed JSON", async () => {
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      expect(headers["api-subscription-key"]).toBe(FAKE_KEY);
      expect(headers["Content-Type"]).toBe("application/json");
      expect(JSON.parse(init?.body as string)).toEqual({ hello: "world" });
      return jsonResponse(200, { ok: true });
    });
    const result = await sarvamRequest<{ ok: boolean }>("/translate", {
      product: "Mayura",
      json: { hello: "world" },
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(result).toEqual({ ok: true });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0][0]).toBe("https://api.sarvam.ai/translate");
  });

  it("retries a 503 and then succeeds, recording both attempts in the trace", async () => {
    const responses = [jsonResponse(503, "busy"), jsonResponse(200, { ok: 1 })];
    const fetchImpl = vi.fn(async () => responses.shift()!);
    const trace: TraceEntry[] = [];
    const result = await sarvamRequest("/x", {
      product: "Sarvam 105B",
      json: {},
      retries: 2,
      trace,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      sleepImpl: noSleep,
    });
    expect(result).toEqual({ ok: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(trace.map((t) => [t.status, t.attempt])).toEqual([
      [503, 1],
      [200, 2],
    ]);
  });

  it("does not retry a 400 and throws a SarvamError with the status", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(400, { error: "bad output_format" }));
    const promise = sarvamRequest("/doc-ai/v1/job/parse", {
      product: "Document AI",
      json: {},
      retries: 3,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      sleepImpl: noSleep,
    });
    await expect(promise).rejects.toBeInstanceOf(SarvamError);
    await expect(promise).rejects.toMatchObject({ status: 400, product: "Document AI" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("explains a 402 as out of credits and does not retry it", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(402, "no credits"));
    await expect(
      sarvamRequest("/text-to-speech", {
        product: "Bulbul",
        json: {},
        retries: 2,
        fetchImpl: fetchImpl as unknown as typeof fetch,
        sleepImpl: noSleep,
      }),
    ).rejects.toThrow(/out of credits/);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("times out a hanging request, retries it, and reports the timeout", async () => {
    const fetchImpl = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
        }),
    );
    const trace: TraceEntry[] = [];
    await expect(
      sarvamRequest("/v2/chat/completions", {
        product: "Sarvam 105B",
        json: {},
        timeoutMs: 20,
        retries: 1,
        trace,
        fetchImpl: fetchImpl as unknown as typeof fetch,
        sleepImpl: noSleep,
      }),
    ).rejects.toThrow(/timed out after 20 ms/);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(trace.every((t) => t.status === "timeout")).toBe(true);
  });

  it("never puts the API key into error messages", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(401, "unauthorised"));
    try {
      await sarvamRequest("/speech-to-text", {
        product: "Saaras",
        json: {},
        fetchImpl: fetchImpl as unknown as typeof fetch,
      });
      expect.unreachable();
    } catch (error) {
      expect(String((error as Error).message)).not.toContain(FAKE_KEY);
      expect(JSON.stringify(error)).not.toContain(FAKE_KEY);
    }
  });

  it("fails clearly when the key is missing", async () => {
    delete process.env.SARVAM_API_KEY;
    await expect(sarvamRequest("/x", { product: "Bulbul", json: {} })).rejects.toThrow(/SARVAM_API_KEY is not set/);
  });

  it("rejects a 200 response that is not JSON", async () => {
    const fetchImpl = vi.fn(async () => new Response("<html>oops</html>", { status: 200 }));
    await expect(
      sarvamRequest("/x", { product: "Mayura", json: {}, fetchImpl: fetchImpl as unknown as typeof fetch }),
    ).rejects.toThrow(/not JSON/);
  });
});
