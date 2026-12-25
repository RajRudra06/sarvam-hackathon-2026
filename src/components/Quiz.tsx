"use client";

import { useState } from "react";
import type { QuizQuestion } from "@/lib/pagekit/schema";

type Level = "easy" | "tricky";

/** Questions for the chosen level; if the kit has too few at that level, the rest fill in. */
export function questionsFor(quiz: QuizQuestion[], level: Level): QuizQuestion[] {
  const chosen = quiz.filter((q) => q.level === level);
  return chosen.length >= 3 ? chosen : [...chosen, ...quiz.filter((q) => q.level !== level)].slice(0, Math.max(3, chosen.length));
}

export function Quiz({ quiz, hostName, hostEmoji, lang }: { quiz: QuizQuestion[]; hostName: string; hostEmoji: string; lang: string }) {
  const [level, setLevel] = useState<Level | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  if (!level) {
    return (
      <section className="card space-y-3" aria-label="Quiz">
        <p className="bubble"><span aria-hidden>{hostEmoji}</span> {hostName}: Shall I quiz you? Easy or tricky?</p>
        <div className="flex gap-2">
          <button className="btn" onClick={() => setLevel("easy")}>😊 Easy</button>
          <button className="btn btn-quiet" onClick={() => setLevel("tricky")}>🤔 Tricky</button>
        </div>
      </section>
    );
  }

  const questions = questionsFor(quiz, level);
  if (index >= questions.length) {
    return (
      <section className="card space-y-3 text-center" aria-label="Quiz">
        <p className="text-4xl" aria-hidden>{score === questions.length ? "🏆" : score > 0 ? "⭐" : "🌱"}</p>
        <p className="text-xl font-bold" data-testid="quiz-score">{score} / {questions.length}</p>
        <button className="btn" onClick={() => { setLevel(null); setIndex(0); setPicked(null); setScore(0); }}>Play again</button>
      </section>
    );
  }

  const question = questions[index];
  const answered = picked !== null;
  return (
    <section className="card space-y-3" aria-label="Quiz">
      <p className="text-sm opacity-60">Question {index + 1} of {questions.length}</p>
      <p className="text-lg font-semibold" lang={lang}>{question.question}</p>
      <div className="grid gap-2">
        {question.options.map((option, i) => {
          const state = !answered ? "" : i === question.answer ? "option-right" : i === picked ? "option-wrong" : "opacity-50";
          return (
            <button key={i} lang={lang} className={`option ${state}`} disabled={answered} onClick={() => { setPicked(i); if (i === question.answer) setScore((s) => s + 1); }}>
              {option}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="flex items-center justify-between">
          <p className="font-semibold" role="status">{picked === question.answer ? "🎉 Yes!" : "Almost! The green one is right."}</p>
          <button className="btn" onClick={() => { setIndex(index + 1); setPicked(null); }}>Next</button>
        </div>
      )}
    </section>
  );
}
