/**
 * Mayura / Sarvam Translate: the book page, word for word, in the child's language.
 *
 * Which model (checked live on 25 Dec with the crow page):
 * - Normally sarvam-translate:v1, sent the whole page at once so names and genders stay the same from
 *   paragraph to paragraph, and it keeps the paragraphs. (It does make the crow a "she" in Marathi.)
 * - mayura:v1 got the animal wrong: "The crow drank the cool water" came back as a pigeon (कबुतरा), on
 *   every try, alone or in the whole page, and it flattens paragraphs. Its "modern-colloquial" mode
 *   leaves English words in, and Hindi → Tamil it added "lonely" in both modes.
 * - So Mayura is used only when the book's script is unknown ("indic"): it alone accepts source "auto".
 */
import { sarvamRequest, type SarvamRequestOptions, type TraceEntry } from "./client";

export const MAYURA = "mayura:v1";
export const SARVAM_TRANSLATE = "sarvam-translate:v1";
/** Per-request input caps from the docs (Mayura 1,000, Sarvam-Translate 2,000), with a margin. */
export const CHUNK_LIMIT = { [MAYURA]: 900, [SARVAM_TRANSLATE]: 1800 } as const;
/** The most one request to our route may translate (four book pages). */
export const MAX_TRANSLATE_CHARACTERS = 8000;

export type TranslateModel = typeof MAYURA | typeof SARVAM_TRANSLATE;

/** Picks the model and the source code to send for a book in `source` going to `target`. */
export function translateModel(source: string, _target: string): { model: TranslateModel; source: string } {
  if (source === "indic" || source === "auto") return { model: MAYURA, source: "auto" };
  return { model: SARVAM_TRANSLATE, source };
}

/** Packs whole paragraphs, joined by blank lines, into pieces of at most `max` characters. */
export function packParagraphs(text: string, max: number): string[] {
  const pieces: string[] = [];
  let current = "";
  for (const paragraph of text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)) {
    for (const part of paragraph.length <= max ? [paragraph] : chunkText(paragraph, max)) {
      if (current && current.length + 2 + part.length <= max) current += "\n\n" + part;
      else {
        if (current) pieces.push(current);
        current = part;
      }
    }
  }
  if (current) pieces.push(current);
  return pieces;
}

/**
 * Splits text into pieces of at most `max` characters, breaking between paragraphs, then sentences,
 * then words, so no sentence is cut in half unless it alone is longer than `max`.
 */
export function chunkText(text: string, max: number): string[] {
  const chunks: string[] = [];
  let current = "";
  const push = (piece: string, joiner: string) => {
    if (!current) current = piece;
    else if (current.length + joiner.length + piece.length <= max) current += joiner + piece;
    else {
      chunks.push(current);
      current = piece;
    }
  };
  for (const paragraph of text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)) {
    if (current) {
      chunks.push(current);
      current = "";
    }
    const sentences = paragraph.match(/[^.!?।॥\n]+[.!?।॥]*["'”’)]*\s*|\n/g) ?? [paragraph];
    for (const raw of sentences) {
      const sentence = raw.trim();
      if (!sentence) continue;
      if (sentence.length <= max) {
        push(sentence, " ");
        continue;
      }
      for (const word of sentence.split(/\s+/)) {
        for (let i = 0; i < word.length; i += max) push(word.slice(i, i + max), " ");
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

interface TranslateResponse {
  translated_text?: string;
}

/**
 * Translates a page, keeping its paragraphs. Sarvam-Translate gets whole paragraphs packed up to its
 * limit (a book page is usually one request); Mayura gets one paragraph at a time, since it joins
 * paragraphs into one. Pieces go out in parallel and come back in order. Returns the text unchanged
 * when the book is already in the child's language.
 */
export async function translate(
  text: string,
  source: string,
  target: string,
  options: Pick<SarvamRequestOptions, "fetchImpl" | "sleepImpl"> & { trace?: TraceEntry[] } = {},
): Promise<string> {
  const clean = text.trim();
  if (!clean) throw new Error("Nothing to translate.");
  if (source === target) return clean;
  const { model, source: from } = translateModel(source, target);
  const groups =
    model === SARVAM_TRANSLATE
      ? [packParagraphs(clean, CHUNK_LIMIT[model])]
      : clean.split(/\n\s*\n/).map((p) => chunkText(p.trim(), CHUNK_LIMIT[model])).filter((g) => g.length > 0);
  const translated = await Promise.all(
    groups.map(async (pieces) => {
      const out = await Promise.all(
        pieces.map(async (input) => {
          const response = await sarvamRequest<TranslateResponse>("/translate", {
            product: "Mayura",
            json: {
              input,
              source_language_code: from,
              target_language_code: target,
              model,
              ...(model === MAYURA ? { mode: "formal", numerals_format: "native" } : {}),
            },
            timeoutMs: 30_000,
            retries: 1,
            ...options,
          });
          const result = response.translated_text?.trim();
          if (!result) throw new Error("Translation came back empty.");
          return result;
        }),
      );
      return out.join(model === SARVAM_TRANSLATE ? "\n\n" : " ");
    }),
  );
  return translated.join("\n\n");
}
