/**
 * Minimal Sarvam AI HTTP client shared by every product wrapper.
 *
 * - Reads the key from SARVAM_API_KEY (server side only) and never puts it in errors or traces.
 * - Times out every request, and retries only on errors worth retrying (429, 5xx, timeouts, network).
 * - Records each attempt in an optional trace, kept for a later "How it works" page for judges.
 */

export const SARVAM_BASE_URL = "https://api.sarvam.ai";

export type SarvamProduct =
  | "Document AI"
  | "Sarvam 105B"
  | "Bulbul"
  | "Saaras"
  | "Sarvam Prism"
  | "Mayura"
  | "Dictate"
  | "Token Factory"
  | "Voice cloning";

export interface TraceEntry {
  product: SarvamProduct;
  endpoint: string;
  /** HTTP status, or what went wrong before a response arrived. */
  status: number | "timeout" | "network-error";
  ms: number;
  attempt: number;
}

export class SarvamError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly product: SarvamProduct,
    readonly endpoint: string,
  ) {
    super(message);
    this.name = "SarvamError";
  }
}

export interface SarvamRequestOptions {
  product: SarvamProduct;
  method?: "GET" | "POST";
  json?: unknown;
  form?: FormData;
  headers?: Record<string, string>;
  /** Per-attempt timeout. */
  timeoutMs?: number;
  /** Extra attempts after the first one, for retryable failures only. */
  retries?: number;
  trace?: TraceEntry[];
  /** Injected in tests. */
  fetchImpl?: typeof fetch;
  /** Injected in tests to skip real waiting between retries. */
  sleepImpl?: (ms: number) => Promise<void>;
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

export function getApiKey(): string {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is not set. Add it to .env (see .env.example).");
  return key;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Short, safe summary of an error body for messages and logs. */
function summarise(body: string): string {
  const oneLine = body.replace(/\s+/g, " ").trim();
  return oneLine.length > 300 ? `${oneLine.slice(0, 300)}…` : oneLine;
}

export async function sarvamRequest<T>(endpoint: string, options: SarvamRequestOptions): Promise<T> {
  const {
    product,
    timeoutMs = 30_000,
    retries = 1,
    trace,
    fetchImpl = fetch,
    sleepImpl = defaultSleep,
  } = options;
  const method = options.method ?? (options.json !== undefined || options.form ? "POST" : "GET");
  const key = getApiKey();

  let lastError: SarvamError | undefined;

  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const started = Date.now();

    const headers: Record<string, string> = { "api-subscription-key": key, ...options.headers };
    let body: BodyInit | undefined;
    if (options.json !== undefined) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(options.json);
    } else if (options.form) {
      body = options.form;
    }

    let response: Response | undefined;
    try {
      response = await fetchImpl(`${SARVAM_BASE_URL}${endpoint}`, {
        method,
        headers,
        body,
        signal: controller.signal,
      });
    } catch (error) {
      const timedOut = controller.signal.aborted;
      trace?.push({ product, endpoint, status: timedOut ? "timeout" : "network-error", ms: Date.now() - started, attempt });
      lastError = new SarvamError(
        timedOut
          ? `${product} ${endpoint} timed out after ${timeoutMs} ms`
          : `${product} ${endpoint} could not be reached: ${(error as Error).message}`,
        null,
        product,
        endpoint,
      );
    } finally {
      clearTimeout(timer);
    }

    if (response) {
      const text = await response.text();
      trace?.push({ product, endpoint, status: response.status, ms: Date.now() - started, attempt });

      if (response.ok) {
        if (!text) return {} as T;
        try {
          return JSON.parse(text) as T;
        } catch {
          throw new SarvamError(`${product} ${endpoint} returned a response that is not JSON`, response.status, product, endpoint);
        }
      }

      const hint = response.status === 402 ? " (out of credits; retrying will not help)" : "";
      lastError = new SarvamError(
        `${product} ${endpoint} failed with ${response.status}${hint}: ${summarise(text)}`,
        response.status,
        product,
        endpoint,
      );
      if (!RETRYABLE_STATUS.has(response.status)) throw lastError;
    }

    if (attempt <= retries) await sleepImpl(500 * 2 ** (attempt - 1));
  }

  throw lastError ?? new SarvamError(`${product} ${endpoint} failed`, null, product, endpoint);
}
