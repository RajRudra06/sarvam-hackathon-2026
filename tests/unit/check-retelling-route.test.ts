import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimits } from "@/lib/api/rate-limit";

const checkRetelling = vi.fn();
vi.mock("@/lib/teachback/check", () => ({ checkRetelling: (...args: unknown[]) => checkRetelling(...args) }));
const { POST } = await import("@/app/api/check-retelling/route");

const EVENTS = [
  { id: "e1", text: "The crow was thirsty.", childText: "कौआ प्यासा था।" },
  { id: "e2", text: "He dropped pebbles.", childText: "उसने कंकड़ डाले।" },
];
const post = (body: unknown) =>
  POST(new Request("http://localhost/api/check-retelling", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));

describe("POST /api/check-retelling", () => {
  beforeEach(() => {
    checkRetelling.mockReset();
    resetRateLimits();
  });

  it("returns Prism's check of the retelling", async () => {
    checkRetelling.mockResolvedValue({ onTopic: true, onTopicProbability: 0.9, events: [], told: 1, total: 2 });
    const response = await post({ retelling: "कौआ प्यासा था", events: EVENTS });
    expect(response.status).toBe(200);
    expect((await response.json()).check).toMatchObject({ told: 1, total: 2 });
    expect(checkRetelling.mock.calls[0][0]).toBe("कौआ प्यासा था");
  });

  it.each([
    ["no retelling", { events: EVENTS }],
    ["an empty retelling", { retelling: "  ", events: EVENTS }],
    ["no events", { retelling: "कौआ", events: [] }],
    ["duplicate event ids", { retelling: "कौआ प्यासा", events: [EVENTS[0], EVENTS[0]] }],
    ["more than 8 events", { retelling: "कौआ प्यासा", events: Array.from({ length: 9 }, (_, i) => ({ ...EVENTS[0], id: `e${i}` })) }],
  ])("refuses %s as 400 without calling Prism", async (_label, body) => {
    expect((await post(body)).status).toBe(400);
    expect(checkRetelling).not.toHaveBeenCalled();
  });

  it("stops after 60 checks an hour from one visitor", async () => {
    checkRetelling.mockResolvedValue({ onTopic: true, onTopicProbability: 0.9, events: [], told: 0, total: 2 });
    for (let i = 0; i < 60; i++) expect((await post({ retelling: "कौआ प्यासा", events: EVENTS })).status).toBe(200);
    expect((await post({ retelling: "कौआ प्यासा", events: EVENTS })).status).toBe(429);
  });
});
