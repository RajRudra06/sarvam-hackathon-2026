import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimits } from "@/lib/api/rate-limit";
import { SarvamError } from "@/lib/sarvam/client";

const dictate = vi.fn();
vi.mock("@/lib/sarvam/dictate", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/sarvam/dictate")>();
  return { ...real, dictate: (...args: unknown[]) => dictate(...args) };
});
const { POST } = await import("@/app/api/dictate/route");

function post(fields: { audio?: Blob; language?: string; names?: string }) {
  const form = new FormData();
  if (fields.audio) form.append("audio", fields.audio, "piece-1");
  if (fields.language) form.append("language", fields.language);
  if (fields.names !== undefined) form.append("names", fields.names);
  return POST(new Request("http://localhost/api/dictate", { method: "POST", body: form }));
}
const speech = new Blob([new Uint8Array(1000)], { type: "audio/webm;codecs=opus" });
const heard = { transcript: "अं कावला पाणी", text: "कावळा पाणी.", degraded: null, corrections: [], seconds: 4 };

describe("POST /api/dictate", () => {
  beforeEach(() => {
    dictate.mockReset();
    resetRateLimits();
  });

  it("returns the raw words and the finished text, and passes the story's names to Dictate", async () => {
    dictate.mockResolvedValue(heard);
    const response = await post({ audio: speech, language: "mr-IN", names: JSON.stringify(["कावळा", "मीरा"]) });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ transcript: "अं कावला पाणी", text: "कावळा पाणी.", degraded: null });
    expect(dictate.mock.calls[0][1]).toBe("mr-IN");
    expect(dictate.mock.calls[0][2]).toMatchObject({ names: ["कावळा", "मीरा"] });
  });

  it("works without names", async () => {
    dictate.mockResolvedValue(heard);
    expect((await post({ audio: speech, language: "mr-IN" })).status).toBe(200);
    expect(dictate.mock.calls[0][2]).toMatchObject({ names: [] });
  });

  it.each([
    ["no recording", { language: "mr-IN" }],
    ["an unsupported language", { audio: speech, language: "fr-FR" }],
    ["a file that isn't audio", { audio: new Blob(["x"], { type: "text/plain" }), language: "mr-IN" }],
    ["a recording over 2 MB", { audio: new Blob([new Uint8Array(2_000_001)], { type: "audio/webm" }), language: "mr-IN" }],
    ["names that aren't a list", { audio: speech, language: "mr-IN", names: "कावळा" }],
    ["too many names", { audio: speech, language: "mr-IN", names: JSON.stringify(Array.from({ length: 21 }, (_, i) => `n${i}`)) }],
    ["a name that isn't text", { audio: speech, language: "mr-IN", names: JSON.stringify([7]) }],
  ])("refuses %s as 400 without calling Dictate", async (_label, fields) => {
    const response = await post(fields);
    expect(response.status).toBe(400);
    expect(dictate).not.toHaveBeenCalled();
  });

  it("reports running out of credits as 402", async () => {
    dictate.mockImplementation(async () => {
      throw new SarvamError("out of credits", 402, "Dictate", "/v2/dictate");
    });
    expect((await post({ audio: speech, language: "mr-IN" })).status).toBe(402);
  });

  it("reports a Dictate failure as 502, so the app can fall back to Saaras", async () => {
    dictate.mockImplementation(async () => {
      throw new SarvamError("busy", 503, "Dictate", "/v2/dictate");
    });
    expect((await post({ audio: speech, language: "mr-IN" })).status).toBe(502);
  });
});
