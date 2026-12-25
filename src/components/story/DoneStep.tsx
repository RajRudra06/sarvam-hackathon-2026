"use client";

import { useEffect } from "react";
import confetti from "canvas-confetti";
import { BookOpen, Camera, Star } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { HeroLine } from "./HeroLine";
import type { StepProps } from "./types";

/** The end: confetti, what the child did, a teaser for the next page, and a card for the grown-up. */
export function DoneStep({ kit, host, language, lang, childName, onTrace, onNext, onShelf, taught, quiz }: StepProps & {
  onShelf: () => void;
  taught?: { told: number; total: number };
  quiz?: { score: number; total: number };
}) {
  useEffect(() => {
    void confetti({ particleCount: 140, spread: 80, origin: { y: 0.35 }, colors: ["#ffc94a", "#ff8fa3", "#7fe0b5", "#f6f0df"], disableForReducedMotion: true });
  }, []);

  return (
    <section className="flex flex-1 flex-col gap-5" aria-label="Story done">
      <div className="flex flex-col items-center gap-2 text-center">
        <Sticker emoji={host.emoji} size={150} mood="happy" label={host.name} />
        <h1 className="text-4xl font-extrabold">Story star, {childName}!</h1>
        <div className="flex flex-wrap justify-center gap-2">
          {taught && <span className="chip"><Star size={18} className="fill-lamp text-lamp" aria-hidden /> Taught {taught.told} of {taught.total} parts</span>}
          {quiz && <span className="chip"><Star size={18} className="fill-lamp text-lamp" aria-hidden /> Quiz {quiz.score} / {quiz.total}</span>}
        </div>
      </div>

      <HeroLine emoji={host.emoji} name={host.name} text={kit.nextHook} language={language} lang={lang} onTrace={onTrace} />

      <details className="panel p-5">
        <summary className="cursor-pointer text-lg font-extrabold">For grown-ups: talk about the story</summary>
        <div className="mt-3 space-y-3">
          <p className="text-muted">What happened on this page, in English:</p>
          <ol className="list-decimal space-y-1 pl-5">
            {kit.events.map((e) => <li key={e.id}>{e.text}</li>)}
          </ol>
          <p className="text-muted">Questions to ask at dinner:</p>
          <ul className="list-disc space-y-1 pl-5">
            {kit.events.slice(0, 3).map((e) => <li key={e.id}>{e.askBack}</li>)}
          </ul>
        </div>
      </details>

      <div className="mt-auto grid gap-3 sm:grid-cols-2">
        <button className="btn" onClick={onNext}><Camera size={22} aria-hidden /> Read the next page</button>
        <button className="btn btn-ghost" onClick={onShelf}><BookOpen size={22} aria-hidden /> Back to the shelf</button>
      </div>
    </section>
  );
}
