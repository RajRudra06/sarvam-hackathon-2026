import { describe, expect, it, vi } from "vitest";
import { BuddyError, buddyReady, chatsLeft, CHATS_PER_DAY, cleanLine, deviceId, noteChat, problemOf, startBuddyChat, type BuddyState } from "@/lib/client/buddy-chat";
import type { BuddyVariables } from "@/lib/assistant/buddy-variables";

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};
const VARS: BuddyVariables = { child_name: "Asha", child_age: "8", home_language: "Marathi", buddy: "fox", start_with: "quiz", shelf: "STORY 1" };

/** A stand-in for the Voice Agents Web SDK that records what the app gave it. */
function fakeSdk(behaviour: { startError?: unknown; connects?: boolean } = {}) {
  const made: { options: Record<string, unknown>; agent: Record<string, ReturnType<typeof vi.fn>> }[] = [];
  class ConversationAgent {
    options: Record<string, unknown>;
    start = vi.fn(async () => {
      if (behaviour.startError) throw behaviour.startError;
    });
    waitForConnect = vi.fn(async () => behaviour.connects ?? true);
    stop = vi.fn(async () => undefined);
    mute = vi.fn();
    unmute = vi.fn();
    isConnected = vi.fn(() => true);
    constructor(options: Record<string, unknown>) {
      this.options = options;
      made.push({ options, agent: this as never });
    }
  }
  class BrowserAudioInterface {}
  const sdk = async () => ({ ConversationAgent, BrowserAudioInterface, InteractionType: { CALL: "call", CHAT: "chat" } }) as never;
  return { sdk, made };
}

describe("this phone's buddy chats", () => {
  it("has a random device id that stays the same", () => {
    const store = memory();
    const id = deviceId(store);
    expect(id).toMatch(/^d-[0-9a-f-]{36}$/);
    expect(deviceId(store)).toBe(id);
  });

  it(`allows ${CHATS_PER_DAY} a day, counted by the Indian day`, () => {
    const store = memory();
    const morning = Date.UTC(2026, 11, 27, 3);
    expect(chatsLeft(store, morning)).toBe(CHATS_PER_DAY);
    for (let i = 0; i < CHATS_PER_DAY; i++) noteChat(store, morning);
    expect(chatsLeft(store, morning)).toBe(0);
    expect(chatsLeft(store, Date.UTC(2026, 11, 27, 18, 31))).toBe(CHATS_PER_DAY); // after midnight IST
  });

  it("asks the server whether the buddy is set up, and treats any failure as not ready", async () => {
    expect(await buddyReady((async () => new Response(JSON.stringify({ ready: true }))) as unknown as typeof fetch)).toBe(true);
    expect(await buddyReady((async () => new Response(JSON.stringify({ ready: false }))) as unknown as typeof fetch)).toBe(false);
    expect(await buddyReady((async () => { throw new TypeError("offline"); }) as unknown as typeof fetch)).toBe(false);
  });

  it("turns the SDK's failures into the app's", () => {
    expect(problemOf({ name: "ServerError", statusCode: 503 })).toBe("not-ready");
    expect(problemOf({ name: "RateLimitError", statusCode: 429 })).toBe("limit");
    expect(problemOf({ name: "NotAllowedError" })).toBe("mic");
    expect(problemOf(new Error("boom"))).toBe("failed");
  });
});

describe("startBuddyChat", () => {
  const base = { variables: VARS, languageName: "Marathi", device: "d-1234567890", onTranscript: () => undefined };

  it("talks through our proxy with no key, placeholder ids, this phone's id, the child's language and the shelf", async () => {
    const { sdk, made } = fakeSdk();
    const states: BuddyState[] = [];
    await startBuddyChat({ ...base, onState: (s) => states.push(s) }, sdk);
    const { options } = made[0];
    expect(options).toMatchObject({ apiKey: "", baseUrl: "/api/buddy/", customHeaders: { "x-kahani-device": "d-1234567890" } });
    expect(options.config).toMatchObject({
      org_id: "kahani-saathi",
      app_id: "buddy",
      user_identifier: "d-1234567890",
      interaction_type: "call",
      input_sample_rate: 16000,
      initial_language_name: "Marathi",
      agent_variables: VARS,
    });
    expect(states).toEqual(["connecting"]);
  });

  it("passes the transcript on, as the buddy's lines and the child's", async () => {
    const { sdk, made } = fakeSdk();
    const lines: { who: string; text: string }[] = [];
    await startBuddyChat({ ...base, onState: () => undefined, onTranscript: (l) => lines.push(l) }, sdk);
    const transcript = made[0].options.transcriptCallback as (m: { role: string; content: string }) => Promise<void>;
    await transcript({ role: "bot", content: "नमस्कार आशा! " });
    await transcript({ role: "user", content: "क्विझ" });
    await transcript({ role: "bot", content: "  " });
    await transcript({ role: "user", content: "<uh>, let's play a game, spelling game." });
    await transcript({ role: "user", content: "<noise>" });
    expect(lines).toEqual([
      { who: "buddy", text: "नमस्कार आशा!" },
      { who: "child", text: "क्विझ" },
      { who: "child", text: "let's play a game, spelling game." },
    ]);
  });

  it("drops the speech-to-text's sound tags from a line, and nothing else", () => {
    expect(cleanLine("<uh>, let's play a game, spelling game.")).toBe("let's play a game, spelling game.");
    expect(cleanLine("कावळ्याला <um> पाणी हवं होतं")).toBe("कावळ्याला पाणी हवं होतं");
    expect(cleanLine("I like it <laugh>.")).toBe("I like it.");
    expect(cleanLine("<uh>")).toBe("");
    expect(cleanLine("2 < 3 and 5 > 4")).toBe("2 < 3 and 5 > 4");
    expect(cleanLine("  नमस्कार!  ")).toBe("नमस्कार!");
  });

  it("follows the call's state, and ends once", async () => {
    const { sdk, made } = fakeSdk();
    const states: BuddyState[] = [];
    const chat = await startBuddyChat({ ...base, onState: (s) => states.push(s) }, sdk);
    const onState = made[0].options.stateCallback as (s: string) => void;
    onState("speaking");
    onState("listening");
    await chat.stop();
    await (made[0].options.endCallback as () => Promise<void>)();
    expect(states).toEqual(["connecting", "speaking", "listening", "ended"]);
    expect(made[0].agent.stop).toHaveBeenCalled();
  });

  it.each([
    ["the buddy isn't set up", { startError: { name: "ServerError", statusCode: 503 } }, "not-ready"],
    ["today's chats are used up", { startError: { name: "RateLimitError", statusCode: 429 } }, "limit"],
    ["the microphone is refused", { startError: { name: "NotAllowedError" } }, "mic"],
    ["it never connects", { connects: false }, "failed"],
  ])("cleans up and says why when %s", async (_label, behaviour, problem) => {
    const { sdk, made } = fakeSdk(behaviour);
    const failure = await startBuddyChat({ ...base, onState: () => undefined }, sdk).catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(BuddyError);
    expect((failure as BuddyError).problem).toBe(problem);
    expect(made[0].agent.stop).toHaveBeenCalled();
  });
});
