import type { ChatMessage } from "@/lib/sarvam/chat";
import { languageName } from "@/lib/languages";

export interface PageKitRequest {
  /** Text of each scanned page, in reading order. */
  pages: string[];
  /** Language the app speaks to the child in, e.g. "mr-IN". */
  childLanguage: string;
  childAge: number;
  /** Language the book is written in, e.g. "en-IN", or "indic" if unknown. */
  bookLanguage: string;
}

const SHAPE = `{
  "title": string,
  "characters": [{ "name": string, "emoji": string, "role": string }],
  "host": string,
  "events": [{ "id": "e1", "text": string, "childText": string, "emoji": string, "askBack": string }],
  "hardWords": [{ "word": string, "meaning": string }],
  "greeting": string,
  "explanation": string,
  "mixUp": { "line": string, "wrongDetail": string, "correctDetail": string },
  "quiz": [{ "id": "q1", "kind": "what" | "who" | "why" | "order" | "truefalse" | "word", "level": "easy" | "tricky", "question": string, "options": [string], "answer": number }],
  "nextHook": string
}`;

export function buildPageKitMessages(request: PageKitRequest): ChatMessage[] {
  const child = languageName(request.childLanguage);
  const book = languageName(request.bookLanguage);
  const age = request.childAge;
  const sameLanguage = request.childLanguage === request.bookLanguage;

  const system = `You create a "page kit" for Kahani Saathi, a reading companion for Indian children. A child aged ${age} has just read the page(s) below, written in ${book}. The app will talk to the child in ${child}.

Rules:
1. Use ONLY what is on the page(s). Never add events, characters or facts that are not there, and never reveal what happens after the page.
2. Write greeting, explanation, every childText, every hardWords meaning, mixUp, every quiz question and option, and nextHook in ${child}, in the simple everyday spoken style a parent uses at home with a ${age}-year-old. Keep common English school words where that is natural. Use the ${child} script.
3. Write events[].text and events[].askBack in short, simple English.
4. events: 3 to 6 of the most important things that happen, in story order, one sentence each, ids "e1", "e2", ...
5. host: the main character of the page (an animal or person who appears in it), exactly as named in characters. greeting and explanation are spoken by the host in the first person ("I"), warm and playful, never scary. The explanation retells the page simply in 3 to 5 short sentences.
6. hardWords: up to 6 words from the page that a ${age}-year-old may not know, each with a simple meaning in ${child}. ${
    sameLanguage
      ? "The book is already in the child's language, so explain the meaning simply rather than translating."
      : `Keep each word as written in the book (${book}).`
  }
7. mixUp: the host retells one real detail wrongly, in a funny way, as a question to the child (e.g. "So I threw the stones at a lion, right?"). wrongDetail and correctDetail are a few words each.
8. quiz: 4 to 6 questions mixing "easy" and "tricky" and different kinds. 3 options each (2 for truefalse). answer is the index of the right option; vary its position.
9. nextHook: one playful line inviting the child to read the next page, without inventing what happens.
10. Reply with only one JSON object of exactly this shape, and nothing else:
${SHAPE}`;

  const pages = request.pages.map((text, i) => `--- Page ${i + 1} ---\n${text.trim()}`).join("\n\n");
  return [
    { role: "system", content: system },
    { role: "user", content: pages },
  ];
}
