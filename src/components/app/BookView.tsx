"use client";

import { useState } from "react";
import { ArrowLeft, Camera, ChevronDown, UserCog } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import type { Book } from "@/lib/client/books";
import type { ShelfEntry } from "@/lib/client/shelf";
import { htmlLang } from "@/lib/client/settings";
import { useT } from "@/lib/i18n";

const hostOf = (e: ShelfEntry) => e.kit.characters.find((c) => c.name === e.kit.host) ?? e.kit.characters[0];

/**
 * One book on the shelf: its pages in order, the story so far (each page's events, in the child's
 * language), and the next page. For grown-ups, tucked away: who tells the book, and removing it.
 */
export function BookView({ book, pages, onOpen, onNextPage, onHero, onRemove, onBack }: {
  book: Book;
  pages: ShelfEntry[];
  onOpen: (e: ShelfEntry) => void;
  onNextPage: () => void;
  onHero: (hero: Book["hero"]) => void;
  onRemove: () => void;
  onBack: () => void;
}) {
  const t = useT();
  const [grownUps, setGrownUps] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const latest = pages.at(-1);
  const lang = latest ? htmlLang(latest.language) : undefined;
  const cover = book.hero ?? (latest ? hostOf(latest) : undefined);
  // Everyone met in the book, once each, for the grown-ups' hero choice.
  const cast = [...new Map(pages.flatMap((e) => e.kit.characters.filter((c) => !c.guide)).map((c) => [c.name, { name: c.name, emoji: c.emoji }])).values()];

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-5 py-6 lg:py-10" aria-label={book.title}>
      <header className="flex items-center gap-4">
        <button className="icon-btn" onClick={onBack} aria-label={t("book.backToShelf")}><ArrowLeft size={22} strokeWidth={2.6} /></button>
        {cover && <Sticker emoji={cover.emoji} size={64} label={cover.name} className="shrink-0" />}
        <div className="min-w-0">
          <h1 className="line-clamp-2 text-2xl font-extrabold leading-tight sm:text-3xl">{book.title}</h1>
          <p className="text-muted">{t.n("book.read", pages.length)}{book.hero && <> · {t.rich("book.toldBy", { name: <span lang={lang}>{book.hero.name}</span> })}</>}</p>
        </div>
      </header>

      <button className="btn btn-wide" onClick={onNextPage}><Camera size={24} strokeWidth={2.6} aria-hidden /> {t("book.nextPage")}</button>

      {pages.length > 0 && (
        <section className="space-y-3" aria-label={t("book.soFar")}>
          <h2 className="text-2xl font-extrabold">{t("book.soFar")}</h2>
          <ol className="space-y-3">
            {pages.map((e, i) => {
              const host = hostOf(e);
              return (
                <li key={e.id}>
                  <button className="panel flex w-full items-start gap-4 p-4 text-left transition-transform active:scale-[0.99]" onClick={() => onOpen(e)} aria-label={t("book.openPage", { n: e.pageNumber ?? i + 1 })}>
                    <Sticker emoji={host.emoji} size={56} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold uppercase tracking-wide text-faint">{t("book.page", { n: e.pageNumber ?? i + 1 })}</span>
                      <span className="story-text block text-lg" lang={htmlLang(e.language)}>{e.kit.events.map((ev) => ev.childText).join(" ")}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section className="space-y-3">
        <button className="link inline-flex items-center gap-2" onClick={() => setGrownUps(!grownUps)} aria-expanded={grownUps}>
          <UserCog size={18} aria-hidden /> {t("book.forGrownUps")} <ChevronDown size={18} className={`transition-transform ${grownUps ? "rotate-180" : ""}`} aria-hidden />
        </button>
        {grownUps && (
          <div className="panel space-y-5 p-5">
            <div className="space-y-2">
              <p className="font-bold">{t("book.whoTells")}</p>
              <div role="radiogroup" aria-label={t("book.whoTells")} className="flex flex-wrap gap-2">
                <button role="radio" aria-checked={!book.hero} className="chip" onClick={() => onHero(undefined)}>{t("book.eachPage")}</button>
                {cast.map((c) => (
                  <button key={c.name} role="radio" aria-checked={book.hero?.name === c.name} className="chip" onClick={() => onHero(c)}>
                    <span aria-hidden>{c.emoji}</span> <span lang={lang}>{c.name}</span>
                  </button>
                ))}
              </div>
              <p className="text-sm text-muted">{t("book.whoNote")}</p>
            </div>
            <div className="border-t border-line pt-4">
              {confirm ? (
                <div role="alertdialog" aria-label={t("book.removeAsk")} className="space-y-3">
                  <p className="font-bold">{t.n("book.removeConfirm", pages.length, { title: book.title })}</p>
                  <div className="flex gap-3">
                    <button className="btn btn-small btn-rose" onClick={onRemove}>{t("book.remove")}</button>
                    <button className="btn btn-small btn-ghost" onClick={() => setConfirm(false)}>{t("common.keep")}</button>
                  </div>
                </div>
              ) : (
                <button className="link text-rose" onClick={() => setConfirm(true)}>{t("book.removeLink")}</button>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
