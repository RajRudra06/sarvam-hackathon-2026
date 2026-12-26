/** The family's choices, remembered in this browser between visits. */
import { BOOK_LANGUAGE_CODES, SPOKEN_LANGUAGE_CODES } from "@/lib/languages";
import { THEME_SETTINGS, type ThemeSetting } from "./theme";

export interface Settings {
  childAge: number;
  childLanguage: string;
  bookLanguage: string;
  /** The language of the app's own words, picked by a grown-up at setup. Phones set up before it existed get English. */
  appLanguage?: string;
  /** Morning or night sky: "auto" (by the clock) unless a grown-up fixed one. */
  theme?: ThemeSetting;
}

export const DEFAULT_SETTINGS: Settings = { childAge: 8, childLanguage: "hi-IN", bookLanguage: "en-IN" };
const KEY = "kahani-saathi:settings";

/** Reads saved settings, keeping only values that are still valid. */
export function parseSettings(raw: string | null): Settings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const saved = JSON.parse(raw) as Partial<Settings>;
    return {
      childAge: Number.isInteger(saved.childAge) && saved.childAge! >= 4 && saved.childAge! <= 16 ? saved.childAge! : DEFAULT_SETTINGS.childAge,
      childLanguage: SPOKEN_LANGUAGE_CODES.has(saved.childLanguage ?? "") ? saved.childLanguage! : DEFAULT_SETTINGS.childLanguage,
      bookLanguage: BOOK_LANGUAGE_CODES.has(saved.bookLanguage ?? "") ? saved.bookLanguage! : DEFAULT_SETTINGS.bookLanguage,
      ...(SPOKEN_LANGUAGE_CODES.has(saved.appLanguage ?? "") ? { appLanguage: saved.appLanguage } : {}),
      ...(THEME_SETTINGS.includes(saved.theme as ThemeSetting) ? { theme: saved.theme } : {}),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function loadSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  return parseSettings(window.localStorage.getItem(KEY));
}

export function saveSettings(settings: Settings): void {
  window.localStorage.setItem(KEY, JSON.stringify(settings));
}

/** "ta-IN" → "ta" for the lang attribute on the child's text (picks the right font and shaping). Odia is "or" in HTML. */
export const htmlLang = (code: string) => (code === "od-IN" ? "or" : code.split("-")[0]);
