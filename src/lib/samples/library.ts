/**
 * The sample library: printed pages for anyone without a book at hand (a judge, or a family trying the
 * app). Each story is in a different world, so its scenes differ, and in one of five languages (four
 * scripts), so Document AI shows what it reads. A sample page is a real photo that goes through the same
 * live reading as a family's own; a page of a two-page book goes into that book, so page 2 carries on.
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
  pages: number;
}

export interface SamplePage {
  book: SampleBook;
  n: number;
  /** The photo, served from public/samples. */
  src: string;
}

export const SAMPLE_BOOKS: SampleBook[] = [
  { id: "crow", title: "The Thirsty Crow", english: "The Thirsty Crow", language: "en-IN", lang: "en", pages: 1 },
  { id: "monkey", title: "बंदर और मगरमच्छ", english: "The Monkey and the Crocodile", language: "hi-IN", lang: "hi", pages: 2 },
  { id: "chiu-kau", title: "चिऊ आणि काऊ", english: "Chiu and Kau", language: "mr-IN", lang: "mr", pages: 2 },
  { id: "meenu", title: "மீனு என்ற சிறிய மீன்", english: "Meenu the Little Fish", language: "ta-IN", lang: "ta", pages: 2 },
  { id: "tara", title: "ছোট্ট তারা", english: "The Little Star", language: "bn-IN", lang: "bn", pages: 2 },
  { id: "rabbit", title: "चतुर खरगोश", english: "The Clever Rabbit", language: "hi-IN", lang: "hi", pages: 1 },
];

export const samplePage = (book: SampleBook, n: number): SamplePage => ({ book, n, src: `/samples/${book.id}-${n}.png` });

/** Every page of a book, in order. */
export const pagesOf = (book: SampleBook): SamplePage[] => Array.from({ length: book.pages }, (_, i) => samplePage(book, i + 1));

/** The sample page `n` of the sample book with this title, if there is one (for "Read the next page"). */
export function sampleFor(title: string | undefined, n: number | undefined): SamplePage | undefined {
  const book = SAMPLE_BOOKS.find((b) => b.title === title);
  return book && n && n >= 1 && n <= book.pages ? samplePage(book, n) : undefined;
}

/** The sample's photo as a file, as if picked from the gallery. */
export async function sampleFile(page: SamplePage, fetcher: typeof fetch = fetch): Promise<File> {
  const res = await fetcher(page.src);
  if (!res.ok) throw new Error(`Could not load the sample page (${res.status})`);
  return new File([await res.blob()], page.src.split("/").pop()!, { type: "image/png" });
}
