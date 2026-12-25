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
  kit: PageKit;
  taught?: { told: number; total: number };
  quiz?: { score: number; total: number };
}

const KEY = "kahani-saathi:shelf";
const MAX_ENTRIES = 60;

async function all(): Promise<ShelfEntry[]> {
  try {
    return ((await get<ShelfEntry[]>(KEY)) ?? []).filter((e) => e && e.kit && e.id);
  } catch {
    return [];
  }
}

export async function listShelf(profileId: string): Promise<ShelfEntry[]> {
  return (await all()).filter((e) => e.profileId === profileId).sort((a, b) => b.createdAt - a.createdAt);
}

/** Adds or replaces an entry (matched by id). */
export async function saveEntry(entry: ShelfEntry): Promise<void> {
  const rest = (await all()).filter((e) => e.id !== entry.id);
  try {
    await set(KEY, [entry, ...rest].slice(0, MAX_ENTRIES));
  } catch {
    // Private browsing can block IndexedDB; the session still works, it just isn't saved.
  }
}

export function upsertInList(list: ShelfEntry[], entry: ShelfEntry): ShelfEntry[] {
  return [entry, ...list.filter((e) => e.id !== entry.id)].sort((a, b) => b.createdAt - a.createdAt);
}
