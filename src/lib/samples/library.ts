/**
 * The sample library, for anyone without a book at hand (a judge, or a family trying the app), in two
 * groups: pages of real published children's books (openly licensed, credited), and pages printed for
 * Kahani Saathi. Each story is in a different world, so its scenes differ, and the printed ones are in five
 * languages (four scripts), so Document AI shows what it reads. A sample is real photos that go through
 * the same live reading as a family's own; a part of a longer book goes into that book, so it carries on.
 */

export interface SampleBook {
  id: string;
  /** As printed, in its own language. */
  title: string;
  /** Its English name, for a judge who doesn't read the script. */
  english: string;
  /** The book's language, so Document AI reads it in the right script. */
  language: string;
  lang: string;
  /** How many parts it has (each part is one story on the shelf: a page, or a few pages read together). */
  pages: number;
  /** A real published book: who made it, its licence and where it is, shown on the sheet. */
  real?: { credit: string; url: string; photosPerPart: number; partLabels: string[] };
}

export interface SamplePage {
  book: SampleBook;
  n: number;
  /** The photos, served from public/samples, read together as one story. */
  photos: string[];
}

export const SAMPLE_BOOKS: SampleBook[] = [
  { id: "crow", title: "The Thirsty Crow", english: "The Thirsty Crow", language: "en-IN", lang: "en", pages: 1 },
  { id: "monkey", title: "बंदर और मगरमच्छ", english: "The Monkey and the Crocodile", language: "hi-IN", lang: "hi", pages: 2 },
  { id: "chiu-kau", title: "चिऊ आणि काऊ", english: "Chiu and Kau", language: "mr-IN", lang: "mr", pages: 2 },
  { id: "meenu", title: "மீனு என்ற சிறிய மீன்", english: "Meenu the Little Fish", language: "ta-IN", lang: "ta", pages: 2 },
  { id: "tara", title: "ছোট্ট তারা", english: "The Little Star", language: "bn-IN", lang: "bn", pages: 2 },
  { id: "rabbit", title: "चतुर खरगोश", english: "The Clever Rabbit", language: "hi-IN", lang: "hi", pages: 1 },
];

/** Real books, as published. Level-1 pages hold a line or two each, so a part is three pages read together. */
export const REAL_BOOKS: SampleBook[] = [
  {
    id: "red-raincoat", title: "लाल बरसाती", english: "The Red Raincoat", language: "hi-IN", lang: "hi", pages: 2,
    real: {
      credit: "Kiran Kasturia, Zainab Tambawalla, Arti Smit · Pratham Books, StoryWeaver · CC BY 4.0",
      url: "https://storyweaver.org.in/en/stories/370-laal-barsaati",
      photosPerPart: 3,
      partLabels: ["2–4", "5–7"],
    },
  },
];

const ALL_BOOKS = [...REAL_BOOKS, ...SAMPLE_BOOKS];

export const samplePage = (book: SampleBook, n: number): SamplePage => ({
  book,
  n,
  photos: book.real
    ? Array.from({ length: book.real.photosPerPart }, (_, i) => `/samples/${book.id}-${n}-${i + 1}.jpg`)
    : [`/samples/${book.id}-${n}.png`],
});

/** Every page of a book, in order. */
export const pagesOf = (book: SampleBook): SamplePage[] => Array.from({ length: book.pages }, (_, i) => samplePage(book, i + 1));

/** The sample page `n` of the sample book with this title, if there is one (for "Read the next page"). */
export function sampleFor(title: string | undefined, n: number | undefined): SamplePage | undefined {
  const book = ALL_BOOKS.find((b) => b.title === title);
  return book && n && n >= 1 && n <= book.pages ? samplePage(book, n) : undefined;
}

/** The sample's photos as files, as if picked from the gallery. */
export async function sampleFiles(page: SamplePage, fetcher: typeof fetch = fetch): Promise<File[]> {
  return Promise.all(
    page.photos.map(async (src) => {
      const res = await fetcher(src);
      if (!res.ok) throw new Error(`Could not load the sample page (${res.status})`);
      return new File([await res.blob()], src.split("/").pop()!, { type: src.endsWith(".jpg") ? "image/jpeg" : "image/png" });
    }),
  );
}
