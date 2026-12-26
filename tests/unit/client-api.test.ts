import { describe, expect, it, vi } from "vitest";
import { ApiError, buildKit, checkRetellingRemote, describePagePicture, dictatePieces, scanPages, transcribePieces, writeDownRetelling, type ScanProgress } from "@/lib/client/api";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const step = (product: string, ms = 10) => ({ product, endpoint: "/x", status: 200, ms, attempt: 1 });
const page = { name: "p1.jpg", data: new Blob(["img"], { type: "image/jpeg" }) };

/** A fake clock: sleep() moves time forward instead of waiting. */
function fakeClock() {
  let t = 0;
  return { now: () => t, sleep: vi.fn(async (ms: number) => void (t += ms)) };
}

describe("describePagePicture", () => {
  it("sends the same photos to /api/picture and returns what the picture shows", async () => {
    let sent: FormData | undefined;
    const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      expect(String(url)).toBe("/api/picture");
      sent = init?.body as FormData;
      return json({ picture: " A crow sits on a pot. ", trace: [step("Token Factory")] });
    });
    const result = await describePagePicture([page], { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(result.picture).toBe("A crow sits on a pot.");
    expect(result.trace.map((t) => t.product)).toEqual(["Token Factory"]);
    expect(sent?.getAll("pages")).toHaveLength(1);
  });

  it("never throws: a failed or empty answer is simply no picture, with its trace kept", async () => {
    const failed = vi.fn(async () => json({ error: "busy", trace: [step("Token Factory")] }, 502));
    expect(await describePagePicture([page], { fetchImpl: failed as unknown as typeof fetch })).toEqual({ picture: null, trace: [step("Token Factory")] });
    const offline = vi.fn(async () => { throw new TypeError("Failed to fetch"); });
    expect((await describePagePicture([page], { fetchImpl: offline as unknown as typeof fetch })).picture).toBeNull();
    const none = vi.fn(async () => json({ picture: null }));
    expect((await describePagePicture([page], { fetchImpl: none as unknown as typeof fetch })).picture).toBeNull();
  });
});

describe("scanPages", () => {
  it("uploads the pages with the language, polls until done, and returns text plus every Sarvam step", async () => {
    const clock = fakeClock();
    const progress: ScanProgress[] = [];
    let sentForm: FormData | undefined;
    const replies = [
      json({ jobId: "job_1", trace: [step("Document AI")] }),
      json({ done: false, status: "running", trace: [step("Document AI")] }),
      json({ done: true, status: "completed", pages: [{ pageNum: 1, text: "A crow was thirsty." }], trace: [step("Document AI"), step("Document AI")] }),
    ];
    const urls: string[] = [];
    const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      urls.push(String(url));
      if (init?.body instanceof FormData) sentForm = init.body;
      return replies.shift()!;
    });

    const result = await scanPages([page], "hi-IN", { fetchImpl: fetchImpl as unknown as typeof fetch, ...clock, onProgress: (p) => progress.push(p) });

    expect(urls).toEqual(["/api/scan", "/api/scan/job_1", "/api/scan/job_1"]);
    expect(sentForm?.get("language")).toBe("hi-IN");
    expect(sentForm?.getAll("pages")).toHaveLength(1);
    expect(result.pages[0].text).toBe("A crow was thirsty.");
    expect(result.trace).toHaveLength(4);
    expect(progress[0]).toEqual({ stage: "uploading" });
    expect(progress[1]).toMatchObject({ stage: "reading", status: "running" });
    expect(clock.sleep).toHaveBeenCalledTimes(1);
  });

  it("gives up with a clear message when Document AI takes too long", async () => {
    const clock = fakeClock();
    const fetchImpl = vi.fn(async (url: string | URL | Request) =>
      String(url) === "/api/scan" ? json({ jobId: "job_2" }) : json({ done: false, status: "pending" }),
    );
    const error = await scanPages([page], "en-IN", { fetchImpl: fetchImpl as unknown as typeof fetch, ...clock, pollMs: 1000, maxWaitMs: 5000 }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(504);
    expect(error.message).toMatch(/taking too long/);
    expect(fetchImpl.mock.calls.length).toBeLessThan(10);
  });

  it("passes the server's own message through, e.g. out of credits", async () => {
    const fetchImpl = vi.fn(async () => json({ error: "The Sarvam credits for this demo have run out. Please try a sample page.", trace: [step("Document AI")] }, 402));
    const error = await scanPages([page], "en-IN", { fetchImpl: fetchImpl as unknown as typeof fetch }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(402);
    expect(error.message).toMatch(/credits/);
    expect(error.trace).toHaveLength(1);
  });

  it("keeps the steps already taken when a later poll fails", async () => {
    const replies = [json({ jobId: "job_3", trace: [step("Document AI")] }), json({ error: "Document AI had a problem: failed", trace: [step("Document AI")] }, 502)];
    const fetchImpl = vi.fn(async () => replies.shift()!);
    const error = await scanPages([page], "en-IN", { fetchImpl: fetchImpl as unknown as typeof fetch, ...fakeClock() }).catch((e) => e);
    expect(error.message).toMatch(/Document AI had a problem/);
    expect(error.trace).toHaveLength(1);
  });

  it("refuses uploads too big for Vercel's 4.5 MB limit without sending anything", async () => {
    const fetchImpl = vi.fn();
    const big = { name: "big.jpg", data: new Blob([new Uint8Array(2_100_000)], { type: "image/jpeg" }) };
    const error = await scanPages([big, big], "en-IN", { fetchImpl: fetchImpl as unknown as typeof fetch }).catch((e) => e);
    expect(error.status).toBe(413);
    expect(error.message).toMatch(/too big to send together/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("copes with a reply that is not JSON", async () => {
    const fetchImpl = vi.fn(async () => new Response("<html>504 Gateway Timeout</html>", { status: 504 }));
    const error = await scanPages([page], "en-IN", { fetchImpl: fetchImpl as unknown as typeof fetch }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe("The request failed (504).");
  });
});

describe("buildKit", () => {
  const request = { pages: ["A crow was thirsty."], childLanguage: "mr-IN", childAge: 8, bookLanguage: "en-IN" };

  it("posts the request as JSON and returns the kit with its trace", async () => {
    let sent: unknown;
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      sent = JSON.parse(init?.body as string);
      return json({ kit: { title: "T" }, attempts: 1, trace: [step("Sarvam 105B")] });
    });
    const result = await buildKit(request, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(sent).toEqual(request);
    expect(result.kit.title).toBe("T");
    expect(result.trace).toHaveLength(1);
  });

  it("turns a refused request into an ApiError with the server's message", async () => {
    const fetchImpl = vi.fn(async () => json({ error: "Child's age should be between 4 and 16." }, 400));
    await expect(buildKit(request, { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow(/between 4 and 16/);
  });
});

describe("transcribePieces", () => {
  it("writes down every piece and joins them in recording order, even when a later piece answers first", async () => {
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const name = ((init?.body as FormData).get("audio") as File).name;
      if (name === "piece-1") {
        await new Promise((r) => setTimeout(r, 20)); // the first piece is slower
        return json({ text: "कावळ्याला तहान लागली.", trace: [step("Saaras")] });
      }
      return json({ text: " त्याने खडे टाकले. ", trace: [step("Saaras")] });
    });
    const pieces = [new Blob(["a"], { type: "audio/webm" }), new Blob(["b"], { type: "audio/webm" })];
    const result = await transcribePieces(pieces, "mr-IN", { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(result.text).toBe("कावळ्याला तहान लागली. त्याने खडे टाकले.");
    expect(result.trace).toHaveLength(2);
    expect(((fetchImpl.mock.calls[0][1] as RequestInit).body as FormData).get("language")).toBe("mr-IN");
  });

  it("skips pieces where nothing was heard", async () => {
    const replies = [json({ text: "हो" }), json({ text: "   " })];
    const fetchImpl = vi.fn(async () => replies.shift()!);
    const result = await transcribePieces([new Blob(["a"]), new Blob(["b"])], "mr-IN", { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(result.text).toBe("हो");
  });
});

describe("dictatePieces", () => {
  it("keeps the raw words and the finished text apart, joined in recording order, and sends the names", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      expect(String(url)).toBe("/api/dictate");
      const form = init?.body as FormData;
      expect(JSON.parse(String(form.get("names")))).toEqual(["कावळा"]);
      if ((form.get("audio") as File).name === "piece-1") {
        await new Promise((r) => setTimeout(r, 20)); // the first piece answers last
        return json({ transcript: "अं कावला तहान", text: "कावळ्याला तहान लागली.", trace: [step("Dictate")] });
      }
      return json({ transcript: "खडे खडे टाकले", text: "त्याने खडे टाकले.", trace: [step("Dictate")] });
    });
    const result = await dictatePieces([new Blob(["a"]), new Blob(["b"])], "mr-IN", ["कावळा"], { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(result).toEqual({
      transcript: "अं कावला तहान खडे खडे टाकले",
      text: "कावळ्याला तहान लागली. त्याने खडे टाकले.",
      trace: [step("Dictate"), step("Dictate")],
    });
  });

  it("leaves the names out when there are none", async () => {
    const fetchImpl = vi.fn(async (_u: string | URL | Request, init?: RequestInit) => {
      expect((init?.body as FormData).has("names")).toBe(false);
      return json({ transcript: "हो", text: "हो." });
    });
    await dictatePieces([new Blob(["a"])], "mr-IN", [], { fetchImpl: fetchImpl as unknown as typeof fetch });
  });
});

describe("writeDownRetelling", () => {
  it("uses Dictate when it works", async () => {
    const fetchImpl = vi.fn(async () => json({ transcript: "raw", text: "Clean.", trace: [step("Dictate")] }));
    const result = await writeDownRetelling([new Blob(["a"])], "mr-IN", [], { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(result).toMatchObject({ transcript: "raw", text: "Clean.", by: "Dictate" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("falls back to Saaras when Dictate fails, keeping Dictate's failed trace", async () => {
    const seen: unknown[] = [];
    const fetchImpl = vi.fn(async (url: string | URL | Request) =>
      String(url) === "/api/dictate" ? json({ error: "Dictate had a problem", trace: [step("Dictate")] }, 502) : json({ text: "कावळा", trace: [step("Saaras")] }),
    );
    const result = await writeDownRetelling([new Blob(["a"])], "mr-IN", ["कावळा"], { fetchImpl: fetchImpl as unknown as typeof fetch, onTrace: (t) => seen.push(...t) });
    expect(result).toEqual({ transcript: "कावळा", text: "कावळा", trace: [step("Saaras")], by: "Saaras" });
    expect(seen).toEqual([step("Dictate")]);
    expect(fetchImpl.mock.calls.map((c) => String(c[0]))).toEqual(["/api/dictate", "/api/transcribe"]);
  });

  it.each([402, 429])("does not fall back when the answer is %i (credits or too busy)", async (status) => {
    const fetchImpl = vi.fn(async () => json({ error: "no" }, status));
    await expect(writeDownRetelling([new Blob(["a"])], "mr-IN", [], { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toBeInstanceOf(ApiError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

describe("checkRetellingRemote", () => {
  it("sends only id, text and childText for each event, and returns the check with its trace", async () => {
    let sent: Record<string, unknown> | undefined;
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      sent = JSON.parse(String(init?.body));
      return json({ check: { onTopic: true, onTopicProbability: 0.9, events: [], told: 1, total: 1 }, trace: [step("Sarvam Prism")] });
    });
    const events = [{ id: "e1", text: "The crow was thirsty.", childText: "कौआ प्यासा था।", emoji: "🥵", askBack: "Why?" }];
    const result = await checkRetellingRemote("कौआ प्यासा था", events, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(sent).toEqual({ retelling: "कौआ प्यासा था", events: [{ id: "e1", text: "The crow was thirsty.", childText: "कौआ प्यासा था।" }] });
    expect(result.check.told).toBe(1);
    expect(result.trace).toHaveLength(1);
  });
});
