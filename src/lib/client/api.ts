/**
 * Browser-side calls to the app's own API routes. Kept apart from the components so the scan
 * flow (submit, then poll until Document AI is done) can be unit tested with a fake fetch and clock.
 */
import { splitForVoice } from "@/lib/voice-parts";
import type { PageKit } from "@/lib/pagekit/schema";
import type { PageKitRequest } from "@/lib/pagekit/prompt";
import type { ParsedPage } from "@/lib/sarvam/docai";
import type { RetellingCheck, RetellingEvent } from "@/lib/teachback/check";
import type { TraceEntry } from "@/lib/sarvam/client";

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly trace: TraceEntry[] = []) {
    super(message);
    this.name = "ApiError";
  }
}

interface Deps {
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

const realSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Reads a JSON reply; a non-2xx reply becomes an ApiError carrying the server's own message. */
async function readJson<T>(response: Response): Promise<T & { trace?: TraceEntry[] }> {
  const body = await response.json().catch(() => ({}) as Record<string, unknown>);
  if (!response.ok) {
    const message = typeof body.error === "string" ? body.error : `The request failed (${response.status}).`;
    throw new ApiError(message, response.status, Array.isArray(body.trace) ? body.trace : []);
  }
  return body as T & { trace?: TraceEntry[] };
}

/** Vercel refuses request bodies over 4.5 MB before the app sees them, so check in the browser first. */
export const MAX_UPLOAD_BYTES = 4_000_000;

export type ScanProgress = { stage: "uploading" } | { stage: "reading"; status: string; seconds: number };

/** Sends 1–4 page images to Document AI and waits for the text. */
export async function scanPages(
  pages: { name: string; data: Blob }[],
  language: string,
  options: Deps & { onProgress?: (progress: ScanProgress) => void; pollMs?: number; maxWaitMs?: number } = {},
): Promise<{ pages: ParsedPage[]; trace: TraceEntry[] }> {
  const { fetchImpl = fetch, sleep = realSleep, now = Date.now, onProgress, pollMs = 1500, maxWaitMs = 120_000 } = options;
  const trace: TraceEntry[] = [];
  const total = pages.reduce((sum, p) => sum + p.data.size, 0);
  if (total > MAX_UPLOAD_BYTES) throw new ApiError("Those pages are too big to send together. Try fewer pages, or smaller photos.", 413);

  onProgress?.({ stage: "uploading" });
  const form = new FormData();
  for (const page of pages) form.append("pages", page.data, page.name);
  form.append("language", language);
  const started = await readJson<{ jobId: string }>(await fetchImpl("/api/scan", { method: "POST", body: form }));
  trace.push(...(started.trace ?? []));

  const startedAt = now();
  for (;;) {
    const check = await readJson<{ done: boolean; status: string; pages?: ParsedPage[] }>(
      await fetchImpl(`/api/scan/${encodeURIComponent(started.jobId)}`),
    ).catch((error: unknown) => {
      if (error instanceof ApiError) trace.push(...error.trace);
      throw error;
    });
    trace.push(...(check.trace ?? []));
    if (check.done) return { pages: check.pages ?? [], trace };

    const waited = now() - startedAt;
    if (waited > maxWaitMs) throw new ApiError("Reading the page is taking too long. Please try again.", 504, trace);
    onProgress?.({ stage: "reading", status: check.status, seconds: Math.round(waited / 1000) });
    await sleep(pollMs);
  }
}

/**
 * What the page's picture shows (Token Factory, via /api/picture), sent at the same moment as the scan.
 * Never throws: the picture is a nice-to-have, so any failure is simply no picture.
 */
export async function describePagePicture(pages: { name: string; data: Blob }[], options: Deps = {}): Promise<{ picture: string | null; trace: TraceEntry[] }> {
  const { fetchImpl = fetch } = options;
  const form = new FormData();
  for (const page of pages) form.append("pages", page.data, page.name);
  try {
    const body = await readJson<{ picture?: string | null }>(await fetchImpl("/api/picture", { method: "POST", body: form }));
    const picture = typeof body.picture === "string" && body.picture.trim() ? body.picture.trim() : null;
    return { picture, trace: body.trace ?? [] };
  } catch (error) {
    return { picture: null, trace: error instanceof ApiError ? error.trace : [] };
  }
}

/** Asks Sarvam 105B (via /api/page-kit) for the page kit. */
export async function buildKit(request: PageKitRequest, options: Deps = {}): Promise<{ kit: PageKit; attempts: number; trace: TraceEntry[] }> {
  const { fetchImpl = fetch } = options;
  const response = await fetchImpl("/api/page-kit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
  });
  const body = await readJson<{ kit: PageKit; attempts: number }>(response);
  return { kit: body.kit, attempts: body.attempts, trace: body.trace ?? [] };
}

/**
 * Shrinks a phone photo before upload: longest side at most `maxSide` px, re-encoded as JPEG.
 * A 12 MP photo (~4 MB) becomes ~300 KB, which uploads fast and stays under the 2 MB limit.
 * PDFs and already-small images are sent as they are.
 */
export async function shrinkImage(file: File, maxSide = 1600, quality = 0.85): Promise<Blob> {
  if (file.type === "application/pdf") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 1_500_000) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot resize photos.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not shrink the photo."))), "image/jpeg", quality),
  );
}

/** Audio already fetched this visit, by language and text, so tapping 🔊 again costs nothing. */
const spoken = new Map<string, Promise<{ url: string; trace: TraceEntry[] }>>();

/** One part of a reading and its share of the text (for the read-along highlight). */
export interface SpokenPart {
  url: string;
  chars: number;
}

const spokenAs = new Map<string, Promise<{ parts: SpokenPart[] }>>();

/**
 * Gets a page read in a grown-up's own voice (voice cloning via /api/speak-as): one request per part of
 * at most 1,000 characters, all at once, returned in reading order. A reading is cached per clip, so
 * hearing it again costs nothing.
 */
export function fetchSpeechAs(text: string, language: string, voice: { id: string; clip: Blob }, options: Deps = {}): Promise<{ parts: SpokenPart[]; trace: TraceEntry[] }> {
  const key = `${voice.id}\n${language}\n${text}`;
  const cached = spokenAs.get(key);
  if (cached) return cached.then(({ parts }) => ({ parts, trace: [] }));
  const { fetchImpl = fetch } = options;
  const trace: TraceEntry[] = [];
  const request = (async () => {
    const pieces = splitForVoice(text);
    if (!pieces.length) throw new ApiError("There is nothing to read.", 400);
    const parts = await Promise.all(
      pieces.map(async (piece) => {
        const form = new FormData();
        form.append("clip", voice.clip, "grown-up.wav");
        form.append("text", piece);
        form.append("language", language);
        const body = await readJson<{ audio: string }>(await fetchImpl("/api/speak-as", { method: "POST", body: form })).catch((error: unknown) => {
          if (error instanceof ApiError) trace.push(...error.trace);
          throw error;
        });
        trace.push(...(body.trace ?? []));
        const bytes = Uint8Array.from(atob(body.audio), (c) => c.charCodeAt(0));
        return { url: URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" })), chars: piece.length };
      }),
    );
    return { parts };
  })();
  spokenAs.set(key, request);
  request.catch(() => spokenAs.delete(key)); // a failed reading can be tried again
  return request.then(({ parts }) => ({ parts, trace }));
}

/** Gets the host's voice for one line (Bulbul via /api/speak) as a playable URL. */
export function fetchSpeech(text: string, language: string, options: Deps & { gender?: "female" | "male" } = {}): Promise<{ url: string; trace: TraceEntry[] }> {
  const gender = options.gender ?? "female";
  const key = `${language}\n${gender}\n${text}`;
  const cached = spoken.get(key);
  if (cached) return cached.then(({ url }) => ({ url, trace: [] }));
  const { fetchImpl = fetch } = options;
  const request = (async () => {
    const response = await fetchImpl("/api/speak", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, language, gender }),
    });
    const body = await readJson<{ audio: string }>(response);
    const bytes = Uint8Array.from(atob(body.audio), (c) => c.charCodeAt(0));
    return { url: URL.createObjectURL(new Blob([bytes], { type: "audio/wav" })), trace: body.trace ?? [] };
  })();
  spoken.set(key, request);
  request.catch(() => spoken.delete(key)); // a failed line can be tried again
  return request;
}

const translated = new Map<string, Promise<string>>();

/**
 * The book page, word for word, in the child's language (Mayura / Sarvam Translate). Asked once per
 * page and language; a failed request can be tried again.
 */
export function translatePage(text: string, source: string, target: string, onTrace?: (t: TraceEntry[]) => void, options: Deps = {}): Promise<string> {
  const key = `${source}\n${target}\n${text}`;
  const cached = translated.get(key);
  if (cached) return cached;
  const { fetchImpl = fetch } = options;
  const request = (async () => {
    const response = await fetchImpl("/api/translate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, source, target }),
    });
    const body = await readJson<{ text: string }>(response);
    if (body.trace?.length) onTrace?.(body.trace);
    return body.text;
  })();
  translated.set(key, request);
  request.catch(() => translated.delete(key));
  return request;
}

/** Writes down the child's retelling: each recorded piece goes to Saaras (in parallel), joined in order. */
export async function transcribePieces(pieces: Blob[], language: string, options: Deps = {}): Promise<{ text: string; trace: TraceEntry[] }> {
  const { fetchImpl = fetch } = options;
  const results = await Promise.all(
    pieces.map(async (piece, i) => {
      const form = new FormData();
      form.append("audio", piece, `piece-${i + 1}`);
      form.append("language", language);
      return readJson<{ text: string }>(await fetchImpl("/api/transcribe", { method: "POST", body: form }));
    }),
  );
  return {
    text: results.map((r) => r.text.trim()).filter(Boolean).join(" "),
    trace: results.flatMap((r) => r.trace ?? []),
  };
}

/**
 * Writes down the child's retelling with Dictate: every piece in parallel, joined in recording order.
 * The raw words (for Prism) and the finished text (for the grown-up) stay apart. The story's names go
 * along so Dictate spells them the book's way.
 */
export async function dictatePieces(
  pieces: Blob[],
  language: string,
  names: readonly string[],
  options: Deps = {},
): Promise<{ transcript: string; text: string; trace: TraceEntry[] }> {
  const { fetchImpl = fetch } = options;
  const results = await Promise.all(
    pieces.map(async (piece, i) => {
      const form = new FormData();
      form.append("audio", piece, `piece-${i + 1}`);
      form.append("language", language);
      if (names.length) form.append("names", JSON.stringify(names));
      return readJson<{ transcript: string; text: string }>(await fetchImpl("/api/dictate", { method: "POST", body: form }));
    }),
  );
  const join = (parts: string[]) => parts.map((p) => (p ?? "").trim()).filter(Boolean).join(" ");
  return {
    transcript: join(results.map((r) => r.transcript)),
    text: join(results.map((r) => r.text)),
    trace: results.flatMap((r) => r.trace ?? []),
  };
}

/**
 * The retelling, written down: Dictate first; if Dictate itself fails, Saaras writes the same pieces down
 * so the child's turn never breaks. Running out of credits or being too busy is not retried elsewhere.
 */
export async function writeDownRetelling(
  pieces: Blob[],
  language: string,
  names: readonly string[],
  options: Deps & { onTrace?: (t: TraceEntry[]) => void } = {},
): Promise<{ transcript: string; text: string; trace: TraceEntry[]; by: "Dictate" | "Saaras" }> {
  try {
    return { ...(await dictatePieces(pieces, language, names, options)), by: "Dictate" };
  } catch (err) {
    if (err instanceof ApiError) {
      options.onTrace?.(err.trace);
      if (err.status === 402 || err.status === 429) throw err;
    }
    const saaras = await transcribePieces(pieces, language, options);
    return { transcript: saaras.text, text: saaras.text, trace: saaras.trace, by: "Saaras" };
  }
}

/** Asks Prism which story events the child's retelling covered. */
export async function checkRetellingRemote(
  retelling: string,
  events: RetellingEvent[],
  options: Deps = {},
): Promise<{ check: RetellingCheck; trace: TraceEntry[] }> {
  const { fetchImpl = fetch } = options;
  const response = await fetchImpl("/api/check-retelling", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ retelling, events: events.map(({ id, text, childText }) => ({ id, text, childText })) }),
  });
  const body = await readJson<{ check: RetellingCheck }>(response);
  return { check: body.check, trace: body.trace ?? [] };
}
