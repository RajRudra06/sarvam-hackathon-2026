"use client";

import { useState } from "react";
import { Hand, ThumbsUp } from "lucide-react";
import { HeroLine } from "./HeroLine";
import type { StepProps } from "./types";
import { useT } from "@/lib/i18n";

/** Spot the mix-up: the hero gets one detail wrong on purpose, and the child catches it. */
export function PlayStep({ kit, host, language, lang, voice, onTrace, onNext }: StepProps) {
  const t = useT();
  const [answer, setAnswer] = useState<"agree" | "catch" | null>(null);
  return (
    <section className="flex flex-1 flex-col gap-5" aria-label={t("play.label")}>
      <div>
        <h1 className="text-3xl font-extrabold">{t("play.title")}</h1>
        <p className="text-muted">{t.rich("play.listen", { name: <span lang={lang}>{host.name}</span> })}</p>
      </div>
      <HeroLine voice={voice} emoji={host.emoji} name={host.name} text={kit.mixUp.line} language={language} lang={lang} onTrace={onTrace} autoPlay mood={answer === "catch" ? "happy" : answer === "agree" ? "thinking" : "idle"} />
      {answer === null ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <button className="answer justify-center text-xl" onClick={() => setAnswer("agree")}><ThumbsUp className="text-mint" aria-hidden /> {t("play.right")}</button>
          <button className="answer justify-center text-xl" onClick={() => setAnswer("catch")}><Hand className="text-lamp-text" aria-hidden /> {t("play.wrong")}</button>
        </div>
      ) : (
        <div className={answer === "catch" ? "told" : "hint"} role="status">
          <p className="text-xl font-extrabold">{answer === "catch" ? t("play.caught") : t("play.gotYou")}</p>
          <p className="story-text mt-1 text-lg" lang={lang}>
            <s className="text-muted">{kit.mixUp.wrongDetail}</s> → <span className="font-bold">{kit.mixUp.correctDetail}</span>
          </p>
        </div>
      )}
      <div className="action-bar">
        <button className="btn btn-wide" disabled={answer === null} onClick={onNext}>{t("play.quiz")}</button>
      </div>
    </section>
  );
}
