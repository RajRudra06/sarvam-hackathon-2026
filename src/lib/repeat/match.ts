/**
 * "Repeat after me": how close the child's spoken sentence is to the book's sentence.
 *
 * Score = the longest run of the book's words the child said in the same order (longest common
 * subsequence), over the number of words in the book's sentence. Punctuation, case and line breaks
 * don't count. Saaras writes numbers and some words its own way, so the bands are generous; the app
 * never marks a sentence wrong, it only says "Perfect!" or "Almost! Once more?".
 */
const words = (text: string) => text.toLowerCase().normalize("NFC").split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

export function sayMatch(target: string, heard: string): number {
  const t = words(target);
  const h = words(heard);
  if (t.length === 0) return 0;
  let prev = new Array(h.length + 1).fill(0);
  for (const w of t) {
    const row = new Array(h.length + 1).fill(0);
    for (let j = 1; j <= h.length; j++) row[j] = w === h[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], row[j - 1]);
    prev = row;
  }
  return prev[h.length] / t.length;
}

export type SayResult = "perfect" | "almost" | "again";

export function sayResult(score: number): SayResult {
  return score >= 0.8 ? "perfect" : score >= 0.45 ? "almost" : "again";
}

/**
 * The page as sentences to repeat, at most 12: a line counts as a sentence if it has four or more words,
 * or ends like one (. ! ? ।) with two or more. Titles ("The Thirsty Crow") are skipped.
 */
export function repeatSentences(pages: string[], split: (text: string) => string[]): string[] {
  return pages
    .flatMap((p) => p.split(/\n+/).flatMap((line) => split(line)))
    .map((s) => s.trim())
    .filter((s) => words(s).length >= 4 || (words(s).length >= 2 && /[.!?।॥]["'”’)]*$/.test(s)))
    .slice(0, 12);
}
