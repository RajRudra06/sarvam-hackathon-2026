/**
 * Sample pages for anyone without a book at hand: real photos of printed pages that go through the whole
 * live pipeline, like a family's own photo.
 */
import { MONKEY_TITLE } from "./pages";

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
