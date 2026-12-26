/**
 * What the voice buddy knows when a chat starts: Sarvam Voice Agents "agent variables", sent once at the
 * start of the session (see docs/voice-buddy.md for the agent they fill in).
 *
 * The buddy is the child's own setup animal (the 🦊 they picked), not a story's hero. It talks in the
 * child's home language and can quiz them on their shelf, read them a page, play a spelling game with
 * the new words, and tell them a book's story so far. All of that comes from the shelf below: newest
 * stories first, each cut short, and the whole summary kept under MAX_SHELF_CHARS.
 */
import type { Profile } from "@/lib/client/profiles";
import type { ShelfEntry } from "@/lib/client/shelf";
import type { Book } from "@/lib/client/books";
import { languageName } from "@/lib/languages";

export const MAX_SHELF_CHARS = 6000;
export const MAX_STORIES = 6;
const MAX_TELLING_CHARS = 700;

/** What each setup animal is called (the buddy says its own name in the child's language). */
export const BUDDY_ANIMALS: Record<string, string> = {
  "🦊": "fox", "🐼": "panda", "🦁": "lion", "🐸": "frog", "🐱": "cat", "🦄": "unicorn",
  "🦉": "owl", "🐧": "penguin", "🦚": "peacock", "🐻": "bear", "🐢": "turtle", "🦋": "butterfly",
};

/** What the child picked to start with; the agent's prompt opens the chat accordingly. */
export type BuddyStart = "chat" | "quiz" | "read" | "spell" | "so_far";

export interface BuddyVariables {
  child_name: string;
  child_age: string;
  home_language: string;
  buddy: string;
  start_with: BuddyStart;
  shelf: string;
}

/** One story, as the buddy needs it. */
function storyBlock(entry: ShelfEntry, n: number, book?: Book): string {
  const { kit } = entry;
  const where = book ? ` (from the book "${book.title}"${entry.pageNumber ? `, page ${entry.pageNumber}` : ""})` : "";
  const hero = kit.characters.find((c) => c.name === kit.host);
  const lines = [`STORY ${n}: "${kit.title}"${where}. Hero: ${kit.host}${hero ? ` ${hero.emoji}` : ""}.`];
  lines.push(`What happened: ${kit.events.map((e, i) => `${i + 1}) ${e.childText}`).join(" ")}`);
  if (kit.hardWords.length) lines.push(`New words: ${kit.hardWords.map((w) => `${w.word} = ${w.meaning}`).join("; ")}`);
  const quiz = kit.quiz.slice(0, 3).map((q) => `${q.question} (answer: ${q.options[q.answer]})`);
  if (quiz.length) lines.push(`Quiz questions: ${quiz.join(" | ")}`);
  if (entry.taught) lines.push(`The child taught back ${entry.taught.told} of ${entry.taught.total} parts.`);
  const telling = kit.explanation.length > MAX_TELLING_CHARS ? `${kit.explanation.slice(0, MAX_TELLING_CHARS)}…` : kit.explanation;
  lines.push(`The page, told simply (read this aloud if asked to read it): ${telling}`);
  return lines.join("\n");
}

/** The shelf, newest first, as plain text the agent reads; never longer than MAX_SHELF_CHARS. */
export function shelfSummary(shelf: ShelfEntry[], books: Book[] = []): string {
  const stories = [...shelf].sort((a, b) => b.createdAt - a.createdAt).slice(0, MAX_STORIES);
  if (!stories.length) return "The shelf is empty: the child has not read a story with the app yet.";
  const blocks: string[] = [];
  let used = 0;
  for (const [i, entry] of stories.entries()) {
    const block = storyBlock(entry, i + 1, books.find((b) => b.id === entry.bookId));
    if (used + block.length + 2 > MAX_SHELF_CHARS) break;
    blocks.push(block);
    used += block.length + 2;
  }
  return blocks.join("\n\n");
}

export function buddyVariables(profile: Profile, shelf: ShelfEntry[], books: Book[], startWith: BuddyStart = "chat"): BuddyVariables {
  const mine = shelf.filter((e) => e.profileId === profile.id);
  return {
    child_name: profile.name,
    child_age: String(profile.age),
    home_language: languageName(profile.language),
    buddy: BUDDY_ANIMALS[profile.avatar] ?? "friendly animal",
    start_with: startWith,
    shelf: shelfSummary(mine, books.filter((b) => b.profileId === profile.id)),
  };
}
