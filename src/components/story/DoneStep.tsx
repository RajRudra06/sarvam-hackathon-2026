"use client";

import { useEffect } from "react";
import confetti from "canvas-confetti";
import { BookOpen, Camera, Star } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { heroLines } from "@/lib/hero-lines";
import { HeroLine } from "./HeroLine";
import { AskBack } from "./AskBack";
import type { StepProps } from "./types";
import { useT } from "@/lib/i18n";

/** The end: confetti, what the child did, a teaser for the next page, and a card for the grown-up. */
export function DoneStep({ kit, host, language, lang, voice, childName, onTrace, onNext, onShelf, taught, quiz }: StepProps & {
  onShelf: () => void;
  taught?: { told: number; total: number };
  quiz?: { score: number; total: number };
}) {
  useEffect(() => {
    void confetti({ particleCount: 140, spread: 80, origin: { y: 0.35 }, colors: ["#ffc94a", "#ff8fa3", "#7fe0b5", "#f6f0df"], disableForReducedMotion: true });
  }, []);

  const t = useT();
  const lines = heroLines(language);
  const english = language.startsWith("en");

  return (
    <section className="flex flex-1 flex-col gap-5" aria-label={t("done.label")}>
      <div className="flex flex-col items-center gap-2 text-center">
        <Sticker emoji={host.emoji} size={150} mood="happy" label={host.name} />
        <h1 className="text-4xl font-extrabold">{t("done.star", { name: childName })}</h1>
        <div className="flex flex-wrap justify-center gap-2">
          {taught && <span className="chip"><Star size={18} className="fill-lamp text-lamp-text" aria-hidden /> {t("done.taught", { told: taught.told, total: taught.total })}</span>}
          {quiz && <span className="chip"><Star size={18} className="fill-lamp text-lamp-text" aria-hidden /> {t("done.quiz", { score: quiz.score, total: quiz.total })}</span>}
        </div>
      </div>

      <HeroLine voice={voice} emoji={host.emoji} name={host.name} text={kit.nextHook} language={language} lang={lang} onTrace={onTrace} autoPlay />

      <details className="panel p-5">
        <summary className="story-text cursor-pointer text-lg font-extrabold" lang={lang}>{lines.grownUps}</summary>
        <div className="mt-3 space-y-3">
          <p className="story-text text-muted" lang={lang}>{lines.whatHappened}</p>
          <ol className="list-decimal space-y-1 pl-5" data-testid="grown-up-events">
            {kit.events.map((e) => (
              <li key={e.id}>
                <span className="story-text" lang={lang}>{english ? e.text : e.childText}</span>
                {!english && <span className="block text-sm text-faint" lang="en">{e.text}</span>}
              </li>
            ))}
          </ol>
          <p className="story-text text-muted" lang={lang}>{lines.dinner}</p>
          <ul className="list-disc space-y-1 pl-5">
            {kit.events.slice(0, 3).map((e) => <AskBack key={e.id} event={e} language={language} lang={lang} testId="dinner-question" />)}
          </ul>
        </div>
      </details>

      <div className="action-bar grid gap-3 sm:grid-cols-2">
        <button className="btn" onClick={onNext}><Camera size={22} aria-hidden /> {t("done.nextPage")}</button>
        <button className="btn btn-ghost" onClick={onShelf}><BookOpen size={22} aria-hidden /> {t("done.shelf")}</button>
      </div>
    </section>
  );
}
