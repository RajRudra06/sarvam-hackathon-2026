"use client";

import { useState } from "react";
import { ArrowLeft, BookOpen, ChevronRight, FileText, Plus } from "lucide-react";
import type { Book } from "@/lib/client/books";
import { useT } from "@/lib/i18n";

export interface BookChoice {
  /** An existing book's id, or a new book's title. */
  bookId?: string;
  newTitle?: string;
  pageNumber?: number;
}

/**
 * "Is this from a book?", asked once after a page is snapped. Pick a book already on the shelf, start a
 * new one, or keep it as just this page. A page number is optional: it only puts pages in order.
 */
export function BookPicker({ books, pageCounts, suggestedTitle, nextPage, childName, onChoose, onBack }: {
  books: Book[];
  pageCounts: Record<string, number>;
  suggestedTitle: string;
  /** The page number to suggest for each book (one after its highest). */
  nextPage: (bookId: string) => number | undefined;
  childName: string;
  onChoose: (choice: BookChoice | null) => void;
  onBack: () => void;
}) {
  const t = useT();
  const [picked, setPicked] = useState<{ book?: Book; isNew?: boolean } | null>(null);
  const [title, setTitle] = useState(suggestedTitle);
  const [page, setPage] = useState("");

  const choose = (next: { book?: Book; isNew?: boolean }) => {
    setPicked(next);
    const n = next.book ? nextPage(next.book.id) : undefined;
    setPage(n ? String(n) : "");
  };
  const pageNumber = /^\d{1,4}$/.test(page.trim()) && Number(page) > 0 ? Number(page) : undefined;
  const ready = picked?.book || (picked?.isNew && title.trim().length > 0);

  if (picked) {
    return (
      <main className="mx-auto max-w-xl space-y-6 px-5 py-6 lg:py-10" aria-label={t("picker.whichPage")}>
        <header className="flex items-center gap-3">
          <button className="icon-btn" onClick={() => setPicked(null)} aria-label={t("common.back")}><ArrowLeft size={22} strokeWidth={2.6} /></button>
          <h1 className="text-3xl font-extrabold">{picked.isNew ? t("picker.newBook") : picked.book!.title}</h1>
        </header>
        <div className="panel space-y-5 p-5">
          {picked.isNew && (
            <label className="flex flex-col gap-2">
              <span className="field-label">{t("picker.bookName")}</span>
              <input className="input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder={t("picker.example")} autoFocus />
            </label>
          )}
          <label className="flex flex-col items-start gap-2">
            <span className="field-label">{t("picker.pageNumber")} <span className="font-normal text-faint">{t("picker.ifYouLike")}</span></span>
            <input className="input w-36" inputMode="numeric" value={page} onChange={(e) => setPage(e.target.value.replace(/\D/g, "").slice(0, 4))} aria-label={t("picker.pageNumber")} />
          </label>
        </div>
        <button className="btn btn-wide" disabled={!ready}
          onClick={() => onChoose(picked.book ? { bookId: picked.book.id, pageNumber } : { newTitle: title.trim(), pageNumber })}>
          {t("picker.tell", { name: childName })}
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-xl space-y-6 px-5 py-6 lg:py-10" aria-label={t("picker.title")}>
      <header className="flex items-center gap-3">
        <button className="icon-btn" onClick={onBack} aria-label={t("common.back")}><ArrowLeft size={22} strokeWidth={2.6} /></button>
        <div>
          <h1 className="text-3xl font-extrabold">{t("picker.title")}</h1>
          <p className="text-muted">{t("picker.note")}</p>
        </div>
      </header>
      {books.length > 0 && (
        <ul className="space-y-3">
          {books.map((b) => (
            <li key={b.id}>
              <button className="panel flex w-full items-center gap-4 p-4 text-left transition-transform active:scale-[0.98]" onClick={() => choose({ book: b })}>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lamp/15 text-2xl" aria-hidden>{b.hero?.emoji ?? "📖"}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg font-extrabold">{b.title}</span>
                  <span className="text-sm text-muted">{t.n("picker.soFar", pageCounts[b.id] ?? 0)}</span>
                </span>
                <ChevronRight className="text-muted" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <button className="btn" onClick={() => choose({ isNew: true })}><Plus size={22} strokeWidth={2.6} aria-hidden /> {t("picker.newBook")}</button>
        <button className="btn btn-ghost" onClick={() => onChoose(null)}><FileText size={20} aria-hidden /> {t("picker.justThis")}</button>
      </div>
      <p className="flex items-center gap-2 text-sm text-faint"><BookOpen size={16} aria-hidden /> {t("picker.onlyHere")}</p>
    </main>
  );
}
