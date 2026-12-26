/**
 * For each story event, the sentence in the book it comes from, found in code by shared words. This is
 * what "word for word" and "repeat after me" show on the event cards ("In the book: …").
 *
 * Why code and not 105B: asked to quote the page, 105B copied the page's sentences into its own event
 * summaries too ("One by one, he picked them up…", which never says what "them" is), and the retelling
 * check depends on those summaries. Matching here is free and can't invent a line.
 */
import type { StoryEvent } from "@/lib/pagekit/schema";
import { splitSentences } from "./sentences";

const STOP = new Set("a an the and or but so of to in on at for with by from up down into out over he she it they them his her its their was were is are be been had has have did do does not no very there this that then than one all some just".split(" "));

/** A rough English stem, so "looked" meets "looking" and "pebble" meets "pebbles". Other scripts pass through. */
const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, (end) => (w.length - end.length >= 3 ? "" : end));

const contentWords = (text: string) =>
  text.toLowerCase().normalize("NFC").split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 2 && !STOP.has(w)).map(stem);

/** Share of the event's content words found in the sentence (0–1). */
export function overlap(event: string, sentence: string): number {
  const want = [...new Set(contentWords(event))];
  if (want.length === 0) return 0;
  const have = new Set(contentWords(sentence));
  return want.filter((w) => have.has(w)).length / want.length;
}

/**
 * The book sentence each event comes from, by event id. Compares both the English summary and the
 * child-language line, so it works for an English book and for a book already in the child's language.
 * Events with no sentence clearly theirs (less than 40% of their words) get none.
 */
export function bookLines(events: StoryEvent[], pages: string[]): Record<string, string> {
  // Lines under four words are titles and headings, not sentences an event comes from.
  const sentences = pages.flatMap((p) => p.split(/\n+/).flatMap((para) => splitSentences(para))).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 4);
  const out: Record<string, string> = {};
  for (const e of events) {
    let best = { score: 0, sentence: "" };
    for (const s of sentences) {
      const score = Math.max(overlap(e.text, s), overlap(e.childText, s));
      if (score > best.score) best = { score, sentence: s };
    }
    if (best.score >= 0.4) out[e.id] = best.sentence;
  }
  return out;
}
