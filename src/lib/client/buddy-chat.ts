/**
 * The browser half of the voice buddy: this phone's id, its chats left today, and one chat with the
 * Voice Agents Web SDK. The SDK is loaded only when a chat starts, so the rest of the app stays light.
 *
 * The SDK's key is empty and its baseUrl is /api/buddy/: the server adds the key and the agent's real ids
 * (src/lib/assistant/buddy-proxy.ts). The ids sent from here are placeholders on purpose.
 */
import type { BuddyVariables } from "@/lib/assistant/buddy-variables";
import { indianDay } from "@/lib/assistant/buddy-proxy";

export const CHAT_SECONDS = 180;
export const CHATS_PER_DAY = 5;
const DEVICE_KEY = "kahani-saathi:device";
const USAGE_KEY = "kahani-saathi:buddy-chats";

type Store = Pick<Storage, "getItem" | "setItem">;

/** A random id for this phone (no personal data), for the server's chats-per-day count. */
export function deviceId(store: Store = localStorage): string {
  let id = store.getItem(DEVICE_KEY);
  if (!id || !/^[a-z0-9-]{8,64}$/i.test(id)) {
    id = `d-${crypto.randomUUID()}`;
    store.setItem(DEVICE_KEY, id);
  }
  return id;
}

export function chatsLeft(store: Store = localStorage, now = Date.now()): number {
  try {
    const used = JSON.parse(store.getItem(USAGE_KEY) ?? "null") as { day: string; count: number } | null;
    return used?.day === indianDay(now) ? Math.max(0, CHATS_PER_DAY - used.count) : CHATS_PER_DAY;
  } catch {
    return CHATS_PER_DAY;
  }
}

/**
 * A transcript line as the child should see it. Sarvam's speech-to-text marks sounds that aren't words as
 * tags ("<uh>, let's play a game"), so they are dropped, with the comma or space they leave behind.
 */
export function cleanLine(text: string): string {
  return text
    .replace(/<[a-z_-]{1,20}>,?/gi, " ")
    .replace(/\s+([,.!?।])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,.]+/, "")
    .trim();
}

export function noteChat(store: Store = localStorage, now = Date.now()): void {
  const left = chatsLeft(store, now);
  store.setItem(USAGE_KEY, JSON.stringify({ day: indianDay(now), count: CHATS_PER_DAY - left + 1 }));
}

/** Whether the buddy's agent is set up on the server (costs nothing; no chat is counted). */
export async function buddyReady(fetchImpl: typeof fetch = fetch): Promise<boolean> {
  try {
    const response = await fetchImpl("/api/buddy/status");
    return response.ok && (await response.json()).ready === true;
  } catch {
    return false;
  }
}

export type BuddyState = "connecting" | "listening" | "speaking" | "ended";
export type BuddyProblem = "not-ready" | "limit" | "mic" | "failed";

export class BuddyError extends Error {
  constructor(readonly problem: BuddyProblem) {
    super(problem);
    this.name = "BuddyError";
  }
}

export interface BuddyChat {
  stop(): Promise<void>;
  mute(): void;
  unmute(): void;
}

type Sdk = typeof import("@sarvam/voice-agents-sdk/browser");
type InteractionConfig = import("@sarvam/voice-agents-sdk/browser").InteractionConfig;
const loadSdk = (): Promise<Sdk> => import("@sarvam/voice-agents-sdk/browser");

/** The SDK's failure as one of ours: not set up (503), over the limit (429), no microphone, or anything else. */
export function problemOf(error: unknown): BuddyProblem {
  const e = error as { name?: string; statusCode?: number; message?: string } | undefined;
  if (e?.name === "NotAllowedError" || e?.name === "NotFoundError" && !e.statusCode || e?.name === "NotReadableError") return "mic";
  if (e?.statusCode === 429 || e?.name === "RateLimitError") return "limit";
  if (e?.statusCode === 503) return "not-ready";
  return "failed";
}

/** Starts one chat. Resolves once connected; `onState` then follows the call until it ends. */
export async function startBuddyChat(
  options: {
    variables: BuddyVariables;
    /** The agent's starting language, by name ("Marathi"). */
    languageName: string;
    device: string;
    onTranscript: (line: { who: "buddy" | "child"; text: string }) => void;
    onState: (state: BuddyState) => void;
  },
  sdk: () => Promise<Sdk> = loadSdk,
): Promise<BuddyChat> {
  const { ConversationAgent, BrowserAudioInterface, InteractionType } = await sdk();
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    options.onState("ended");
  };
  const agent = new ConversationAgent({
    apiKey: "",
    baseUrl: "/api/buddy/",
    customHeaders: { "x-kahani-device": options.device },
    config: {
      org_id: "kahani-saathi",
      workspace_id: "kahani-saathi",
      app_id: "buddy",
      user_identifier: options.device,
      user_identifier_type: "custom",
      interaction_type: InteractionType.CALL,
      input_sample_rate: 16000,
      output_sample_rate: 16000,
      agent_variables: { ...options.variables },
      // The app's language names are the SDK's (Hindi, Marathi, Odia…).
      initial_language_name: options.languageName as InteractionConfig["initial_language_name"],
    },
    audioInterface: new BrowserAudioInterface(),
    transcriptCallback: async (msg) => {
      const text = cleanLine(msg.content ?? "");
      if (text) options.onTranscript({ who: msg.role === "user" ? "child" : "buddy", text });
    },
    stateCallback: (state) => {
      if (state === "speaking") options.onState("speaking");
      else if (state === "listening" || state === "connected") options.onState("listening");
      else if (state === "idle" && agent.isConnected() === false && !ended) end();
    },
    endCallback: async () => end(),
  });
  options.onState("connecting");
  try {
    await agent.start();
    if (!(await agent.waitForConnect(15))) throw new BuddyError("failed");
  } catch (error) {
    await agent.stop().catch(() => undefined);
    throw error instanceof BuddyError ? error : new BuddyError(problemOf(error));
  }
  return {
    stop: async () => {
      await agent.stop().catch(() => undefined);
      end();
    },
    mute: () => agent.mute(),
    unmute: () => agent.unmute(),
  };
}
