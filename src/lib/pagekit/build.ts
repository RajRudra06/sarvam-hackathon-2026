import { chatJson } from "@/lib/sarvam/chat";
import type { SarvamRequestOptions, TraceEntry } from "@/lib/sarvam/client";
import { BOOK_LANGUAGE_CODES, SPOKEN_LANGUAGE_CODES } from "@/lib/languages";
import type { PageKit } from "./schema";
import { inChildLanguage, pageKitSchemaFor } from "./language-check";
import { buildPageKitMessages, type PageKitRequest } from "./prompt";
import { arrangeQuiz, crowSticker, keepCardLines, lockedHost, pictureQuestions, realEmoji, repairPageKit } from "./repair";

export const MAX_PAGES = 4;
export const MAX_TOTAL_CHARACTERS = 12_000;
/** A picture description is a few sentences (see src/lib/sarvam/vision.ts); the grown-up may edit it. */
export const MAX_PICTURE_CHARACTERS = 800;

export class PageKitRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PageKitRequestError";
  }
}

/** Checks a request before any credits are spent. */
export function validatePageKitRequest(request: PageKitRequest): void {
  const pages = request.pages.map((p) => p.trim()).filter(Boolean);
  if (pages.length === 0) throw new PageKitRequestError("There is no page text to work with.");
  if (pages.length > MAX_PAGES) throw new PageKitRequestError(`At most ${MAX_PAGES} pages at a time.`);
  const total = pages.reduce((sum, p) => sum + p.length, 0);
  if (total > MAX_TOTAL_CHARACTERS) throw new PageKitRequestError("That is too much text for one session. Try fewer pages.");
  if ((request.picture?.length ?? 0) > MAX_PICTURE_CHARACTERS) throw new PageKitRequestError("The picture description is too long.");
  if (!SPOKEN_LANGUAGE_CODES.has(request.childLanguage)) throw new PageKitRequestError(`Unsupported child language: ${request.childLanguage}`);
  if (!BOOK_LANGUAGE_CODES.has(request.bookLanguage)) throw new PageKitRequestError(`Unsupported book language: ${request.bookLanguage}`);
  if (!Number.isInteger(request.childAge) || request.childAge < 4 || request.childAge > 16) {
    throw new PageKitRequestError("Child's age should be between 4 and 16.");
  }
}

/**
 * One Sarvam 105B call (two at most) that turns page text into a validated page kit.
 * Reasoning is off: measured on the crow page, the kit came back in 2.6 s instead of 16.7 s with
 * equally good child-facing text; the structural slips it makes are fixed in code (repair.ts).
 */
export async function buildPageKit(
  request: PageKitRequest,
  options: Pick<SarvamRequestOptions, "fetchImpl" | "sleepImpl"> & { trace?: TraceEntry[] } = {},
): Promise<{ kit: PageKit; attempts: number; retryReasons: string[] }> {
  validatePageKitRequest(request);
  const picture = request.picture?.trim() || undefined;
  request = { ...request, picture };
  const { data, attempts, retryReasons } = await chatJson(buildPageKitMessages(request), pageKitSchemaFor(request.childLanguage), {
    maxTokens: 8192,
    timeoutMs: 120_000,
    reasoningEffort: "none",
    repair: repairPageKit,
    ...options,
  });
  const kit = realEmoji(keepCardLines(pictureQuestions(data, picture), (t) => inChildLanguage(t, request.childLanguage)));
  return { kit: lockedHost(crowSticker(arrangeQuiz(kit), request.pages), request.book?.hero), attempts, retryReasons };
}
