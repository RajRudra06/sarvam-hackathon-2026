import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buddyVariables, MAX_SHELF_CHARS, shelfSummary } from "@/lib/assistant/buddy-variables";
import { agentConfig, countChat, indianDay, resetBuddyCounts, BuddyLimitError, CHATS_PER_DEVICE, CHATS_PER_NETWORK } from "@/lib/assistant/buddy-proxy";
import type { ShelfEntry } from "@/lib/client/shelf";
import type { PageKit } from "@/lib/pagekit/schema";

const kit: PageKit = JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8"));
const ASHA = { id: "asha", name: "Asha", avatar: "🦊", language: "mr-IN", age: 8 };
const entry = (id: string, createdAt: number, extra: Partial<ShelfEntry> = {}): ShelfEntry => ({ id, profileId: "asha", createdAt, language: "hi-IN", bookLanguage: "en-IN", pages: ["p"], kit, ...extra });

describe("what the buddy knows at the start of a chat", () => {
  it("names the child, their age, home language and animal, and what they picked to start with", () => {
    const vars = buddyVariables(ASHA, [entry("a", 1)], [], "quiz");
    expect(vars).toMatchObject({ child_name: "Asha", child_age: "8", home_language: "Marathi", buddy: "fox", start_with: "quiz" });
  });

  it("gives each story its events, new words, quiz answers and the telling to read aloud", () => {
    const text = shelfSummary([entry("a", 1, { taught: { told: 2, total: 4 } })]);
    expect(text).toContain(`STORY 1: "${kit.title}"`);
    expect(text).toContain(kit.events[0].childText);
    expect(text).toContain(`${kit.hardWords[0].word} = ${kit.hardWords[0].meaning}`);
    expect(text).toContain(`(answer: ${kit.quiz[0].options[kit.quiz[0].answer]})`);
    expect(text).toContain("taught back 2 of 4 parts");
    expect(text).toContain(kit.explanation.slice(0, 40));
  });

  it("puts the newest story first, names its book and page, and stays short however big the shelf", () => {
    const shelf = Array.from({ length: 20 }, (_, i) => entry(`e${i}`, i, { bookId: "b1", pageNumber: i + 1 }));
    const text = shelfSummary(shelf, [{ id: "b1", profileId: "asha", title: "Panchatantra", createdAt: 0 }]);
    expect(text.length).toBeLessThanOrEqual(MAX_SHELF_CHARS);
    expect(text.startsWith(`STORY 1: "${kit.title}" (from the book "Panchatantra", page 20)`)).toBe(true);
  });

  it("only uses this child's stories", () => {
    const vars = buddyVariables(ASHA, [entry("mine", 1), entry("theirs", 2, { profileId: "ravi" })], []);
    expect(vars.shelf.match(/STORY \d/g)).toHaveLength(1);
  });

  it("says so when the shelf is empty", () => {
    expect(shelfSummary([])).toMatch(/shelf is empty/);
  });
});

describe("the buddy's daily limits", () => {
  beforeEach(() => resetBuddyCounts());

  it(`allows ${CHATS_PER_DEVICE} chats a day per device, then refuses until the next Indian day`, () => {
    const now = Date.UTC(2026, 11, 27, 10);
    for (let i = 0; i < CHATS_PER_DEVICE; i++) countChat("device-aaaa", "1.1.1.1", 100, now);
    expect(() => countChat("device-aaaa", "1.1.1.1", 100, now)).toThrow(BuddyLimitError);
    // Another phone on the same network still can.
    expect(() => countChat("device-bbbb", "1.1.1.1", 100, now)).not.toThrow();
    // Midnight in India is 18:30 UTC.
    expect(() => countChat("device-aaaa", "1.1.1.1", 100, Date.UTC(2026, 11, 27, 18, 31))).not.toThrow();
  });

  it(`allows ${CHATS_PER_NETWORK} a day per network, and a daily total for everyone`, () => {
    for (let i = 0; i < CHATS_PER_NETWORK; i++) countChat(`device-${1000 + i}`, "2.2.2.2", 100);
    expect(() => countChat("device-new1", "2.2.2.2", 100)).toThrow(/all the chats for today/);
    for (let i = 0; i < 3; i++) countChat(`device-${2000 + i}`, `3.3.3.${i}`, 3 + CHATS_PER_NETWORK);
    expect(() => countChat("device-new2", "4.4.4.4", 3 + CHATS_PER_NETWORK)).toThrow(/talked a lot today/);
  });

  it("knows the Indian day", () => {
    expect(indianDay(Date.UTC(2026, 11, 26, 18, 29))).toBe("2026-12-26");
    expect(indianDay(Date.UTC(2026, 11, 26, 18, 30))).toBe("2026-12-27");
  });
});

describe("agentConfig", () => {
  it("is null until the agent's three ids and a key are set", () => {
    expect(agentConfig({ SARVAM_API_KEY: "k" })).toBeNull();
    expect(agentConfig({ SARVAM_API_KEY: "k", SARVAM_AGENT_ORG_ID: "o", SARVAM_AGENT_WORKSPACE_ID: "w", SARVAM_AGENT_APP_ID: "a" })).toMatchObject({ apiKey: "k", dailyLimit: 40 });
  });
  it("prefers a Voice Agents key, and reads the daily limit and version", () => {
    const config = agentConfig({ SARVAM_API_KEY: "k", SARVAM_AGENT_API_KEY: "va", SARVAM_AGENT_ORG_ID: "o", SARVAM_AGENT_WORKSPACE_ID: "w", SARVAM_AGENT_APP_ID: "a", BUDDY_DAILY_LIMIT: "12", SARVAM_AGENT_VERSION: "3" });
    expect(config).toMatchObject({ apiKey: "va", dailyLimit: 12, version: "3" });
  });
});

const ENV = { SARVAM_API_KEY: "test-key", SARVAM_AGENT_ORG_ID: "org-real", SARVAM_AGENT_WORKSPACE_ID: "ws-real", SARVAM_AGENT_APP_ID: "app-real" };
const { GET } = await import("@/app/api/buddy/[...path]/route");
const call = (path: string[], device = "device-1234", ip = "9.9.9.9") =>
  GET(new Request(`http://localhost/api/buddy/${path.join("/")}?interaction_type=call`, { headers: { "x-kahani-device": device, "x-forwarded-for": ip } }), { params: Promise.resolve({ path }) });
const URL_PATH = ["orgs", "x", "workspaces", "x", "apps", "x", "url"];

describe("GET /api/buddy/…/url", () => {
  const saved = { ...process.env };
  let fetchSpy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    resetBuddyCounts();
    Object.assign(process.env, ENV);
    fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(JSON.stringify({ url: "wss://example/socket?sig=1", reference_id: "ref-1" }), { status: 200 }));
  });
  afterEach(() => {
    fetchSpy.mockRestore();
    for (const key of Object.keys(ENV)) delete process.env[key];
    Object.assign(process.env, saved);
  });

  it("asks Sarvam for this agent's signed URL with the key added, whatever ids the browser sent", async () => {
    const response = await call(URL_PATH);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: "wss://example/socket?sig=1", reference_id: "ref-1" });
    const [url, init] = fetchSpy.mock.calls[0] as [URL, RequestInit];
    expect(String(url)).toBe("https://apps.sarvam.ai/api/app-runtime/orgs/org-real/workspaces/ws-real/apps/app-real/url?interaction_type=call");
    expect((init.headers as Record<string, string>)["X-API-Key"]).toBe("test-key");
  });

  it("answers whether the buddy is set up, for free", async () => {
    expect(await (await call(["status"])).json()).toEqual({ ready: true });
    delete process.env.SARVAM_AGENT_ORG_ID;
    expect(await (await call(["status"])).json()).toEqual({ ready: false });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("says the buddy isn't set up when the agent's ids are missing", async () => {
    delete process.env.SARVAM_AGENT_APP_ID;
    const response = await call(URL_PATH);
    expect(response.status).toBe(503);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("only answers the signed-URL path, and needs a device id", async () => {
    expect((await call(["orgs", "x", "secrets"])).status).toBe(404);
    expect((await call(URL_PATH, "")).status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it(`refuses the ${CHATS_PER_DEVICE + 1}th chat of the day on one phone with 429, before calling Sarvam`, async () => {
    for (let i = 0; i < CHATS_PER_DEVICE; i++) expect((await call(URL_PATH)).status).toBe(200);
    const refused = await call(URL_PATH);
    expect(refused.status).toBe(429);
    expect(refused.headers.get("x-retry-after")).toBe("3600");
    expect(fetchSpy).toHaveBeenCalledTimes(CHATS_PER_DEVICE);
  });

  it("doesn't count a chat that couldn't start, and never passes Sarvam's error text on", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchSpy.mockImplementation(async () => new Response("app app-real not found in org org-real", { status: 404 }));
    for (let i = 0; i < CHATS_PER_DEVICE + 2; i++) {
      const response = await call(URL_PATH);
      expect(response.status).toBe(502);
      expect(JSON.stringify(await response.json())).not.toMatch(/org-real|app-real/);
    }
    expect(quiet).toHaveBeenCalledWith("Voice Agents signed URL failed: 404");
    quiet.mockRestore();
  });
});
