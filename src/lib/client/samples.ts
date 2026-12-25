/** Ready-made pages a family (or a judge) can try with one tap. Our own wording, rendered as page photos. */
export interface SamplePage {
  id: string;
  file: string;
  title: string;
  emoji: string;
  bookLanguage: string;
}

export const SAMPLE_PAGES: SamplePage[] = [
  { id: "crow", file: "/samples/thirsty-crow-en.png", title: "The Thirsty Crow", emoji: "🐦‍⬛", bookLanguage: "en-IN" },
  { id: "rabbit", file: "/samples/clever-rabbit-hi.png", title: "चतुर खरगोश", emoji: "🐇", bookLanguage: "hi-IN" },
];
