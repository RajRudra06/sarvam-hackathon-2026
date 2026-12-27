"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, Check, Keyboard, NotebookPen } from "lucide-react";
import { AskBack } from "@/components/story/AskBack";
import { Sticker } from "@/components/ui/Sticker";
import type { Profile } from "@/lib/client/profiles";
import type { ShelfEntry } from "@/lib/client/shelf";
import type { Book } from "@/lib/client/books";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";
import { useAppLanguage, useT, type MsgKey, type Translate } from "@/lib/i18n";

function greeting(hour: number): MsgKey {
  return hour < 12 ? "home.morning" : hour < 17 ? "home.afternoon" : "home.evening";
}

function when(ts: number, t: Translate, locale: string) {
  const days = Math.floor((Date.now() - ts) / 86_400_000);
  return days === 0 ? t("home.today") : days === 1 ? t("home.yesterday") : new Date(ts).toLocaleDateString(locale, { day: "numeric", month: "short" });
}

type ShelfItem = { kind: "page"; entry: ShelfEntry } | { kind: "book"; book: Book; latest: ShelfEntry; count: number };

/** The shelf, newest first: a book shows once (where its newest page is), single pages as themselves. */
function shelfItems(shelf: ShelfEntry[], books: Book[]): ShelfItem[] {
  const byId = new Map(books.map((b) => [b.id, b]));
  const seen = new Set<string>();
  const items: ShelfItem[] = [];
  for (const entry of shelf) {
    const book = entry.bookId ? byId.get(entry.bookId) : undefined;
    if (!book) items.push({ kind: "page", entry });
    else if (!seen.has(book.id)) {
      seen.add(book.id);
      items.push({ kind: "book", book, latest: entry, count: shelf.filter((e) => e.bookId === book.id).length });
    }
  }
  return items;
}

/** Home: one big "read a new page" action, then the child's shelf of books and stories read so far. */
/**
 * The child's own animal from setup, in a round button in the bottom corner: it bobs gently, and
 * "Talk with me!" pops out beside it for a few seconds when home opens (and on hover), then tucks away.
 * Tapping it opens the voice buddy.
 */
function BuddyCall({ emoji, label, onTap }: { emoji: string; label: string; onTap: () => void }) {
  const [hint, setHint] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setHint(false), 4500);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="fixed bottom-5 right-5 z-30 flex items-center gap-3 lg:bottom-8 lg:right-8">
      <AnimatePresence>
        {hint && (
          <motion.span
            aria-hidden
            className="rounded-2xl rounded-br-sm bg-lamp px-3 py-1.5 text-sm font-extrabold text-on-lamp shadow-lg"
            initial={{ opacity: 0, x: 14, scale: 0.8 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 14, scale: 0.8 }}
            transition={{ duration: 0.3 }}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
      <motion.button
        type="button"
        onClick={onTap}
        onHoverStart={() => setHint(true)}
        onHoverEnd={() => setHint(false)}
        aria-label={label}
        data-testid="talk-to-buddy"
        className="grid h-[4.5rem] w-[4.5rem] place-items-center rounded-full border-2 border-lamp bg-surface shadow-xl"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
      >
        {/* Only the animal bobs: the button itself stays put, so it is easy to tap. */}
        <motion.span className="block" animate={{ y: [0, -4, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}>
          <Sticker emoji={emoji} size={54} />
        </motion.span>
      </motion.button>
    </div>
  );
}

export function Home({ profile, shelf, books, onNew, onType, onOpen, onOpenBook, onNoteSeen, onBuddy }: { profile: Profile; shelf: ShelfEntry[]; books: Book[]; onNew: () => void; onType: () => void; onOpen: (e: ShelfEntry) => void; onOpenBook: (b: Book) => void; onNoteSeen?: (e: ShelfEntry) => void; onBuddy?: () => void }) {
  const t = useT();
  const locale = useAppLanguage();
  const [hello, setHello] = useState<MsgKey>("home.hello");
  useEffect(() => setHello(greeting(new Date().getHours())), []);

  return (
    <main className="mx-auto max-w-4xl space-y-10 px-5 pb-28 pt-8 lg:pt-12">
      {onBuddy && <BuddyCall emoji={profile.avatar} label={t("buddy.talk")} onTap={onBuddy} />}
      <section className="flex items-center gap-4">
        <Sticker emoji={profile.avatar} size={84} />
        <div className="min-w-0 flex-1">
          <p className="text-lg text-muted">{t(hello)},</p>
          <h1 className="text-4xl font-extrabold leading-tight">{profile.name}!</h1>
        </div>
      </section>

      <section className="panel relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-lamp/15 blur-2xl" aria-hidden />
        <h2 className="text-3xl font-extrabold">{t("home.which")}</h2>
        <p className="mt-1 max-w-lg text-lg text-muted">{t("home.snapNote")}</p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button className="btn" onClick={onNew}><Camera size={24} strokeWidth={2.6} aria-hidden /> {t("home.snap")}</button>
          <button className="btn btn-ghost" onClick={onType}><Keyboard size={22} strokeWidth={2.4} aria-hidden /> {t("home.type")}</button>
        </div>
      </section>

      <GrownUpNotes profile={profile} shelf={shelf} onSeen={onNoteSeen} />

      <section className="space-y-4">
        <h2 className="text-2xl font-extrabold">{t("home.shelf", { name: profile.name })}</h2>
        {shelf.length === 0 ? (
          <div className="flex items-center gap-5 rounded-[var(--radius-card)] border-2 border-dashed border-line p-6 text-muted">
            <span className="h-14 w-14 shrink-0 rounded-full bg-[#ffe9a8] shadow-[0_0_40px_10px_rgb(255_233_168/0.15)]" aria-hidden />
            <p className="text-lg">{t("home.empty")}</p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shelfItems(shelf, books).map((item) => {
              if (item.kind === "book") {
                const { book, latest, count } = item;
                const host = book.hero ?? latest.kit.characters.find((c) => c.name === latest.kit.host) ?? latest.kit.characters[0];
                return (
                  <li key={book.id}>
                    {/* Two pages peeking out under the card: a book holds several. */}
                    <button onClick={() => onOpenBook(book)} className="panel mb-3 flex w-full items-center gap-4 p-4 text-left shadow-[0_6px_0_-2px_var(--color-surface-2),0_12px_0_-5px_var(--color-surface-3)] transition-transform hover:-translate-y-0.5 active:scale-[0.98]" aria-label={t("home.openBook", { title: book.title })}>
                      <Sticker emoji={host.emoji} size={72} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-lg font-extrabold leading-snug">{book.title}</span>
                        <span className="block truncate text-muted" lang={htmlLang(latest.language)}>{host.name}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                          <span className="rounded-full bg-lamp/15 px-2 font-bold text-lamp-text">📖 {t.n("home.pages", count)}</span>
                          <span className="text-faint">{when(latest.createdAt, t, locale)}</span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              }
              const e = item.entry;
              const host = e.kit.characters.find((c) => c.name === e.kit.host) ?? e.kit.characters[0];
              const lang = htmlLang(e.language);
              return (
                <li key={e.id}>
                  <button onClick={() => onOpen(e)} className="panel flex w-full items-center gap-4 p-4 text-left transition-transform hover:-translate-y-0.5 active:scale-[0.98]" aria-label={t("home.open", { title: e.kit.title })}>
                    <Sticker emoji={host.emoji} size={72} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg font-extrabold leading-snug" lang={lang}>{host.name}</span>
                      <span className="block truncate text-muted">{e.kit.title}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                        <span className="text-faint">{when(e.createdAt, t, locale)}</span>
                        <span lang={lang} className="text-faint">· {SPOKEN_LANGUAGES.find((l) => l.code === e.language)?.native}</span>
                        {e.taught && <span className="rounded-full bg-mint/15 px-2 font-bold text-mint">{t("home.taught", { told: e.taught.told, total: e.taught.total })}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}

/**
 * When the child taught the hero alone, the grown-ups find a note here: how much they taught, and
 * questions about the parts they left out, in the home language. "Got it" puts the note away.
 */
function GrownUpNotes({ profile, shelf, onSeen }: { profile: Profile; shelf: ShelfEntry[]; onSeen?: (e: ShelfEntry) => void }) {
  const t = useT();
  const locale = useAppLanguage();
  const notes = shelf.filter((e) => e.taught?.to === "hero" && !e.taught.seen).slice(0, 3);
  if (notes.length === 0) return null;
  return (
    <section className="space-y-3" aria-labelledby="notes-heading">
      <h2 id="notes-heading" className="flex items-center gap-2 text-2xl font-extrabold"><NotebookPen size={24} className="text-lamp-text" aria-hidden /> {t("home.notes")}</h2>
      <ul className="space-y-3">
        {notes.map((e) => {
          const host = e.kit.characters.find((c) => c.name === e.kit.host) ?? e.kit.characters[0];
          const lang = htmlLang(e.language);
          const missed = e.kit.events.filter((ev) => e.taught?.missed?.includes(ev.id));
          return (
            <li key={e.id} className="panel space-y-3 p-5" data-testid="grown-up-note">
              <div className="flex items-center gap-3">
                <Sticker emoji={host.emoji} size={52} />
                <p>
                  <span className="block text-lg font-extrabold">{t.rich("home.noteTaught", { name: profile.name, host: <span lang={lang}>{host.name}</span>, told: String(e.taught!.told), total: String(e.taught!.total) })}</span>
                  <span className="text-sm text-faint">{e.kit.title} · {when(e.taught!.at ?? e.createdAt, t, locale)}</span>
                </p>
              </div>
              {missed.length > 0 ? (
                <div className="hint space-y-1">
                  <p className="font-bold">{t("home.noteAsk")}</p>
                  <ul className="list-disc space-y-1 pl-5">
                    {missed.map((ev) => <AskBack key={ev.id} event={ev} language={e.language} lang={lang} />)}
                  </ul>
                </div>
              ) : (
                <p className="told">{t("home.noteAll", { name: profile.name })}</p>
              )}
              <button className="btn btn-small btn-ghost" onClick={() => onSeen?.(e)}><Check size={18} aria-hidden /> {t("home.noteDone")}</button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
