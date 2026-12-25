import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { chatJson, extractJson, CHAT_MODEL } from "@/lib/sarvam/chat";

const Answer = z.object({ answer: z.number().int().min(0).max(10) });
const reply = (content: string, finish = "stop") =>
  new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: finish }] }), { status: 200 });

describe("extractJson", () => {
  it.each([
    ['{"answer": 3}', { answer: 3 }],
    ['```json\n{"answer": 3}\n```', { answer: 3 }],
    ['Sure! Here it is:\n{"answer": 3}\nHope this helps.', { answer: 3 }],
    ['<think>let me think {not json}</think>{"answer": 3}', { answer: 3 }],
  ])("finds the JSON in %j", (content, expected) => {
    expect(extractJson(content)).toEqual(expected);
  });

  it("explains when there is no JSON at all", () => {
    expect(() => extractJson("I cannot help with that.")).toThrow(/no JSON object/);
  });
});

describe("chatJson", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = "k";
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
  });

  it("asks sarvam-105b with enough max_tokens and returns validated data", async () => {
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(init?.body as string);
      expect(body.model).toBe(CHAT_MODEL);
      expect(body.max_tokens).toBeGreaterThanOrEqual(4096);
      return reply('{"answer": 7}');
    });
    const result = await chatJson([{ role: "user", content: "q" }], Answer, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(result).toEqual({ data: { answer: 7 }, attempts: 1, retryReasons: [] });
  });

  it("retries with more room when the reply was cut off", async () => {
    const tokensAsked: number[] = [];
    const replies = [reply('{"answ', "length"), reply('{"answer": 2}')];
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      tokensAsked.push(JSON.parse(init?.body as string).max_tokens);
      return replies.shift()!;
    });
    const result = await chatJson([{ role: "user", content: "q" }], Answer, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(result.attempts).toBe(2);
    expect(tokensAsked).toEqual([4096, 8192]);
    expect(result.retryReasons).toEqual([expect.stringMatching(/cut off at 4096 tokens/)]);
  });

  it("retries with the exact problems when the JSON fails validation", async () => {
    let secondPrompt = "";
    const replies = [reply('{"answer": 99}'), reply('{"answer": 9}')];
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const messages = JSON.parse(init?.body as string).messages as { content: string }[];
      secondPrompt = messages[messages.length - 1].content;
      return replies.shift()!;
    });
    const result = await chatJson([{ role: "user", content: "q" }], Answer, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(result.data).toEqual({ answer: 9 });
    expect(result.attempts).toBe(2);
    expect(result.retryReasons).toEqual([expect.stringMatching(/did not match the required format/)]);
    expect(secondPrompt).toMatch(/answer/);
    expect(secondPrompt).toMatch(/corrected JSON/);
  });

  it("gives up after two bad replies with a clear error", async () => {
    const fetchImpl = vi.fn(async () => reply("no json here"));
    await expect(chatJson([{ role: "user", content: "q" }], Answer, { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow(
      /did not return usable JSON after 2 attempts/,
    );
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
