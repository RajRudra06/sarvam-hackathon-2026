"use client";

import { useState } from "react";
import { Hand, ThumbsUp } from "lucide-react";
import { HeroLine } from "./HeroLine";
import type { StepProps } from "./types";

/** Spot the mix-up: the hero gets one detail wrong on purpose, and the child catches it. */
export function PlayStep({ kit, host, language, lang, voice, onTrace, onNext }: StepProps) {
  const [answer, setAnswer] = useState<"agree" | "catch" | null>(null);
  return (
    <section className="flex flex-1 flex-col gap-5" aria-label="Spot the mix-up">
      <div>
        <h1 className="text-3xl font-extrabold">Spot the mix-up</h1>
        <p className="text-muted">Listen carefully. Is {host.name} right?</p>
      </div>
      <HeroLine voice={voice} emoji={host.emoji} name={host.name} text={kit.mixUp.line} language={language} lang={lang} onTrace={onTrace} autoPlay mood={answer === "catch" ? "happy" : answer === "agree" ? "thinking" : "idle"} />
      {answer === null ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <button className="answer justify-center text-xl" onClick={() => setAnswer("agree")}><ThumbsUp className="text-mint" aria-hidden /> That&apos;s right</button>
          <button className="answer justify-center text-xl" onClick={() => setAnswer("catch")}><Hand className="text-lamp" aria-hidden /> That&apos;s wrong!</button>
        </div>
      ) : (
        <div className={answer === "catch" ? "told" : "hint"} role="status">
          <p className="text-xl font-extrabold">{answer === "catch" ? "You caught me!" : "Got you! I mixed it up."}</p>
          <p className="story-text mt-1 text-lg" lang={lang}>
            <s className="text-muted">{kit.mixUp.wrongDetail}</s> → <span className="font-bold">{kit.mixUp.correctDetail}</span>
          </p>
        </div>
      )}
      <button className="btn btn-wide mt-auto" disabled={answer === null} onClick={onNext}>Quiz time</button>
    </section>
  );
}
