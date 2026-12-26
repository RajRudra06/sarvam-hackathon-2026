import { splitSentences } from "@/lib/client/sentences";

/**
 * Splits a page into parts the voice-cloning API takes (at most `max` characters each), at sentence
 * ends, so each part sounds whole. A sentence longer than `max` is cut at its last space or comma.
 */
export function splitForVoice(text: string, max = 1000): string[] {
  const parts: string[] = [];
  let part = "";
  const push = () => {
    if (part.trim()) parts.push(part.trim());
    part = "";
  };
  for (let sentence of splitSentences(text.replace(/\s+/g, " "))) {
    while (sentence.length > max) {
      const cut = Math.max(sentence.lastIndexOf(" ", max), sentence.lastIndexOf(",", max - 1) + 1);
      const at = cut > max / 2 ? cut : max;
      push();
      parts.push(sentence.slice(0, at).trim());
      sentence = sentence.slice(at).trim();
    }
    if (part && part.length + 1 + sentence.length > max) push();
    part = part ? `${part} ${sentence}` : sentence;
  }
  push();
  return parts;
}
