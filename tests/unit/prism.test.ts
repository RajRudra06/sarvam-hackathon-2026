import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decide, PRISM_MODEL, yes } from "@/lib/sarvam/prism";
import { checkRetelling, ON_TOPIC_AT, retellingQuestions, TOLD_AT } from "@/lib/teachback/check";

const EVENTS = [
  { id: "e1", text: "The crow was very thirsty.", childText: "कौआ बहुत प्यासा था।" },
  { id: "e2", text: "He found a pitcher with a little water.", childText: "उसे एक घड़ा मिला।" },
  { id: "e3", text: "He dropped pebbles into the pitcher.", childText: "उसने कंकड़ डाले।" },
];

function prismReply(probabilities: Record<string, number>) {
  let sent: Record<string, unknown> | undefined;
  const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    sent = JSON.parse(String(init?.body));
    const answers = Object.fromEntries(Object.entries(probabilities).map(([id, p]) => [id, { type: "noul", noul: p }]));
    return new Response(JSON.stringify({ model: PRISM_MODEL, answers, usage: { input_tokens: 400, output_tokens: 0 } }), { status: 200 });
  });
  return { fetchImpl: fetchImpl as unknown as typeof fetch, sent: () => sent, calls: fetchImpl.mock.calls };
}

beforeEach(() => {
  process.env.SARVAM_API_KEY = "k";
});
afterEach(() => {
  delete process.env.SARVAM_API_KEY;
});

describe("Prism decide()", () => {
  it("posts model, state and questions only (Prism refuses max_tokens, temperature and stream)", async () => {
    const reply = prismReply({ q: 0.8 });
    const answers = await decide("some text", { q: { type: "noul", instructions: "Is it?" } }, { fetchImpl: reply.fetchImpl });
    expect(String(reply.calls[0][0])).toMatch(/\/v2\/systemone$/);
    expect(Object.keys(reply.sent()!).sort()).toEqual(["model", "questions", "state"]);
    expect(reply.sent()!.model).toBe("sarvam-prism");
    expect(yes(answers.q)).toBe(0.8);
  });

  it("fails when an answer is missing", async () => {
    const reply = prismReply({ a: 0.9 });
    await expect(decide("x", { a: { type: "noul", instructions: "?" }, b: { type: "noul", instructions: "?" } }, { fetchImpl: reply.fetchImpl })).rejects.toThrow(/no answer for b/);
  });
});

describe("checkRetelling()", () => {
  it("asks one main-point question per event plus the on-topic gate, in one call, with the child's words as state", async () => {
    const reply = prismReply({ e1: 0.9, e2: 0.2, e3: 0.7, on_topic: 0.95 });
    const check = await checkRetelling("कौआ प्यासा था। उसने कंकड़ डाले।", EVENTS, { fetchImpl: reply.fetchImpl });
    expect(reply.calls).toHaveLength(1);
    const sent = reply.sent()!;
    expect(sent.state).toBe("कौआ प्यासा था। उसने कंकड़ डाले।");
    const questions = sent.questions as Record<string, { type: string; instructions: string; criteria?: unknown }>;
    expect(Object.keys(questions)).toEqual(["e1", "e2", "e3", "on_topic"]);
    expect(questions.e3.instructions).toContain("main point");
    expect(questions.e3.instructions).toContain("He dropped pebbles into the pitcher. (उसने कंकड़ डाले।)");
    expect(questions.e3.criteria).toBeUndefined(); // Prism ignores them next to instructions
    expect(check).toMatchObject({ onTopic: true, told: 2, total: 3 });
    expect(check.events.map((e) => e.told)).toEqual([true, false, true]);
  });

  it(`counts an event as told from ${TOLD_AT} up`, async () => {
    const reply = prismReply({ e1: TOLD_AT, e2: TOLD_AT - 0.01, e3: 0.99, on_topic: 0.9 });
    const check = await checkRetelling("…", EVENTS, { fetchImpl: reply.fetchImpl });
    expect(check.events.map((e) => e.told)).toEqual([true, false, true]);
  });

  it(`counts nothing when the retelling is about something else (gate below ${ON_TOPIC_AT})`, async () => {
    // Real Prism gave an off-topic "my school had a sports day" 0.66–0.75 on some events; the gate stops that.
    const reply = prismReply({ e1: 0.6, e2: 0.75, e3: 0.66, on_topic: 0.02 });
    const check = await checkRetelling("मेरे स्कूल में आज खेल का दिन था।", EVENTS, { fetchImpl: reply.fetchImpl });
    expect(check).toMatchObject({ onTopic: false, told: 0, total: 3 });
  });

  it("refuses an event id that clashes with the gate question", async () => {
    await expect(checkRetelling("x", [{ id: "on_topic", text: "abc", childText: "abc" }])).rejects.toThrow(/can't be an event id/);
  });

  it("names every event in the gate question so Prism knows the story", () => {
    const gate = retellingQuestions(EVENTS).on_topic as { instructions: string };
    for (const e of EVENTS) expect(gate.instructions).toContain(e.text);
  });
});
