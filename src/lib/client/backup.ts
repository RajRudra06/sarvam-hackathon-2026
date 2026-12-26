/**
 * A backup file of everything on this phone: the children, their shelves and their books. There is no account, so
 * this is how a family moves to a new phone, or keeps a copy. Restoring adds to what is already here
 * and never overwrites: a child or story with the same id is skipped.
 */
import { PageKitSchema } from "@/lib/pagekit/schema";
import { BOOK_LANGUAGE_CODES, SPOKEN_LANGUAGE_CODES } from "@/lib/languages";
import { parseProfiles, type Profile } from "./profiles";
import type { ShelfEntry } from "./shelf";
import type { Book } from "./books";

export const BACKUP_APP = "kahani-saathi";
export const BACKUP_VERSION = 1;

export interface Backup {
  app: typeof BACKUP_APP;
  version: number;
  savedAt: string;
  profiles: Profile[];
  shelf: ShelfEntry[];
  /** Added after the first backups: a backup without it simply has no books. */
  books: Book[];
}

export function makeBackup(profiles: Profile[], shelf: ShelfEntry[], books: Book[] = [], now = new Date()): Backup {
  return { app: BACKUP_APP, version: BACKUP_VERSION, savedAt: now.toISOString(), profiles, shelf, books };
}

export function backupFileName(now = new Date()): string {
  return `kahani-saathi-backup-${now.toISOString().slice(0, 10)}.json`;
}

const isEntry = (e: unknown, profileIds: Set<string>): e is ShelfEntry => {
  if (!e || typeof e !== "object") return false;
  const x = e as Partial<ShelfEntry>;
  return (
    typeof x.id === "string" && typeof x.profileId === "string" && profileIds.has(x.profileId) &&
    typeof x.createdAt === "number" && typeof x.language === "string" && SPOKEN_LANGUAGE_CODES.has(x.language) &&
    typeof x.bookLanguage === "string" && BOOK_LANGUAGE_CODES.has(x.bookLanguage) &&
    Array.isArray(x.pages) && x.pages.every((p) => typeof p === "string") &&
    PageKitSchema.safeParse(x.kit).success &&
    (x.bookId === undefined || typeof x.bookId === "string") &&
    (x.pageNumber === undefined || (Number.isInteger(x.pageNumber) && x.pageNumber > 0))
  );
};

const isBook = (b: unknown, profileIds: Set<string>): b is Book => {
  if (!b || typeof b !== "object") return false;
  const x = b as Partial<Book>;
  return (
    typeof x.id === "string" && typeof x.profileId === "string" && profileIds.has(x.profileId) &&
    typeof x.title === "string" && x.title.trim().length > 0 && x.title.length <= 120 && typeof x.createdAt === "number" &&
    (x.hero === undefined || (typeof x.hero?.name === "string" && typeof x.hero?.emoji === "string"))
  );
};

export class BackupError extends Error {
  constructor(message: string, readonly kind: "not-backup" | "newer" = "not-backup") {
    super(message);
  }
}

/** Reads a backup file's text. Throws BackupError with a message a parent can act on. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError("That file isn't a Kahani Saathi backup.");
  }
  const b = raw as Partial<Backup>;
  if (!b || b.app !== BACKUP_APP || typeof b.version !== "number") throw new BackupError("That file isn't a Kahani Saathi backup.");
  if (b.version > BACKUP_VERSION) throw new BackupError("This backup is from a newer version of Kahani Saathi. Reload the app and try again.", "newer");
  const profiles = parseProfiles(JSON.stringify(b.profiles ?? []));
  const ids = new Set(profiles.map((p) => p.id));
  const books = Array.isArray(b.books) ? b.books.filter((x) => isBook(x, ids)) : [];
  const bookIds = new Set(books.map((x) => x.id));
  // A page whose book didn't come along stays on the shelf as a page of its own.
  const shelf = (Array.isArray(b.shelf) ? b.shelf.filter((e) => isEntry(e, ids)) : []).map((e) => (e.bookId && !bookIds.has(e.bookId) ? { ...e, bookId: undefined, pageNumber: undefined } : e));
  return { app: BACKUP_APP, version: b.version, savedAt: typeof b.savedAt === "string" ? b.savedAt : "", profiles, shelf, books };
}

/** The children from a backup that aren't on this phone yet. */
export function newProfiles(current: Profile[], backup: Backup): Profile[] {
  const have = new Set(current.map((p) => p.id));
  return backup.profiles.filter((p) => !have.has(p.id));
}
