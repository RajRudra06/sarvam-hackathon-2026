"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Star } from "lucide-react";
import { questionsFor, type QuizLevel } from "@/lib/quiz";
import { heroLines } from "@/lib/hero-lines";
import { HeroLine } from "./HeroLine";
import type { StepProps } from "./types";
import { useT } from "@/lib/i18n";

/**
 * The quiz, one question per screen. A wrong answer gets an amber "try again" (never red), and the
 * second miss shows the right answer. The score is counted on first tries.
 */
export function QuizStep({ kit, host, language, lang, voice, older, onTrace, onNext, onScore }: StepProps & { onScore: (score: number, total: number) => void }) {
  const t = useT();
  const [level, setLevel] = useState<QuizLevel | null>(null);
  const [index, setIndex] = useState(0);
  const [tries, setTries] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const questions = level ? questionsFor(kit.quiz, level) : [];
  const question = questions[index];
  const right = question && tries.includes(question.answer);
  const revealed = question && (right || tries.length >= 2);

  if (!level) {
    return (
      <section className="flex flex-1 flex-col gap-5" aria-label={t("quiz.label")}>
        <h1 className="text-3xl font-extrabold">{t("quiz.title")}</h1>
        <HeroLine voice={voice} emoji={host.emoji} name={host.name} text={`${host.name}: ${heroLines(language).quiz}`} language={language} lang={lang} onTrace={onTrace} autoPlay />
        {/* Older readers see the tricky quiz first, lit up; the easy one is still there. */}
        <div className="grid gap-3 sm:grid-cols-2">
          {(older ? (["tricky", "easy"] as const) : (["easy", "tricky"] as const)).map((l) => (
            <button key={l} className={`answer justify-center text-2xl ${older && l === "tricky" ? "border-lamp" : ""}`} data-suggested={(older && l === "tricky") || undefined} onClick={() => setLevel(l)}>
              {l === "easy" ? t("quiz.easy") : t("quiz.tricky")}
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (!question) {
    const total = questions.length;
    return (
      <section className="flex flex-1 flex-col items-center gap-5 text-center" aria-label={t("quiz.label")}>
        <div className="flex gap-2" aria-hidden>
          {questions.map((_, i) => <Star key={i} size={48} className={i < score ? "fill-lamp text-lamp-text" : "text-surface-3"} />)}
        </div>
        <p className="text-4xl font-extrabold" data-testid="quiz-score">{score} / {total}</p>
        <p className="text-xl text-muted">{score === total ? t("quiz.allFirst") : score > 0 ? t("quiz.wellDone") : t("quiz.inTheEnd")}</p>
        <div className="action-bar">
          <button className="btn btn-wide mx-auto flex max-w-lg" onClick={onNext}>{t("quiz.teach")}</button>
        </div>
      </section>
    );
  }

  const pickOption = (i: number) => {
    if (revealed || tries.includes(i)) return;
    if (tries.length === 0 && i === question.answer) {
      setScore((s) => s + 1);
    }
    setTries([...tries, i]);
  };

  const next = () => {
    const last = index + 1 >= questions.length;
    if (last) onScore(score, questions.length);
    setIndex(index + 1);
    setTries([]);
  };

  return (
    <section className="flex flex-1 flex-col gap-4" aria-label={t("quiz.label")}>
      <p className="font-bold text-muted">{t("quiz.questionOf", { n: index + 1, total: questions.length })}</p>
      <AnimatePresence mode="wait">
        <motion.div key={question.id} className="flex flex-1 flex-col gap-4" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }}>
          {question.kind === "picture" && <p className="chip self-start" data-testid="look-at-picture">🖼️ {t("quiz.lookAtPicture")}</p>}
          <HeroLine voice={voice} emoji={host.emoji} name={host.name} text={question.question} language={language} lang={lang} onTrace={onTrace} autoPlay mood={right ? "happy" : tries.length ? "thinking" : "idle"} />
          <div className="grid gap-3">
            {question.options.map((option, i) => {
              const state = revealed ? (i === question.answer ? "right" : "dim") : tries.includes(i) ? "try" : undefined;
              return (
                <button key={i} lang={lang} className="answer story-text" data-state={state} disabled={revealed || tries.includes(i)} onClick={() => pickOption(i)}>
                  {state === "right" && <Check className="shrink-0 text-mint" strokeWidth={3} aria-hidden />}
                  {option}
                </button>
              );
            })}
          </div>
          <div role="status" className="min-h-[3.5rem]">
            {right && <p className="told text-lg font-bold">{tries.length === 1 ? t("quiz.yesFirst") : t("quiz.yesFound")}</p>}
            {!right && tries.length === 1 && <p className="hint text-lg font-bold">{t("quiz.almost")}</p>}
            {!right && tries.length >= 2 && <p className="hint text-lg font-bold">{t("quiz.answer")}</p>}
          </div>
          <div className="action-bar">
            <button className="btn btn-wide" disabled={!revealed} onClick={next}>{t("common.next")}</button>
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
