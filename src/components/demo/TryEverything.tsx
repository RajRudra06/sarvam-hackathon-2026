"use client";

import { Check, ChevronRight } from "lucide-react";
import { TOUR, useTried, type TourId } from "@/lib/demo/tour";
import { useT } from "@/lib/i18n";

/**
 * The demo child's checklist (docs/ROADMAP.md, "The judge's tour"): every feature, the Sarvam products
 * behind it, a "Try it" that goes there, and a tick once it has been tried. Product names stay in English.
 */
export function TryEverything({ name, onTry }: { name: string; onTry: (id: TourId) => void }) {
  const t = useT();
  const tried = useTried();
  const done = TOUR.filter((s) => tried.has(s.id)).length;

  return (
    <section className="panel relative overflow-hidden p-6 sm:p-8" aria-labelledby="tour-title" data-testid="try-everything">
      <div className="absolute -left-12 -top-12 h-44 w-44 rounded-full bg-mint/10 blur-2xl" aria-hidden />
      <div className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="tour-title" className="text-3xl font-extrabold">{t("tour.title")}</h2>
        <p className="font-bold text-lamp-text" data-testid="tour-count">{t("tour.count", { n: done, total: TOUR.length })}</p>
      </div>
      <p className="relative mt-1 max-w-2xl text-muted">{t("tour.note", { name })}</p>
      <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden>
        <div className="h-full rounded-full bg-mint transition-[width] duration-500" style={{ width: `${(done / TOUR.length) * 100}%` }} />
      </div>
      <ol className="relative mt-5 grid gap-3 md:grid-cols-2">
        {TOUR.map((step, i) => {
          const isDone = tried.has(step.id);
          return (
            <li key={step.id} data-tried={isDone || undefined} data-testid={`tour-${step.id}`}>
              <button
                className={`group flex h-full w-full items-start gap-3 rounded-2xl border-2 p-4 text-left transition hover:border-lamp ${isDone ? "border-mint/40 bg-mint/5" : "border-line bg-surface-2/60"}`}
                onClick={() => onTry(step.id)}
              >
                <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-extrabold ${isDone ? "bg-mint text-night-deep" : "bg-surface-2 text-muted ring-2 ring-line"}`} aria-hidden>
                  {isDone ? <Check size={18} strokeWidth={3.2} /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <b className="text-lg leading-snug">{t(step.title)}</b>
                    {isDone && <span className="sr-only">{t("tour.tried")}</span>}
                  </span>
                  <span className="mt-0.5 block text-sm text-muted">{t(step.note, { button: step.id === "book" ? t("book.nextPage") : t("hear.grownUpReads") })}</span>
                  {/* The products behind it, then "Try it" at the row's end: the words above keep the full width. */}
                  <span className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {step.products.map((p) => <span key={p} lang="en" className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-bold text-lamp-text">{p}</span>)}
                    <span className="ml-auto flex items-center gap-0.5 pl-2 text-sm font-extrabold text-lamp-text group-hover:underline">
                      {t("tour.tryIt")} <ChevronRight size={16} strokeWidth={3} aria-hidden />
                    </span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
