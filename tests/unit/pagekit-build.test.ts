import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { buildPageKitMessages } from "@/lib/pagekit/prompt";
import { buildPageKit, validatePageKitRequest } from "@/lib/pagekit/build";

const crowKit = readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8");
const base = { pages: ["A crow was thirsty."], childLanguage: "mr-IN", childAge: 9, bookLanguage: "en-IN" };

describe("page kit prompt", () => {
  it("names the child's language, the book's language and the age, and includes every page in order", () => {
    const [system, user] = buildPageKitMessages({ ...base, pages: ["First page.", "Second page."] });
    expect(system.content).toMatch(/talk to the child in Marathi/);
    expect(system.content).toMatch(/written in English/);
    expect(system.content).toMatch(/aged 9/);
    expect(system.content).toMatch(/ONLY what is on the page/);
    expect(user.content.indexOf("First page.")).toBeLessThan(user.content.indexOf("Second page."));
  });

  it("asks for explanation rather than translation when the book is in the child's language", () => {
    const [system] = buildPageKitMessages({ ...base, bookLanguage: "mr-IN" });
    expect(system.content).toMatch(/already in the child's language/);
  });
});

describe("page kit request checks", () => {
  it.each([
    ["no text", { ...base, pages: ["   "] }, /no page text/],
    ["5 pages", { ...base, pages: ["a", "b", "c", "d", "e"] }, /At most 4/],
    ["too much text", { ...base, pages: ["x".repeat(12_001)] }, /too much text/],
    ["an unsupported child language", { ...base, childLanguage: "fr-FR" }, /child language/],
    ["an unsupported book language", { ...base, bookLanguage: "zz" }, /book language/],
    ["an impossible age", { ...base, childAge: 40 }, /age/],
  ])("refuses %s", (_label, request, message) => {
    expect(() => validatePageKitRequest(request)).toThrow(message);
  });
});

describe("buildPageKit", () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = "k";
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
  });

  it("returns a validated kit from one 105B call with room for reasoning", async () => {
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      expect(JSON.parse(init?.body as string).max_tokens).toBe(6144);
      return new Response(JSON.stringify({ choices: [{ message: { content: crowKit }, finish_reason: "stop" }] }), { status: 200 });
    });
    const { kit, attempts } = await buildPageKit(base, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(attempts).toBe(1);
    expect(kit.host).toBe("Crow");
    expect(kit.events).toHaveLength(4);
  });

  it("does not call Sarvam for an invalid request", async () => {
    const fetchImpl = vi.fn();
    await expect(buildPageKit({ ...base, pages: [] }, { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
