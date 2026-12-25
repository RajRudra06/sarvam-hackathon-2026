/**
 * Languages Kahani Saathi supports.
 *
 * - Book languages: what Document AI (Sarvam Vision) can read. We offer English plus the 10 Indian
 *   languages below; "indic" lets Document AI work out the Indian script itself.
 * - Child and parent languages: the 10 Indian languages Bulbul can speak (the narrowest product in the
 *   chain), plus English. Saaras and Mayura cover all of these.
 */

export interface Language {
  code: string;
  name: string;
  /** Name in the language's own script, for the picker. */
  native: string;
}

export const INDIAN_LANGUAGES: Language[] = [
  { code: "hi-IN", name: "Hindi", native: "हिन्दी" },
  { code: "bn-IN", name: "Bengali", native: "বাংলা" },
  { code: "ta-IN", name: "Tamil", native: "தமிழ்" },
  { code: "te-IN", name: "Telugu", native: "తెలుగు" },
  { code: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml-IN", name: "Malayalam", native: "മലയാളം" },
  { code: "mr-IN", name: "Marathi", native: "मराठी" },
  { code: "gu-IN", name: "Gujarati", native: "ગુજરાતી" },
  { code: "pa-IN", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "od-IN", name: "Odia", native: "ଓଡ଼ିଆ" },
];

export const ENGLISH: Language = { code: "en-IN", name: "English", native: "English" };

/** Languages the child and parent can be spoken to in. */
export const SPOKEN_LANGUAGES: Language[] = [...INDIAN_LANGUAGES, ENGLISH];

/** Languages a book page can be in. */
export const BOOK_LANGUAGES: Language[] = [ENGLISH, ...INDIAN_LANGUAGES];

/** Document AI also accepts "indic" when the Indian script is not known. */
export const BOOK_LANGUAGE_CODES = new Set([...BOOK_LANGUAGES.map((l) => l.code), "indic"]);
export const SPOKEN_LANGUAGE_CODES = new Set(SPOKEN_LANGUAGES.map((l) => l.code));

export function languageName(code: string): string {
  return SPOKEN_LANGUAGES.find((l) => l.code === code)?.name ?? (code === "indic" ? "an Indian language" : code);
}
