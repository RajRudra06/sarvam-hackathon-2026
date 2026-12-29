/**
 * "Try everything": the demo child's checklist of every feature, each with the Sarvam products behind it.
 * Places across the app call markTried() when a feature is used; the checklist ticks it. Kept in this
 * browser only, like everything else.
 */
import { useEffect, useState } from "react";
import type { MsgKey } from "@/lib/i18n";

export const TOUR = [
  { id: "snap", title: "tour.snap", note: "tour.snapNote", products: ["Document AI", "Token Factory", "Sarvam 105B"] },
  { id: "hear", title: "tour.hear", note: "tour.hearNote", products: ["Bulbul", "Saaras"] },
  { id: "mixup", title: "tour.mixup", note: "tour.mixupNote", products: ["Sarvam 105B", "Bulbul"] },
  { id: "quiz", title: "tour.quiz", note: "tour.quizNote", products: ["Sarvam 105B"] },
  { id: "teach", title: "tour.teach", note: "tour.teachNote", products: ["Dictate", "Saaras", "Sarvam Prism"] },
  { id: "buddy", title: "tour.buddy", note: "tour.buddyNote", products: ["Voice Agents"] },
  { id: "book", title: "tour.book", note: "tour.bookNote", products: ["Sarvam 105B"] },
  { id: "voice", title: "tour.voice", note: "tour.voiceNote", products: ["Content Studio"] },
  { id: "language", title: "tour.language", note: "tour.languageNote", products: ["Sarvam 105B", "Bulbul"] },
  { id: "calls", title: "tour.calls", note: "tour.callsNote", products: [] },
] as const satisfies readonly { id: string; title: MsgKey; note: MsgKey; products: readonly string[] }[];

export type TourId = (typeof TOUR)[number]["id"];

const KEY = "kahani-saathi:tried";
const EVENT = "kahani-saathi:tried";
const IDS = new Set<string>(TOUR.map((s) => s.id));

/** What has been tried on this phone, dropping anything unknown. */
export function parseTried(raw: string | null): Set<TourId> {
  try {
    const list = JSON.parse(raw ?? "[]");
    return new Set(Array.isArray(list) ? list.filter((id): id is TourId => IDS.has(id)) : []);
  } catch {
    return new Set();
  }
}

export function loadTried(): Set<TourId> {
  return typeof window === "undefined" ? new Set() : parseTried(window.localStorage.getItem(KEY));
}

/** Ticks a feature on the checklist (for any child: only the demo child's home shows the list). */
export function markTried(id: TourId): void {
  if (typeof window === "undefined") return;
  const tried = loadTried();
  if (tried.has(id)) return;
  tried.add(id);
  window.localStorage.setItem(KEY, JSON.stringify([...tried]));
  window.dispatchEvent(new Event(EVENT));
}

/** The ticks, kept up to date while the checklist is on screen. */
export function useTried(): Set<TourId> {
  const [tried, setTried] = useState<Set<TourId>>(() => new Set());
  useEffect(() => {
    const read = () => setTried(loadTried());
    read();
    window.addEventListener(EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return tried;
}
