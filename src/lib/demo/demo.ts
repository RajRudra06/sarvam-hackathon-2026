/**
 * The judge's way in (docs/ROADMAP.md, "The judge's tour"): a made-up demo child, labelled as one, whose
 * shelf already holds a started book and a finished story, plus the sample pages anyone can snap.
 *
 * The two ready stories were written once by Sarvam 105B (the same /api/page-kit call a family makes) and
 * saved, so the buddy knows them from the first second without spending credits. Everything the judge
 * does from there (a sample page, the quiz, the buddy…) is live.
 */
import type { Profile } from "@/lib/client/profiles";
import { allEntries, saveEntry, type ShelfEntry } from "@/lib/client/shelf";
import { allBooks, saveBook, type Book } from "@/lib/client/books";
import type { PageKit } from "@/lib/pagekit/schema";
import { LION_MOUSE_PAGE, MONKEY_PAGE_1, MONKEY_TITLE } from "./pages";
import monkeyKit from "./kits/monkey-1.hi.json";
import lionKit from "./kits/lion-mouse.hi.json";

export const DEMO_CHILD_ID = "demo-child";
export const DEMO_BOOK_ID = "demo-book-monkey";
const DAY = 24 * 60 * 60 * 1000;

/** A made-up child: Riya, 8, Hindi at home. `demo` puts the "Demo" label and the checklist on her home. */
export const DEMO_CHILD: Profile = { id: DEMO_CHILD_ID, name: "Riya", avatar: "🦊", language: "hi-IN", age: 8, demo: true };

/** Her shelf as of `now`: a book with page 1 read yesterday, and a story finished two days ago. */
export function demoShelf(now: number): { book: Book; entries: ShelfEntry[] } {
  const book: Book = { id: DEMO_BOOK_ID, profileId: DEMO_CHILD_ID, title: MONKEY_TITLE, createdAt: now - DAY };
  const lion = lionKit as PageKit;
  const entries: ShelfEntry[] = [
    {
      id: "demo-monkey-1", profileId: DEMO_CHILD_ID, createdAt: now - DAY, language: "hi-IN", bookLanguage: "hi-IN",
      pages: [MONKEY_PAGE_1], kit: monkeyKit as PageKit, bookId: DEMO_BOOK_ID, pageNumber: 1,
    },
    {
      id: "demo-lion-mouse", profileId: DEMO_CHILD_ID, createdAt: now - 2 * DAY, language: "hi-IN", bookLanguage: "en-IN",
      pages: [LION_MOUSE_PAGE], kit: lion,
      quiz: { score: lion.quiz.length, total: lion.quiz.length },
      taught: { told: lion.events.length - 1, total: lion.events.length, to: "family", at: now - 2 * DAY, seen: true },
    },
  ];
  return { book, entries };
}

/** Puts the demo child's book and stories on this phone, unless they are there already (a judge's own reading stays). */
export async function seedDemoShelf(now: number): Promise<void> {
  const { book, entries } = demoShelf(now);
  const have = new Set((await allEntries()).map((e) => e.id));
  for (const entry of entries) if (!have.has(entry.id)) await saveEntry(entry);
  if (!(await allBooks()).some((b) => b.id === book.id)) await saveBook(book);
}

export interface SamplePage {
  id: string;
  /** The photo, served from public/samples. */
  src: string;
  /** The book's language, so Document AI reads it in the right script. */
  language: string;
  /** Its title as printed, in its own language. */
  title: string;
  lang: string;
  /** Which part of the app it shows off (an i18n key under "snap."). */
  note: "snap.sampleBookNote" | "snap.sampleHindiNote" | "snap.samplePictureNote";
}

/** Real photos of printed pages that go through the whole live pipeline, for anyone without a book at hand. */
export const SAMPLE_PAGES: SamplePage[] = [
  { id: "monkey-2", src: "/samples/monkey-crocodile-2-hi.png", language: "hi-IN", title: `${MONKEY_TITLE} · २`, lang: "hi", note: "snap.sampleBookNote" },
  { id: "rabbit", src: "/samples/clever-rabbit-hi.png", language: "hi-IN", title: "चतुर खरगोश", lang: "hi", note: "snap.sampleHindiNote" },
  { id: "crow", src: "/samples/thirsty-crow-en.png", language: "en-IN", title: "The Thirsty Crow", lang: "en", note: "snap.samplePictureNote" },
];

/** The sample's photo as a file, as if picked from the gallery. */
export async function sampleFile(sample: SamplePage, fetcher: typeof fetch = fetch): Promise<File> {
  const res = await fetcher(sample.src);
  if (!res.ok) throw new Error(`Could not load the sample page (${res.status})`);
  return new File([await res.blob()], sample.src.split("/").pop()!, { type: "image/png" });
}
