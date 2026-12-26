"use client";

/**
 * The app's own words (buttons, titles, hints) in the app language a grown-up picked. The hero's words
 * come from 105B in the child's language and are not part of this.
 *
 * en.json is the source. messages/<code>.json are made from it by scripts/translate-ui.mjs with Sarvam
 * Translate, then checked by translating back to English and fixed by hand where they drifted. A
 * missing string falls back to English, so a new button never shows a raw key.
 */
import { createContext, Fragment, useContext, type ReactNode } from "react";
import en from "./en.json";
import { SPOKEN_LANGUAGES } from "@/lib/languages";

export type MsgKey = keyof typeof en;
export type Messages = Partial<Record<MsgKey, string>>;
type Vars = Record<string, string | number>;
/** Keys that come in ".one" / ".other" pairs. */
export type PluralKey = { [K in MsgKey]: K extends `${infer B}.one` ? B : never }[MsgKey];

/** Every language the app's words can be shown in: the same 11 the hero speaks. */
export const APP_LANGUAGES = SPOKEN_LANGUAGES;
export const APP_LANGUAGE_CODES = new Set(APP_LANGUAGES.map((l) => l.code));

const LOADERS: Record<string, () => Promise<{ default: Messages }>> = {
  "hi-IN": () => import("./messages/hi-IN.json"),
  "bn-IN": () => import("./messages/bn-IN.json"),
  "ta-IN": () => import("./messages/ta-IN.json"),
  "te-IN": () => import("./messages/te-IN.json"),
  "kn-IN": () => import("./messages/kn-IN.json"),
  "ml-IN": () => import("./messages/ml-IN.json"),
  "mr-IN": () => import("./messages/mr-IN.json"),
  "gu-IN": () => import("./messages/gu-IN.json"),
  "pa-IN": () => import("./messages/pa-IN.json"),
  "od-IN": () => import("./messages/od-IN.json"),
};

/** The words for one app language (English needs none). Fetched on demand, so each phone downloads one language. */
export async function loadMessages(code: string): Promise<Messages> {
  const load = LOADERS[code];
  if (!load) return {};
  try {
    return (await load()).default;
  } catch {
    return {};
  }
}

/** Fills {placeholders}; an unknown one is left as it is. */
export function format(template: string, vars?: Vars): string {
  return vars ? template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole)) : template;
}

export interface Translate {
  (key: MsgKey, vars?: Vars): string;
  /** A ".one" / ".other" pair, picked by n (also passed as {n}). */
  n: (key: PluralKey, n: number, vars?: Vars) => string;
  /** Like t(), but placeholders can be elements (a name kept in its own script and font). */
  rich: (key: MsgKey, parts: Record<string, ReactNode>) => ReactNode;
}

export function translator(messages: Messages): Translate {
  const raw = (key: MsgKey) => messages[key] ?? en[key] ?? key;
  const t = ((key: MsgKey, vars?: Vars) => format(raw(key), vars)) as Translate;
  t.n = (key, n, vars) => format(raw(`${key}.${n === 1 ? "one" : "other"}` as MsgKey), { n, ...vars });
  t.rich = (key, parts) =>
    raw(key)
      .split(/(\{\w+\})/)
      .map((piece, i) => {
        const name = /^\{(\w+)\}$/.exec(piece)?.[1];
        return <Fragment key={i}>{name && name in parts ? parts[name] : piece}</Fragment>;
      });
  return t;
}

const I18n = createContext<{ t: Translate; code: string }>({ t: translator({}), code: "en-IN" });

export function I18nProvider({ code, messages, children }: { code: string; messages: Messages; children: ReactNode }) {
  return <I18n.Provider value={{ t: translator(messages), code }}>{children}</I18n.Provider>;
}

export const useT = () => useContext(I18n).t;
/** The app language's code, e.g. "hi-IN". */
export const useAppLanguage = () => useContext(I18n).code;
