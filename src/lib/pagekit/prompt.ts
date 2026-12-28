import type { ChatMessage } from "@/lib/sarvam/chat";
import { languageName } from "@/lib/languages";
import { ACTIONS, EFFECTS, MOODS, MOTIONS, PLACES, SIZES, SPOTS, TIMES, WEATHERS } from "@/lib/scene/spec";

const oneOf = (list: readonly string[]) => list.map((v) => `"${v}"`).join(" | ");

export interface PageKitRequest {
  /** Text of each scanned page, in reading order. */
  pages: string[];
  /** Language the app speaks to the child in, e.g. "mr-IN". */
  childLanguage: string;
  childAge: number;
  /** Language the book is written in, e.g. "en-IN", or "indic" if unknown. */
  bookLanguage: string;
  /** When the page is from a book on the child's shelf: what came before it (see src/lib/client/books.ts). */
  book?: BookContext;
  /** What the page's picture shows, in plain English (Gemma 4 on Token Factory, checked by the grown-up). */
  picture?: string;
}

/** What 105B is told about the book a page comes from. */
export interface BookContext {
  title: string;
  /** What happened on the earlier pages, in order, one English line per event. */
  storySoFar: string[];
  /** Characters met on earlier pages (names as the earlier kits wrote them). */
  characters: string[];
  /** The hero a grown-up locked for this book: hosts every page. */
  hero?: string;
}

/** The picture part of the prompt: what is drawn may colour the telling and gets one quiz question. */
function pictureRules(picture: string, child: string): string {
  return `The page also has a picture. A vision model looked at it and saw: "${picture.trim()}"
Use the picture like this:
- greeting, explanation and meaning may point at what is drawn, as the host would ("Can you see me sitting on the pot?"), but only things the description above says.
- Add exactly ONE quiz question with "kind": "picture" and "level": "easy": a question a child answers by looking at the picture in their book (who is drawn, what someone is holding, where they are, a colour), with 3 options, in ${child}. Begin it with the ${child} for "In the picture, ...".
- events, hardWords, mixUp and every other quiz question still come only from the page's words. If the picture and the words disagree, the words win.`;
}

/** The book part of the prompt: context for explaining, never content for this page's events or quiz. */
function bookRules(book: BookContext, child: string): string {
  const lines = [`This page is from the book "${book.title}".`];
  if (book.storySoFar.length) {
    lines.push(`What happened on the earlier pages, for context only:\n${book.storySoFar.map((l) => `- ${l}`).join("\n")}`);
    lines.push("You may use the story so far in meaning and wonder, to explain this page (e.g. why a character does something). events, quiz, mixUp and hardWords still come only from this page.");
  }
  if (book.characters.length) lines.push(`Characters met earlier, already named in ${child}: ${book.characters.join(", ")}. Write the same names for them.`);
  if (book.hero) lines.push(`The reader's chosen hero for this book is ${book.hero}: host must be exactly "${book.hero}". If ${book.hero} is not on this page, still add them to characters (from the story so far, "guide": false) and let them tell this page as the book's hero.`);
  return lines.join("\n");
}

function shape(child: string, picture: boolean): string {
  return `{
  "title": "<the title as written in the book>",
  "characters": [{ "name": "<name, in ${child}>", "emoji": "<one emoji showing exactly this animal or person>", "role": "<who they are, in ${child}>", "gender": "female" | "male" | "unknown", "guide": false }],
  "host": "<exactly one of characters[].name>",
  "events": [{ "id": "e1", "text": "<ENGLISH, one sentence, at most 15 words>", "childText": "<the same event, in ${child}>", "says": "<the host tells this moment as I, one short sentence, in ${child}>", "emoji": "<one emoji>", "askBack": "<ENGLISH question about this event>", "askBackHome": "<the same question, in ${child}>",
    "scene": { "place": ${oneOf(PLACES)}, "time": ${oneOf(TIMES)}, "weather": ${oneOf(WEATHERS)}, "mood": ${oneOf(MOODS)},
      "cast": [{ "name": "<exactly one of characters[].name>", "action": ${oneOf(ACTIONS)}, "at": "left" | "center" | "right" }],
      "props": [{ "emoji": "<one emoji>", "motion": ${oneOf(MOTIONS)}, "at": ${oneOf(SPOTS)}, "size": ${oneOf(SIZES)}, "count": <1 to 5> }],
      "effects": [${oneOf(EFFECTS)}] } }],
  "hardWords": [{ "word": "<the word as written in the book>", "meaning": "<simple meaning, in ${child}>" }],
  "greeting": "<in ${child}>",
  "explanation": "<in ${child}>",
  "meaning": "<in ${child}>",
  "wonder": [{ "q": "<in ${child}>", "a": "<in ${child}>" }],
  "mixUp": { "line": "<in ${child}>", "wrongDetail": "<in ${child}>", "correctDetail": "<in ${child}>" },
  "quiz": [{ "id": "q1", "kind": "what" | "who" | "why" | "order" | "truefalse" | "word"${picture ? ' | "picture"' : ""}, "level": "easy" | "tricky", "question": "<in ${child}>", "options": ["<in ${child}>"], "answer": <index of the right option> }],
  "nextHook": "<in ${child}>"
}`;
}

export function buildPageKitMessages(request: PageKitRequest): ChatMessage[] {
  const child = languageName(request.childLanguage);
  const book = languageName(request.bookLanguage);
  const age = request.childAge;
  const sameLanguage = request.childLanguage === request.bookLanguage;

  const system = `You create a "page kit" for Kahani Saathi, a reading companion for Indian children. A child aged ${age} has just read the page(s) below, written in ${book}. The app will talk to the child in ${child}.

Rules:
1. Use ONLY what is on the page(s). Never add events, characters or facts that are not there, and never reveal what happens after the page. The one exception is rule 6's guide.
2. Write every character's name and role, greeting, explanation, every childText, every hardWords meaning, mixUp, every quiz question and option, and nextHook in ${child}, in the simple everyday spoken style a parent uses at home with a ${age}-year-old. Keep common English school words where that is natural. Use the ${child} script.
3. Write events[].text and events[].askBack in simple English. Each events[].text is ONE short sentence in your own words (at most 15 words) that names who and what (say "the crow" and "the pebbles", never "he" or "them"), never copied from the page. events[].askBack is a question a parent can ask the child about that event; events[].askBackHome is the same question in ${child}, for a parent who does not read English.
4. events: 3 to 6 of the most important things that happen, in story order, one sentence each, ids "e1", "e2", ...
5. Each character's emoji shows exactly that animal or person. A crow has no emoji of its own: use 🐦‍⬛ (black bird) for a crow, never 🦅. gender is how the page (or the story's language) refers to the character: "male" for he, "female" for she, "unknown" when it never says. In ${child}, a crow, a lion or a fox the story calls "he" is "male".
6. host: just the NAME of the main character (an animal or person on the page), copied exactly from characters[].name, e.g. "Crow". Never a sentence. If the page has no animal or person in it (a poem, a lesson, a page of facts), the host is something from the page that can speak for it in a kid-friendly way (the Sun on a page about the water cycle, the river in a poem about a river), with "guide": false. Only if nothing on the page fits, add exactly ONE guide to characters: a cheerful young animal that fits the topic (an owl for a science page), with a short, easy, kid-friendly name in ${child}, role "your reading friend" in ${child}, gender "female", "guide": true, and make the guide the host. Otherwise every "guide" is false. greeting and explanation are spoken by the host in the first person ("I"), warm and playful, never scary. The greeting is only a hello before the story: 1 or 2 short sentences in which the host says hello and their name, then ONE curious hint or question about the page that makes the child want to hear it (e.g. "Something surprising happens to me today. Shall I tell you?"), never what happens: no events, places or ending, those are for the explanation. The explanation retells the page simply in 3 to 5 short sentences, as a story. meaning is different: the host explains what the page is about and why things happen in it (the idea behind it, any new idea a child may not know), in 3 to 5 short sentences, still only from the page. wonder: 2 or 3 short questions a curious child might ask the host about this page, speaking to the host as "you" (e.g. "Why didn't you just break the pot?"), each with the host's answer in 1 or 2 short sentences in the first person, both in ${child}; only questions the page itself answers.
7. hardWords: up to 6 words from the page that a ${age}-year-old may not know, each with a simple meaning in ${child}. ${
    sameLanguage
      ? "The book is already in the child's language, so explain the meaning simply rather than translating."
      : `Keep each word as written in the book (${book}).`
  }
8. mixUp: the host retells one real detail wrongly, in a funny way, as a question to the child (e.g. "So I threw the stones at a lion, right?"). wrongDetail and correctDetail are a few words each, in ${child}.
9. quiz: 4 to 6 questions mixing "easy" and "tricky" and different kinds. 3 options each (2 for truefalse). answer is the index of the right option.
10. nextHook: one playful line inviting the child to read the next page, without inventing what happens.
11. events[].says: the host tells that moment in the first person ("I"), one short sentence in ${child}, as the host would say it to the child ("I was so thirsty, I looked everywhere for water!"). When the host is not in the moment, the host still tells it as "I" ("I saw the fox run away.").
12. events[].scene: the app draws each event as a moving, illustrated story card, so describe that moment. Take everything from the page: a rainy night stays a rainy night, a hot day stays hot; where the page doesn't say, choose what fits the story. Keep place, time and weather the same from one event to the next unless the page changes them. "storm" is thunder and lightning with heavy rain. "underwater" is anywhere under the water (a fish's home, the sea floor); "sea" is the sea seen from a boat or the shore. cast: the characters in this moment (exact names from characters[], at most 3), what each is doing, and where they stand (different spots for different characters). props: up to 3 things this moment is about, as emoji, never a character, with how each moves ("drop" for pebbles going into a pot, "fall" for a fruit falling, "sway" for grapes on a vine, "still" for a pot or a house) and count for several of the same (3 pebbles). effects: 0 to 2 touches that fit (sparkles for magic, leaves for wind, birds, fireflies at night, bubbles under water, rainbow after rain).
13. Reply with only one JSON object of exactly this shape, and nothing else:
${shape(child, Boolean(request.picture))}${request.picture ? `\n\n${pictureRules(request.picture, child)}` : ""}${request.book ? `\n\n${bookRules(request.book, child)}` : ""}`;

  const pages = request.pages.map((text, i) => `--- Page ${i + 1} ---\n${text.trim()}`).join("\n\n");
  // Said last because, with reasoning off, the model otherwise drifts into the page's own language.
  const reminder = `Remember: the page${request.pages.length > 1 ? "s are" : " is"} in ${book}, but write every child-facing field in ${child}, including the characters' names (write each name the way a ${child} speaker would), events[].says and events[].askBackHome, and events[].text and events[].askBack in English. Give every event its scene. Reply with only the JSON object.`;
  return [
    { role: "system", content: system },
    { role: "user", content: `${pages}\n\n${reminder}` },
  ];
}
