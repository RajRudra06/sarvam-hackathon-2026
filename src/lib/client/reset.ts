import { clear } from "idb-keyval";

/**
 * Kept by "start over": this phone's id and today's buddy chats, so starting over never resets the
 * voice buddy's daily limit. Everything else the app keeps on the phone goes.
 */
const KEEP = new Set(["kahani-saathi:device", "kahani-saathi:buddy-chats"]);

/**
 * Deletes everything the app keeps on this phone (children, stories, books, the grown-up's voice and the
 * settings), so the next visit starts with the first setup again.
 */
export async function startOver(store: Storage = localStorage, clearDb: () => Promise<void> = clear): Promise<number> {
  const keys = Array.from({ length: store.length }, (_, i) => store.key(i)).filter(
    (k): k is string => !!k && k.startsWith("kahani-saathi:") && !KEEP.has(k),
  );
  for (const key of keys) store.removeItem(key);
  try {
    await clearDb();
  } catch {
    // Private browsing can block IndexedDB; there is then nothing saved there to delete.
  }
  return keys.length;
}
