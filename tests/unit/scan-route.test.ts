import { resetRateLimits } from "@/lib/api/rate-limit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SarvamError } from "@/lib/sarvam/client";

const startParseJob = vi.fn();
const checkParseJob = vi.fn();
vi.mock("@/lib/sarvam/docai", () => ({
  MAX_PAGES_PER_SCAN: 4,
  startParseJob: (...args: unknown[]) => startParseJob(...args),
  checkParseJob: (...args: unknown[]) => checkParseJob(...args),
}));

const describePicture = vi.fn();
vi.mock("@/lib/sarvam/vision", () => ({ describePicture: (...args: unknown[]) => describePicture(...args) }));

const { POST } = await import("@/app/api/scan/route");
const { GET } = await import("@/app/api/scan/[jobId]/route");

function photo(name = "page.jpg", type = "image/jpeg", bytes = 1000) {
  return new File([new Uint8Array(bytes)], name, { type });
}

function scanRequest(files: File[], language?: string) {
  const form = new FormData();
  for (const file of files) form.append("pages", file);
  if (language) form.append("language", language);
  return new Request("http://localhost/api/scan", { method: "POST", body: form });
}

describe("POST /api/scan", () => {
  beforeEach(() => {
    resetRateLimits();
    startParseJob.mockReset();
    describePicture.mockReset();
    describePicture.mockResolvedValue(null);
  });

  it("starts a Document AI job with the pages and book language", async () => {
    startParseJob.mockResolvedValue("job-42");
    const response = await POST(scanRequest([photo("a.jpg"), photo("b.png", "image/png")], "mr-IN"));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ jobId: "job-42" });
    const [pages, language] = startParseJob.mock.calls[0];
    expect(language).toBe("mr-IN");
    expect((pages as { name: string }[]).map((p) => p.name)).toEqual(["a.jpg", "b.png"]);
  });

  it.each([
    ["no photos", [], "en-IN", /at least one page/],
    ["5 photos", [photo(), photo(), photo(), photo(), photo()], "en-IN", /up to 4 pages/],
    ["a text file", [photo("notes.txt", "text/plain")], "en-IN", /not a photo/],
    ["an oversized photo", [photo("big.jpg", "image/jpeg", 2_000_001)], "en-IN", /too large/],
    ["an unknown language", [photo()], "xx-XX", /Unsupported book language/],
  ])("refuses %s with 400 before calling Sarvam", async (_label, files, language, message) => {
    const response = await POST(scanRequest(files as File[], language as string));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(message as RegExp);
    expect(startParseJob).not.toHaveBeenCalled();
  });

  it("asks Token Factory about the picture at the same time, and returns what it saw", async () => {
    startParseJob.mockResolvedValue("job-7");
    describePicture.mockResolvedValue("A black crow sits on a clay pot.");
    const response = await POST(scanRequest([photo("a.jpg")]));
    expect(await response.json()).toMatchObject({ jobId: "job-7", picture: "A black crow sits on a clay pot." });
    expect((describePicture.mock.calls[0][0] as File[]).map((f) => f.name)).toEqual(["a.jpg"]);
  });

  it("still starts the scan when the picture can't be described", async () => {
    startParseJob.mockResolvedValue("job-8");
    describePicture.mockRejectedValue(new SarvamError("busy", 503, "Token Factory", "/v2/chat/completions"));
    const response = await POST(scanRequest([photo()]));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ jobId: "job-8", picture: null });
  });

  it("defaults the book language to English", async () => {
    startParseJob.mockResolvedValue("job-1");
    await POST(scanRequest([photo()]));
    expect(startParseJob.mock.calls[0][1]).toBe("en-IN");
  });

  it("reports running out of credits as 402 with a friendly message", async () => {
    startParseJob.mockImplementation(async () => {
      throw new SarvamError("402", 402, "Document AI", "/doc-ai/v1/job/parse");
    });
    const response = await POST(scanRequest([photo()], "en-IN"));
    expect(response.status).toBe(402);
    expect((await response.json()).error).toMatch(/credits/);
  });

  it("reports other Sarvam failures as 502, naming the product", async () => {
    startParseJob.mockImplementation(async () => {
      throw new SarvamError("boom", 500, "Document AI", "/doc-ai/v1/job/parse");
    });
    const response = await POST(scanRequest([photo()], "en-IN"));
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ product: "Document AI" });
  });
});

describe("GET /api/scan/[jobId]", () => {
  const params = (jobId: string) => ({ params: Promise.resolve({ jobId }) });

  beforeEach(() => {
    checkParseJob.mockReset();
  });

  it("returns 'not done yet' while the job runs", async () => {
    checkParseJob.mockResolvedValue({ done: false, status: "running" });
    const response = await GET(new Request("http://localhost"), params("job-1"));
    expect(await response.json()).toMatchObject({ done: false, status: "running" });
  });

  it("returns the pages when the job is finished", async () => {
    checkParseJob.mockResolvedValue({ done: true, status: "completed", pages: [{ pageNum: 1, text: "A crow was thirsty." }] });
    const body = await (await GET(new Request("http://localhost"), params("job-1"))).json();
    expect(body.pages[0].text).toBe("A crow was thirsty.");
  });

  it("refuses a malformed job id without calling Sarvam", async () => {
    const response = await GET(new Request("http://localhost"), params("../../etc/passwd"));
    expect(response.status).toBe(400);
    expect(checkParseJob).not.toHaveBeenCalled();
  });
});
