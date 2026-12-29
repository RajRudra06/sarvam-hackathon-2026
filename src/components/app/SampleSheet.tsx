"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { ExternalLink, X } from "lucide-react";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { pagesOf, REAL_BOOKS, SAMPLE_BOOKS, type SampleBook, type SamplePage } from "@/lib/samples/library";
import { useT } from "@/lib/i18n";

const nativeName = (code: string) => SPOKEN_LANGUAGES.find((l) => l.code === code)?.native ?? code;

/**
 * "No book? Pick a sample page": the sample library in two groups, real published books first, then the
 * pages printed for the app. Tapping a page reads its real photos, live, like a family's own.
 */
export function SampleSheet({ onPick, onClose }: { onPick: (page: SamplePage) => void; onClose: () => void }) {
  const t = useT();
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const book = (b: SampleBook) => (
    <li key={b.id} className="rounded-3xl bg-surface-2/70 p-4" data-testid={`sample-book-${b.id}`}>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <b className="text-lg" lang={b.lang}>{b.title}</b>
        {b.english !== b.title && <span className="text-sm text-muted" lang="en">{b.english}</span>}
        <span className="text-sm text-faint" lang={b.lang}>· {nativeName(b.language)}</span>
      </div>
      {b.real && (
        <a href={b.real.url} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-xs text-faint underline" lang="en">
          {b.real.credit} <ExternalLink size={12} aria-hidden />
        </a>
      )}
      <ul className="mt-3 flex flex-wrap gap-3">
        {pagesOf(b).map((page) => {
          const label = b.real ? t("samples.pageRange", { range: b.real.partLabels[page.n - 1] }) : t("snap.page", { n: page.n });
          return (
            <li key={page.n}>
              <button
                className="group flex flex-col items-center gap-1.5 text-sm font-bold"
                onClick={() => onPick(page)}
                aria-label={`${b.title}, ${label}`}
                data-testid={`sample-${b.id}-${page.n}`}
              >
                <span className="flex">
                  {page.photos.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={src} src={src} alt="" loading="lazy" className={`rounded-lg object-cover object-top ring-2 ring-line transition group-hover:ring-lamp ${b.real ? "h-16 w-[5.5rem]" : "h-24 w-[4.5rem]"} ${i > 0 ? "-ml-14" : ""}`} style={{ zIndex: page.photos.length - i }} />
                  ))}
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </li>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-scrim/70 sm:items-center sm:p-6" onClick={onClose}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="samples-title"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 32 }}
        className="panel max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-b-none p-6 sm:rounded-b-[var(--radius-card)]"
        onClick={(e) => e.stopPropagation()}
        data-testid="sample-sheet"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="samples-title" className="text-2xl font-extrabold">{t("samples.title")}</h2>
          <button ref={close} className="icon-btn" onClick={onClose} aria-label={t("common.close")}><X size={22} strokeWidth={2.6} /></button>
        </div>
        <p className="mt-1 text-muted">{t("samples.note")}</p>

        <h3 className="mt-6 font-extrabold">{t("samples.real")}</h3>
        <p className="text-sm text-muted">{t("samples.realNote")}</p>
        <ul className="mt-3 space-y-3" data-testid="samples-real">{REAL_BOOKS.map(book)}</ul>

        <h3 className="mt-6 font-extrabold">{t("samples.printed")}</h3>
        <p className="text-sm text-muted">{t("samples.printedNote")}</p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2" data-testid="samples-printed">{SAMPLE_BOOKS.map(book)}</ul>
      </motion.div>
    </div>
  );
}
