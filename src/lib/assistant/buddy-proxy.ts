/**
 * The server half of the voice buddy (Sarvam Voice Agents).
 *
 * The browser SDK opens a chat in two steps: it asks `{baseUrl}orgs/…/workspaces/…/apps/…/url` for a
 * single-use signed WebSocket URL, then talks to Sarvam over that socket directly. Only the first step
 * comes here. This route:
 * - adds the API key, which never reaches the browser;
 * - uses the agent's real ids from the server's environment, whatever ids the browser sent, so the key
 *   can only ever open this one agent;
 * - counts chats: at most 5 a day per device, 15 per network and BUDDY_DAILY_LIMIT (default 40) per server
 *   instance, so a public link can't run up the bill. The 3-minute length is set on the agent itself
 *   ("Max call length"), so Sarvam ends a chat even if a browser never does.
 * The counts live in memory, like src/lib/api/rate-limit.ts: they stop a runaway tab or a curious visitor,
 * not a determined attacker.
 */
export const RUNTIME_URL = "https://apps.sarvam.ai/api/app-runtime/";
export const CHATS_PER_DEVICE = 5;
export const CHATS_PER_NETWORK = 15;
export const DEFAULT_DAILY_LIMIT = 40;

export interface AgentConfig {
  orgId: string;
  workspaceId: string;
  appId: string;
  apiKey: string;
  version?: string;
  dailyLimit: number;
}

/** The agent's settings from the environment, or null until a grown-up has set the buddy up. */
export function agentConfig(env: Record<string, string | undefined> = process.env): AgentConfig | null {
  const orgId = env.SARVAM_AGENT_ORG_ID?.trim();
  const workspaceId = env.SARVAM_AGENT_WORKSPACE_ID?.trim();
  const appId = env.SARVAM_AGENT_APP_ID?.trim();
  // Voice Agents may have its own key (Settings → API Key in its dashboard); otherwise the main one.
  const apiKey = (env.SARVAM_AGENT_API_KEY || env.SARVAM_API_KEY)?.trim();
  if (!orgId || !workspaceId || !appId || !apiKey) return null;
  const limit = Number(env.BUDDY_DAILY_LIMIT);
  return { orgId, workspaceId, appId, apiKey, version: env.SARVAM_AGENT_VERSION?.trim() || undefined, dailyLimit: Number.isInteger(limit) && limit >= 0 ? limit : DEFAULT_DAILY_LIMIT };
}

export class BuddyLimitError extends Error {
  constructor(readonly scope: "device" | "network" | "everyone") {
    super(scope === "everyone" ? "The buddy has talked a lot today. Please come back tomorrow!" : "That's all the chats for today. Come back tomorrow!");
    this.name = "BuddyLimitError";
  }
}

const counts = new Map<string, number>();

/** The day in India, so the count resets at midnight IST. */
export function indianDay(now = Date.now()): string {
  return new Date(now + 5.5 * 3600_000).toISOString().slice(0, 10);
}

/** Counts one chat; throws BuddyLimitError (and counts nothing) once any limit is reached. */
export function countChat(device: string, ip: string, dailyLimit: number, now = Date.now()): void {
  const day = indianDay(now);
  for (const key of counts.keys()) if (!key.startsWith(day)) counts.delete(key);
  const keys = { device: `${day}|d|${device}`, network: `${day}|n|${ip}`, everyone: `${day}|all` };
  if ((counts.get(keys.device) ?? 0) >= CHATS_PER_DEVICE) throw new BuddyLimitError("device");
  if ((counts.get(keys.network) ?? 0) >= CHATS_PER_NETWORK) throw new BuddyLimitError("network");
  if ((counts.get(keys.everyone) ?? 0) >= dailyLimit) throw new BuddyLimitError("everyone");
  for (const key of Object.values(keys)) counts.set(key, (counts.get(key) ?? 0) + 1);
}

/** Takes a chat back (the signed URL could not be fetched, so no chat happened). */
export function uncountChat(device: string, ip: string, now = Date.now()): void {
  const day = indianDay(now);
  for (const key of [`${day}|d|${device}`, `${day}|n|${ip}`, `${day}|all`]) {
    const n = counts.get(key) ?? 0;
    if (n > 0) counts.set(key, n - 1);
  }
}

export function resetBuddyCounts(): void {
  counts.clear();
}

/** Asks Sarvam for a signed WebSocket URL for this agent: { url, reference_id }. */
export async function signedUrl(config: AgentConfig, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const url = new URL(`orgs/${encodeURIComponent(config.orgId)}/workspaces/${encodeURIComponent(config.workspaceId)}/apps/${encodeURIComponent(config.appId)}/url`, RUNTIME_URL);
  url.searchParams.set("interaction_type", "call");
  if (config.version) url.searchParams.set("version", config.version);
  return fetchImpl(url, { headers: { "X-API-Key": config.apiKey }, signal: AbortSignal.timeout(15_000) });
}
