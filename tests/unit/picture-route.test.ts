import { resetRateLimits } from "@/lib/api/rate-limit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SarvamError } from "@/lib/sarvam/client";

const describePicture = vi.fn();
vi.mock("@/lib/sarvam/vision", () => ({ describePicture: (...args: unknown[]) => describePicture(...args) }));

const { POST } = await import("@/app/api/picture/route");

const photo = (name = "page.jpg", type = "image/jpeg", bytes = 1000) => new File([new Uint8Array(bytes)], name, { type });
function pictureRequest(files: File[]) {
  const form = new FormData();
  for (const file of files) form.append("pages", file);
  return new Request("http://localhost/api/picture", { method: "POST", body: form });
}

describe("POST /api/picture", () => {
  beforeEach(() => {
    resetRateLimits();
    describePicture.mockReset();
  });

  it("asks Token Factory what the picture shows, with the same photos the scan gets", async () => {
    describePicture.mockResolvedValue("A black crow sits on a clay pot.");
    const response = await POST(pictureRequest([photo("a.jpg"), photo("b.png", "image/png")]));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ picture: "A black crow sits on a clay pot." });
    expect((describePicture.mock.calls[0][0] as File[]).map((f) => f.name)).toEqual(["a.jpg", "b.png"]);
  });

  it("answers null for a page of only text", async () => {
    describePicture.mockResolvedValue(null);
    expect(await (await POST(pictureRequest([photo()]))).json()).toMatchObject({ picture: null });
  });

  it.each([
    ["no photos", [], /at least one page/],
    ["5 photos", [photo(), photo(), photo(), photo(), photo()], /up to 4 pages/],
    ["a text file", [photo("notes.txt", "text/plain")], /not a photo/],
    ["an oversized photo", [photo("big.jpg", "image/jpeg", 2_000_001)], /too large/],
  ])("refuses %s with 400 before calling Sarvam", async (_label, files, message) => {
    const response = await POST(pictureRequest(files as File[]));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(message as RegExp);
    expect(describePicture).not.toHaveBeenCalled();
  });

  it("passes a Token Factory failure on as 502 (the browser then goes on without a picture)", async () => {
    describePicture.mockRejectedValue(new SarvamError("busy", 503, "Token Factory", "/v2/chat/completions"));
    expect((await POST(pictureRequest([photo()]))).status).toBe(502);
  });

  it("refuses a visitor's 21st picture in an hour, before calling Sarvam", async () => {
    describePicture.mockResolvedValue(null);
    for (let i = 0; i < 20; i++) expect((await POST(pictureRequest([photo()]))).status).toBe(200);
    expect((await POST(pictureRequest([photo()]))).status).toBe(429);
    expect(describePicture).toHaveBeenCalledTimes(20);
  });
});
