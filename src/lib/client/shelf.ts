/**
 * The shelf: every story a child has read, kept in this browser (IndexedDB), newest first. Reopening a
 * story costs no Sarvam calls for the text; only the voice is fetched again.
 */
import { get, set } from "idb-keyval";
import type { PageKit } from "@/lib/pagekit/schema";

export interface ShelfEntry {
  id: string;
  profileId: string;
  createdAt: number;
  /** Child's language the kit is written in. */
  language: string;
  bookLanguage: string;
  /** The page text, so the story can be retold in another language. */
  pages: string[];
  /** What the page's picture shows (Token Factory, checked by the grown-up), for retelling too. */
  picture?: string;
  kit: PageKit;
  /** Every language this page has been told in so far, so switching back to one costs no new call. */
  kits?: Record<string, PageKit>;
  /** The book this page belongs to (see books.ts), and its page number if a grown-up gave one. */
  bookId?: string;
  pageNumber?: number;
  taught?: Taught;
  quiz?: { score: number; total: number };
}

/** What the child taught at the end of a story, and to whom. */
export interface Taught {
  told: number;
  total: number;
  /** "hero": the child taught the hero alone, so the grown-ups get a note on the shelf. */
  to?: "hero" | "family";
  /** Ids of the story events the child left out (the note's questions). */
  missed?: string[];
  at?: number;
  /** A grown-up has read the note. */
  seen?: boolean;
}

const KEY = "kahani-saathi:shelf";
const MAX_ENTRIES = 60;

/** Every story of every child on this phone (for backups). */
export async function allEntries(): Promise<ShelfEntry[]> {
  try {
    return ((await get<ShelfEntry[]>(KEY)) ?? []).filter((e) => e && e.kit && e.id);
  } catch {
    return [];
  }
}

export async function listShelf(profileId: string): Promise<ShelfEntry[]> {
  return (await allEntries()).filter((e) => e.profileId === profileId).sort((a, b) => b.createdAt - a.createdAt);
}

/** Adds or replaces an entry (matched by id). */
export async function saveEntry(entry: ShelfEntry): Promise<void> {
  const rest = (await allEntries()).filter((e) => e.id !== entry.id);
  try {
    await set(KEY, [entry, ...rest].slice(0, MAX_ENTRIES));
  } catch {
    // Private browsing can block IndexedDB; the session still works, it just isn't saved.
  }
}

export function upsertInList(list: ShelfEntry[], entry: ShelfEntry): ShelfEntry[] {
  return [entry, ...list.filter((e) => e.id !== entry.id)].sort((a, b) => b.createdAt - a.createdAt);
}

/** Removes every story of one child (when a parent deletes the child). Returns how many went. */
export async function deleteProfileEntries(profileId: string): Promise<number> {
  const list = await allEntries();
  const keep = list.filter((e) => e.profileId !== profileId);
  try {
    await set(KEY, keep);
  } catch {
    return 0;
  }
  return list.length - keep.length;
}

/** Adds stories from a backup; a story already on the phone (same id) is kept as it is. Returns how many were added. */
export async function addEntries(entries: ShelfEntry[]): Promise<number> {
  const list = await allEntries();
  const have = new Set(list.map((e) => e.id));
  const fresh = entries.filter((e) => !have.has(e.id));
  try {
    await set(KEY, [...list, ...fresh].sort((a, b) => b.createdAt - a.createdAt).slice(0, MAX_ENTRIES));
  } catch {
    return 0;
  }
  return fresh.length;
}

/** Removes stories by id (a book's pages, when a grown-up removes the book). Returns how many went. */
export async function deleteEntries(ids: string[]): Promise<number> {
  const list = await allEntries();
  const keep = list.filter((e) => !ids.includes(e.id));
  try {
    await set(KEY, keep);
  } catch {
    return 0;
  }
  return list.length - keep.length;
}
