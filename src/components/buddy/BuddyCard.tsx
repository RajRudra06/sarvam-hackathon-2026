"use client";

import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Mic } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { AliveSticker } from "@/components/ui/AliveSticker";
import type { BuddyStart } from "@/lib/assistant/buddy-variables";
import type { Profile } from "@/lib/client/profiles";
import type { ShelfEntry } from "@/lib/client/shelf";
import type { Book } from "@/lib/client/books";
import { htmlLang } from "@/lib/client/settings";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { useT, type MsgKey, type Translate } from "@/lib/i18n";

/** A story the buddy knows, as the card shows it: a book once, a single page as itself. */
interface Known {
  id: string;
  title: string;
  emoji: string;
  language: string;
}

/** The shelf as the buddy knows it, newest first: each book once (by its title), each single page by its story's title. */
export function knownStories(shelf: ShelfEntry[], books: Book[]): Known[] {
  const seen = new Set<string>();
  const out: Known[] = [];
  for (const entry of [...shelf].sort((a, b) => b.createdAt - a.createdAt)) {
    const book = entry.bookId ? books.find((b) => b.id === entry.bookId) : undefined;
    const id = book?.id ?? entry.id;
    if (seen.has(id)) continue;
    seen.add(id);
    const host = book?.hero ?? entry.kit.characters.find((c) => c.name === entry.kit.host) ?? entry.kit.characters[0];
    out.push({ id, title: book?.title ?? entry.kit.title, emoji: host?.emoji ?? "📖", language: entry.language });
  }
  return out;
}

/**
 * What the buddy says in its bubble, one line at a time, all from what it really knows: how many stories
 * it remembers, a quiz on the newest, reading the one before, spelling one of their new words, a book's
 * story so far. An empty shelf gets one line: read a page first.
 */
export function buddyLines(shelf: ShelfEntry[], books: Book[], t: Translate): string[] {
  const stories = [...shelf].sort((a, b) => b.createdAt - a.createdAt);
  if (!stories.length) return [t("home.buddyEmpty")];
  const known = knownStories(shelf, books);
  const [newest, before = newest] = stories;
  const word = stories.flatMap((e) => e.kit.hardWords.map((w) => w.word)).find(Boolean);
  const book = books.find((b) => stories.some((e) => e.bookId === b.id));
  return [
    t.n("home.buddyRemember", known.length, { title: known[0].title }),
    t("home.buddyQuiz", { title: newest.kit.title }),
    ...(word ? [t("home.buddySpell", { word })] : []),
    t("home.buddyRead", { title: before.kit.title }),
    ...(book ? [t("home.buddySoFar", { book: book.title })] : []),
    t("home.buddyAsk"),
  ];
}

/** Splits a line into what a reader sees as letters, so Indian scripts are never written half a letter at a time. */
function letters(line: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) return Array.from(new Intl.Segmenter().segment(line), (s) => s.segment);
  return Array.from(line);
}

const CHOICES: { start: BuddyStart; emoji: string; label: MsgKey }[] = [
  { start: "quiz", emoji: "❓", label: "buddy.quiz" },
  { start: "read", emoji: "📖", label: "buddy.read" },
  { start: "spell", emoji: "🔤", label: "buddy.spell" },
  { start: "so_far", emoji: "🧵", label: "buddy.soFar" },
];
const SHOWN = 4;

/**
 * The voice buddy on home, where a family can't miss it: the child's animal, alive, writing out what it
 * could do with them from what it really knows of their shelf, the stories it knows, and a button for
 * each of the five things it does (the same five its window always offered). A small "Talk with me!" in the corner didn't say that it knows every book and page
 * and can quiz, read and play (Rudra, 28 Dec).
 */
export function BuddyCard({ profile, shelf, books, onStart }: { profile: Profile; shelf: ShelfEntry[]; books: Book[]; onStart: (start?: BuddyStart) => void }) {
  const t = useT();
  const still = useReducedMotion();
  const lines = useMemo(() => buddyLines(shelf, books, t), [shelf, books, t]);
  const known = useMemo(() => knownStories(shelf, books), [shelf, books]);
  const language = SPOKEN_LANGUAGES.find((l) => l.code === profile.language)?.native ?? profile.language;

  // The bubble writes each line letter by letter, holds it, then moves on to the next.
  const [line, setLine] = useState(0);
  const [shown, setShown] = useState(0);
  const text = letters(lines[line % lines.length] ?? "");
  const writing = !still && shown < text.length;
  useEffect(() => {
    if (still) {
      const timer = setTimeout(() => setLine((l) => l + 1), 6000);
      return () => clearTimeout(timer);
    }
    const timer = writing ? setTimeout(() => setShown((n) => n + 1), 38) : setTimeout(() => { setLine((l) => l + 1); setShown(0); }, 3600);
    return () => clearTimeout(timer);
  }, [still, writing, shown, line]);
  // A new shelf or language starts the bubble over (keyed by the words, not the list, which is rebuilt on every render).
  const said = lines.join("\n");
  useEffect(() => { setLine(0); setShown(0); }, [said]);

  return (
    <section className="panel relative overflow-hidden p-6 sm:p-8" data-testid="buddy-card" aria-labelledby="buddy-card-title">
      <div className="absolute -left-12 -top-12 h-44 w-44 rounded-full bg-rose/15 blur-2xl" aria-hidden />
      {/* Phones: the animal beside the title, then the note and the bubble across the card. Wider: the
          animal on the left, everything else beside it. */}
      <div className="relative grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 sm:items-start sm:gap-x-6">
        {/* Tapping the animal opens the buddy with all its choices, as "Talk with me!" always did. */}
        <button type="button" className="shrink-0 rounded-full transition-transform hover:scale-105 active:scale-95 sm:row-span-3 sm:mt-1" onClick={() => onStart()} aria-label={t("buddy.talk")} title={t("buddy.talk")} data-testid="buddy-card-animal">
          <AliveSticker emoji={profile.avatar} size={104} talking={writing} testId="buddy-animal" />
        </button>
        <h2 id="buddy-card-title" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-extrabold sm:text-3xl">
          {t("home.buddyTitle")}
          <span className="inline-flex items-center gap-1 rounded-full bg-rose/20 px-2.5 py-0.5 text-sm font-bold text-ink"><Mic size={14} strokeWidth={2.6} aria-hidden /> {t("home.buddyAloud")}</span>
        </h2>
        <p className="col-span-2 -mt-1 text-muted sm:col-span-1 sm:col-start-2">{t("home.buddyNote", { language })}</p>
        {/* The bubble, pointing at the animal (up on a phone, left on a wider screen). Screen readers get the whole line at once. */}
        <div className="relative col-span-2 min-h-[3.25rem] rounded-2xl bg-surface-2 px-4 py-3 text-lg font-bold leading-snug sm:col-span-1 sm:col-start-2" data-testid="buddy-says">
          <span className="absolute -top-1.5 left-10 h-3.5 w-3.5 rotate-45 rounded-[3px] bg-surface-2 sm:-left-1.5 sm:top-4" aria-hidden />
          <span aria-hidden>{still ? text.join("") : text.slice(0, shown).join("")}<span className={`ml-0.5 inline-block w-[2px] bg-ink align-[-2px] ${writing ? "h-[1.1em]" : "h-0"}`} /></span>
          <span className="sr-only">{text.join("")}</span>
        </div>
      </div>

      {known.length > 0 && (
        <div className="relative mt-5 space-y-2">
          <p className="text-sm font-bold text-faint">{t("home.buddyKnows")}</p>
          <ul className="flex flex-wrap gap-2" data-testid="buddy-knows">
            {known.slice(0, SHOWN).map((k) => (
              <li key={k.id} className="flex max-w-[14rem] items-center gap-1.5 rounded-full border border-line bg-surface py-0.5 pl-1 pr-3 text-sm font-bold">
                <Sticker emoji={k.emoji} size={28} still />
                <span className="truncate" lang={htmlLang(k.language)}>{k.title}</span>
              </li>
            ))}
            {known.length > SHOWN && <li className="rounded-full border border-line px-3 py-1 text-sm font-bold text-muted">{t("home.buddyMore", { n: known.length - SHOWN })}</li>}
          </ul>
        </div>
      )}

      {/* Five choices as one full block: "just talk" is the big one (across the card on a phone, a tall
          button on the left on a wider screen), the four things to do in pairs beside or under it. Three
          over two left a hole (Rudra, 28 Dec). */}
      <div className="relative mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3" role="group" aria-label={t("buddy.choose")}>
        <button className="btn btn-small btn-rose col-span-2 w-full sm:col-span-1 sm:row-span-2 sm:h-auto sm:flex-col sm:gap-2 sm:py-3 sm:text-xl" onClick={() => onStart("chat")} data-testid="buddy-start-chat">
          <span className="grid place-items-center rounded-full sm:h-12 sm:w-12 sm:bg-white/35" aria-hidden><Mic size={20} strokeWidth={2.6} className="sm:h-7 sm:w-7" /></span>
          {t("buddy.chat")}
        </button>
        {CHOICES.map(({ start, emoji, label }) => (
          <button key={start} className="btn btn-small btn-ghost w-full px-3 sm:px-[1.1rem]" onClick={() => onStart(start)} data-testid={`buddy-start-${start}`}><span aria-hidden>{emoji}</span> {t(label)}</button>
        ))}
      </div>
    </section>
  );
}
