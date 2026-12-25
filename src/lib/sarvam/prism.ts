/**
 * Sarvam Prism (POST /v2/systemone): answers typed questions about one input with a probability for
 * every option. It writes no text, so there is nothing to parse. Prism refuses `max_tokens`,
 * `temperature` and `stream` (422), so none are sent.
 */
import { sarvamRequest, type SarvamRequestOptions, type TraceEntry } from "./client";

export const PRISM_MODEL = "sarvam-prism";

export type PrismQuestion =
  | { type: "noul"; instructions?: unknown; criteria?: { true?: string; false?: string } }
  | { type: "choice"; instructions?: unknown; criteria: Record<string, string | null> }
  | { type: "score"; instructions?: unknown; criteria: string[] };

export type PrismAnswer =
  | { type: "noul"; noul: number }
  | { type: "choice"; choice: string; confidence: number; probabilities: Record<string, number> }
  | { type: "score"; score: number };

interface PrismResponse {
  answers?: Record<string, PrismAnswer>;
}

/** Asks every question about `state` in one call; returns the answers keyed by question id. */
export async function decide(
  state: unknown,
  questions: Record<string, PrismQuestion>,
  options: Pick<SarvamRequestOptions, "fetchImpl" | "sleepImpl"> & { trace?: TraceEntry[] } = {},
): Promise<Record<string, PrismAnswer>> {
  const response = await sarvamRequest<PrismResponse>("/v2/systemone", {
    product: "Sarvam Prism",
    json: { model: PRISM_MODEL, state, questions },
    timeoutMs: 20_000,
    retries: 1,
    ...options,
  });
  const answers = response.answers ?? {};
  const missing = Object.keys(questions).filter((id) => !answers[id]);
  if (missing.length) throw new Error(`Prism gave no answer for ${missing.join(", ")}.`);
  return answers;
}

/** The yes-probability of a yes/no answer. */
export function yes(answer: PrismAnswer): number {
  if (answer.type !== "noul" || typeof answer.noul !== "number") throw new Error("Expected a yes/no answer from Prism.");
  return answer.noul;
}
