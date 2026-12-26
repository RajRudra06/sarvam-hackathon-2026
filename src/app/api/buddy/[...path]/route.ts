import { NextResponse } from "next/server";
import { agentConfig, BuddyLimitError, countChat, signedUrl, uncountChat } from "@/lib/assistant/buddy-proxy";
import { clientIp } from "@/lib/api/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEVICE = /^[a-z0-9-]{8,64}$/i;

/**
 * GET /api/buddy/orgs/…/workspaces/…/apps/…/url → { url, reference_id }
 * The Voice Agents SDK's request for a signed WebSocket URL (see src/lib/assistant/buddy-proxy.ts).
 * Header "x-kahani-device": this phone's random id, for the chats-per-day count.
 */
export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  // GET /api/buddy/status → { ready }: whether the agent is set up (counts nothing, costs nothing).
  if (path.length === 1 && path[0] === "status") return NextResponse.json({ ready: agentConfig() !== null }, { headers: { "cache-control": "no-store" } });
  if (path.at(-1) !== "url") return NextResponse.json({ error: "Not found." }, { status: 404 });
  const config = agentConfig();
  if (!config) return NextResponse.json({ error: "The voice buddy isn't set up yet." }, { status: 503 });
  const device = request.headers.get("x-kahani-device") ?? "";
  if (!DEVICE.test(device)) return NextResponse.json({ error: "Missing device id." }, { status: 400 });
  const ip = clientIp(request);

  try {
    countChat(device, ip, config.dailyLimit);
  } catch (error) {
    if (error instanceof BuddyLimitError) {
      return NextResponse.json({ error: error.message, scope: error.scope }, { status: 429, headers: { "x-retry-after": "3600" } });
    }
    throw error;
  }

  try {
    const response = await signedUrl(config);
    const body = (await response.json().catch(() => null)) as { url?: unknown; reference_id?: unknown } | null;
    if (!response.ok || typeof body?.url !== "string" || typeof body.reference_id !== "string") {
      uncountChat(device, ip);
      // Sarvam's own message may name our ids; keep it in the server log, not in the browser.
      console.error(`Voice Agents signed URL failed: ${response.status}`);
      return NextResponse.json({ error: "The buddy couldn't start. Please try again." }, { status: 502 });
    }
    return NextResponse.json({ url: body.url, reference_id: body.reference_id }, { headers: { "cache-control": "no-store" } });
  } catch {
    uncountChat(device, ip);
    return NextResponse.json({ error: "The buddy couldn't start. Please try again." }, { status: 502 });
  }
}
