/**
 * Children who read on this phone. No accounts: each child is a name, an animal avatar, the language
 * spoken at home and an age, kept in this browser only.
 */
import { SPOKEN_LANGUAGE_CODES } from "@/lib/languages";

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  /** The language the hero speaks to this child, e.g. "mr-IN". */
  language: string;
  age: number;
  /** A made-up child for trying the app (src/lib/demo/demo.ts): labelled "Demo", with a checklist on home. */
  demo?: boolean;
}

/** Animals with an animated Noto sticker, for the avatar picker. */
export const AVATARS = ["🦊", "🐼", "🦁", "🐸", "🐱", "🦄", "🦉", "🐧", "🦚", "🐻", "🐢", "🦋"];
export const AGES = [4, 5, 6, 7, 8, 9, 10, 11, 12];

const PROFILES_KEY = "kahani-saathi:profiles";
const ACTIVE_KEY = "kahani-saathi:active-profile";

const valid = (p: Partial<Profile> | null): p is Profile =>
  !!p && typeof p === "object" &&
  typeof p.id === "string" && p.id.length > 0 &&
  typeof p.name === "string" && p.name.trim().length > 0 && p.name.length <= 40 &&
  typeof p.avatar === "string" && p.avatar.length > 0 && p.avatar.length <= 16 &&
  typeof p.language === "string" && SPOKEN_LANGUAGE_CODES.has(p.language) &&
  Number.isInteger(p.age) && p.age! >= 3 && p.age! <= 16;

/** Reads saved profiles, dropping anything malformed. */
export function parseProfiles(raw: string | null): Profile[] {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter(valid).slice(0, 8) : [];
  } catch {
    return [];
  }
}

export function loadProfiles(): Profile[] {
  if (typeof window === "undefined") return [];
  return parseProfiles(window.localStorage.getItem(PROFILES_KEY));
}

export function saveProfiles(profiles: Profile[]): void {
  window.localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
}

export function loadActiveId(): string | null {
  return typeof window === "undefined" ? null : window.localStorage.getItem(ACTIVE_KEY);
}

export function saveActiveId(id: string): void {
  window.localStorage.setItem(ACTIVE_KEY, id);
}

export function newProfile(fields: Omit<Profile, "id">): Profile {
  const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());
  return { id, ...fields, name: fields.name.trim() };
}
