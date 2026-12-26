/**
 * Books: pages from the same book, kept together on a child's shelf. A book is only a title and, if a
 * grown-up picked one, the hero who hosts every page. Its pages are ordinary shelf stories that carry
 * the book's id (and a page number when the grown-up gave one).
 *
 * The book's memory costs no extra Sarvam call: "the story so far" is the earlier pages' event lines,
 * which 105B already wrote. They go into the next page's prompt as context, so the hero can explain a
 * page with what happened before it.
 */
import { get, set } from "idb-keyval";
import type { ShelfEntry } from "./shelf";
import type { BookContext } from "@/lib/pagekit/prompt";

export type { BookContext };

export interface Book {
  id: string;
  profileId: string;
  title: string;
  createdAt: number;
  /** The hero a grown-up locked for this book: hosts every page. As the name and emoji of a character met in the book. */
  hero?: { name: string; emoji: string };
}

const KEY = "kahani-saathi:books";
/** At most this many earlier event lines go into the prompt (the most recent ones). */
export const MAX_STORY_SO_FAR = 18;

export async function allBooks(): Promise<Book[]> {
  try {
    return ((await get<Book[]>(KEY)) ?? []).filter((b) => b && b.id && b.title);
  } catch {
    return [];
  }
}

export async function listBooks(profileId: string): Promise<Book[]> {
  return (await allBooks()).filter((b) => b.profileId === profileId);
}

async function write(books: Book[]) {
  try {
    await set(KEY, books);
  } catch {
    // Private browsing can block IndexedDB; the page still works, it just isn't kept in the book.
  }
}

export async function saveBook(book: Book): Promise<void> {
  await write([book, ...(await allBooks()).filter((b) => b.id !== book.id)]);
}

/** Removes books by id, or every book of one child. Returns how many went. */
export async function deleteBooks(match: { ids?: string[]; profileId?: string }): Promise<number> {
  const list = await allBooks();
  const keep = list.filter((b) => !(match.ids?.includes(b.id) || (match.profileId && b.profileId === match.profileId)));
  await write(keep);
  return list.length - keep.length;
}

/** Adds books from a backup; one already here (same id) is kept as it is. */
export async function addBooks(books: Book[]): Promise<number> {
  const list = await allBooks();
  const have = new Set(list.map((b) => b.id));
  const fresh = books.filter((b) => !have.has(b.id));
  await write([...list, ...fresh]);
  return fresh.length;
}

/** A book's pages in reading order: by page number where given, else by when they were read. */
export function bookPages(bookId: string, shelf: ShelfEntry[]): ShelfEntry[] {
  return shelf
    .filter((e) => e.bookId === bookId)
    .sort((a, b) => (a.pageNumber !== undefined && b.pageNumber !== undefined && a.pageNumber !== b.pageNumber ? a.pageNumber - b.pageNumber : a.createdAt - b.createdAt));
}

/** The page number to suggest for the next page: one after the highest given, if any was given. */
export function nextPageNumber(bookId: string, shelf: ShelfEntry[]): number | undefined {
  const numbers = shelf.filter((e) => e.bookId === bookId && e.pageNumber !== undefined).map((e) => e.pageNumber!);
  return numbers.length ? Math.max(...numbers) + 1 : undefined;
}

/**
 * What 105B is told about the book for a page: the pages before it (all of them for a new page; for a
 * page being retold, only the ones before it in reading order).
 */
export function bookContext(book: Book, shelf: ShelfEntry[], current?: { entryId?: string; pageNumber?: number }): BookContext {
  let earlier = bookPages(book.id, shelf).filter((e) => e.id !== current?.entryId);
  if (current?.entryId) {
    const all = bookPages(book.id, shelf);
    const at = all.findIndex((e) => e.id === current.entryId);
    earlier = at >= 0 ? all.slice(0, at) : earlier;
  } else if (current?.pageNumber !== undefined) {
    earlier = earlier.filter((e) => e.pageNumber === undefined || e.pageNumber < current.pageNumber!);
  }
  const storySoFar = earlier.flatMap((e) => e.kit.events.map((ev) => ev.text)).slice(-MAX_STORY_SO_FAR);
  const characters = [...new Set(earlier.flatMap((e) => e.kit.characters.filter((c) => !c.guide).map((c) => c.name)))].slice(0, 12);
  return { title: book.title, storySoFar, characters, ...(book.hero ? { hero: book.hero.name } : {}) };
}

/** A title to suggest for a new book: the page's first line, if it looks like a title (short, no full stop). */
export function suggestTitle(pages: string[]): string {
  const first = (pages[0] ?? "").split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  const clean = first.replace(/^#+\s*/, "");
  return clean.length <= 60 && clean.split(/\s+/).length <= 8 && !/[.!?।]$/.test(clean) ? clean : "";
}
