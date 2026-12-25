/**
 * Splits the hero's telling into sentences and works out which one is being read, from how far the
 * audio has played. Bulbul gives no word timings, so the position is estimated by character count.
 */
export function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?।॥]+[.!?।॥]*["'”’)]*\s*/g) ?? [];
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** Index of the sentence being read at `progress` (0–1), or -1 before it starts. */
export function sentenceAt(sentences: string[], progress: number): number {
  if (progress <= 0 || sentences.length === 0) return -1;
  const total = sentences.reduce((n, s) => n + s.length, 0);
  let seen = 0;
  for (let i = 0; i < sentences.length; i++) {
    seen += sentences[i].length;
    if (progress * total <= seen) return i;
  }
  return sentences.length - 1;
}
