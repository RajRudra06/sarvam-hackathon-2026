"use client";

import { useState } from "react";
import type { PageKit } from "@/lib/pagekit/schema";
import type { TraceEntry } from "@/lib/sarvam/client";
import { ListenButton } from "./ListenButton";
import { TeachBack } from "./TeachBack";
import { Quiz } from "./Quiz";

/** Everything the page kit gives one reading session, in the order a child meets it. */
/** `language` is the child's language code (for the voice); `lang` its HTML form (for fonts). */
export function KitView({ kit, language, lang, onTrace }: { kit: PageKit; language: string; lang: string; onTrace: (trace: TraceEntry[]) => void }) {
  const host = kit.characters.find((c) => c.name === kit.host) ?? kit.characters[0];
  const [showEnglish, setShowEnglish] = useState(false);
  const [openWord, setOpenWord] = useState<number | null>(null);
  const [mixUpAnswer, setMixUpAnswer] = useState<"agree" | "catch" | null>(null);

  return (
    <div className="space-y-4">
      <section className="card space-y-3" aria-label="Host">
        <div className="flex items-center gap-3">
          <span className="text-5xl" aria-hidden>{host.emoji}</span>
          <div>
            <p className="text-sm opacity-60">{kit.title}</p>
            <h2 className="text-2xl font-bold" lang={lang}>{host.name}</h2>
          </div>
        </div>
        <p className="bubble text-lg" lang={lang} data-testid="greeting">{kit.greeting}</p>
        <p className="leading-relaxed" lang={lang}>{kit.explanation}</p>
        <ListenButton text={`${kit.greeting} ${kit.explanation}`} language={language} label={`Listen to ${host.name}`} onTrace={onTrace} />
      </section>

      <section className="card space-y-3" aria-label="What happened">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">What happened</h3>
          <button className="link text-sm" onClick={() => setShowEnglish(!showEnglish)}>{showEnglish ? "Hide English" : "Show English (for parents)"}</button>
        </div>
        <ol className="space-y-2">
          {kit.events.map((e) => (
            <li key={e.id} className="flex gap-3 rounded-xl bg-white/70 p-3">
              <span className="text-2xl" aria-hidden>{e.emoji}</span>
              <div className="flex-1">
                <p lang={lang}>{e.childText}</p>
                {showEnglish && <p className="mt-1 text-sm opacity-60">{e.text}</p>}
              </div>
              <ListenButton text={e.childText} language={language} onTrace={onTrace} />
            </li>
          ))}
        </ol>
      </section>

      {kit.hardWords.length > 0 && (
        <section className="card space-y-3" aria-label="New words">
          <h3 className="text-lg font-bold">New words</h3>
          <div className="flex flex-wrap gap-2">
            {kit.hardWords.map((w, i) => (
              <button key={i} className={`chip ${openWord === i ? "chip-open" : ""}`} onClick={() => setOpenWord(openWord === i ? null : i)} aria-expanded={openWord === i}>
                {w.word}
                {openWord === i && <span className="block text-sm font-normal" lang={lang}>{w.meaning}</span>}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="card space-y-3" aria-label="Spot the mix-up">
        <h3 className="text-lg font-bold">Spot the mix-up</h3>
        <div className="flex items-start gap-2">
          <p className="bubble flex-1" lang={lang}><span aria-hidden>{host.emoji}</span> {kit.mixUp.line}</p>
          <ListenButton text={kit.mixUp.line} language={language} onTrace={onTrace} />
        </div>
        {mixUpAnswer === null ? (
          <div className="flex gap-2">
            <button className="btn btn-quiet" onClick={() => setMixUpAnswer("agree")}>👍 That&apos;s right</button>
            <button className="btn" onClick={() => setMixUpAnswer("catch")}>✋ That&apos;s wrong!</button>
          </div>
        ) : (
          <p className="font-semibold" role="status" lang={lang}>
            {mixUpAnswer === "catch" ? "🕵️ You caught me! " : "😄 Got you! I mixed it up. "}
            <s className="opacity-60">{kit.mixUp.wrongDetail}</s> → {kit.mixUp.correctDetail}
          </p>
        )}
      </section>

      <Quiz quiz={kit.quiz} hostName={host.name} hostEmoji={host.emoji} language={language} lang={lang} onTrace={onTrace} />

      <TeachBack hostEmoji={host.emoji} events={kit.events} language={language} lang={lang} onTrace={onTrace} />

      <div className="flex items-start gap-2">
        <p className="bubble flex-1" lang={lang}><span aria-hidden>📖</span> {kit.nextHook}</p>
        <ListenButton text={kit.nextHook} language={language} onTrace={onTrace} />
      </div>
    </div>
  );
}
