/**
 * Sarvam 105B chat, with a helper that gets validated JSON back.
 *
 * 105B reasons before it answers, and the reasoning counts against max_tokens, so JSON answers can be
 * cut off. chatJson() gives it room, finds the JSON in the reply, validates it, and retries once:
 * with more room if the reply was cut off, or with the exact problems if it didn't validate.
 */
import type { z } from "zod";
import { sarvamRequest, SarvamError, type SarvamRequestOptions, type TraceEntry } from "./client";

export const CHAT_MODEL = "sarvam-105b";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatResponse {
  choices?: { message?: { content?: string | null }; finish_reason?: string }[];
  usage?: { completion_tokens?: number; completion_tokens_details?: { reasoning_tokens?: number } };
}

type CallOptions = Pick<SarvamRequestOptions, "fetchImpl" | "sleepImpl"> & {
  trace?: TraceEntry[];
  maxTokens?: number;
  timeoutMs?: number;
  temperature?: number;
  /** 105B reasons at "low" by default. "none" turns it off (verified: JSON null and "minimal" are treated as the default). */
  reasoningEffort?: "none" | "low" | "medium" | "high";
};

export async function chatCompletion(messages: ChatMessage[], options: CallOptions = {}) {
  const { maxTokens = 4096, timeoutMs = 90_000, temperature, reasoningEffort, ...rest } = options;
  const response = await sarvamRequest<ChatResponse>("/v2/chat/completions", {
    product: "Sarvam 105B",
    json: {
      model: CHAT_MODEL,
      messages,
      max_tokens: maxTokens,
      ...(temperature !== undefined ? { temperature } : {}),
      ...(reasoningEffort !== undefined ? { reasoning_effort: reasoningEffort } : {}),
    },
    timeoutMs,
    retries: 1,
    ...rest,
  });
  const choice = response.choices?.[0];
  return {
    content: choice?.message?.content ?? "",
    finishReason: choice?.finish_reason ?? "unknown",
    reasoningTokens: response.usage?.completion_tokens_details?.reasoning_tokens,
  };
}

export class JsonReplyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JsonReplyError";
  }
}

/** Finds the JSON object in a model reply: strips thinking tags, code fences and surrounding prose. */
export function extractJson(content: string): unknown {
  const cleaned = content
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/```(?:json)?/gi, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) throw new JsonReplyError("The reply had no JSON object in it.");
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch (error) {
    throw new JsonReplyError(`The reply's JSON did not parse: ${(error as Error).message}`);
  }
}

function describeIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 8)
    .map((issue) => `- ${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("\n");
}

/**
 * Ask 105B for JSON matching `schema`. At most two attempts:
 * cut off → retry with 8192 tokens; bad JSON or failed validation → retry with the problems listed.
 * `repair`, if given, fixes the parsed JSON in code before it is validated.
 */
export async function chatJson<T>(
  messages: ChatMessage[],
  schema: z.ZodType<T>,
  options: CallOptions & { repair?: (raw: unknown) => unknown } = {},
): Promise<{ data: T; attempts: number; retryReasons: string[] }> {
  const { repair, ...callOptions } = options;
  let conversation = [...messages];
  let maxTokens = callOptions.maxTokens ?? 4096;
  let lastProblem = "";
  const retryReasons: string[] = [];

  for (let attempt = 1; attempt <= 2; attempt++) {
    if (attempt > 1) retryReasons.push(lastProblem);
    const reply = await chatCompletion(conversation, { ...callOptions, maxTokens });

    if (reply.finishReason === "length") {
      lastProblem = `the reply was cut off at ${maxTokens} tokens (${reply.reasoningTokens ?? "?"} spent reasoning)`;
      maxTokens = Math.max(maxTokens * 2, 8192);
      continue;
    }

    let parsed: unknown;
    try {
      parsed = extractJson(reply.content);
      if (repair) parsed = repair(parsed);
    } catch (error) {
      lastProblem = (error as Error).message;
      conversation = [
        ...messages,
        { role: "assistant", content: reply.content.slice(0, 4000) },
        { role: "user", content: `${lastProblem} Reply again with only the JSON object, nothing else.` },
      ];
      continue;
    }

    const result = schema.safeParse(parsed);
    if (result.success) return { data: result.data, attempts: attempt, retryReasons };

    lastProblem = `the JSON did not match the required format:\n${describeIssues(result.error)}`;
    conversation = [
      ...messages,
      { role: "assistant", content: JSON.stringify(parsed).slice(0, 6000) },
      { role: "user", content: `Your JSON has these problems:\n${describeIssues(result.error)}\nReply with only the corrected JSON object.` },
    ];
  }

  throw new SarvamError(`Sarvam 105B did not return usable JSON after 2 attempts (${lastProblem})`, null, "Sarvam 105B", "/v2/chat/completions");
}
