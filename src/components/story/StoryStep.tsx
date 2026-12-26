"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BookText, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { useSpeech } from "@/lib/client/useSpeech";
import { translatePage } from "@/lib/client/api";
import { htmlLang } from "@/lib/client/settings";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
/** Bulbul says at most this much in one request (MAX_TTS_CHARACTERS in src/lib/sarvam/tts.ts). */
const MAX_TTS_CHARACTERS = 2500;
import { ReadAlong } from "./ReadAlong";
import type { StepProps } from "./types";

/**
 * The story, in three short parts: the hero tells it (each sentence lights up as it is read), then
 * what happened, one card at a time, then the new words. While the hero tells it, a switch shows the
 * book's own words instead, translated word for word (Mayura / Sarvam Translate) and read aloud.
 */
export function StoryStep({ kit, host, language, lang, voice, pages, bookLanguage, onTrace, onNext }: StepProps) {
  const [part, setPart] = useState<"tell" | "events" | "words">("tell");
  const [card, setCard] = useState(0);
  const [english, setEnglish] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const telling = useSpeech(language, onTrace, voice);
  const line = useSpeech(language, onTrace, voice);
  const event = kit.events[card];

  // "Word for word": the page itself, in the child's language.
  const [mode, setMode] = useState<"hero" | "exact">("hero");
  const [exact, setExact] = useState<{ state: "idle" | "loading" | "error"; text?: string }>({ state: "idle" });
  const [showBook, setShowBook] = useState(false);
  const exactVoice = useSpeech(language, onTrace, voice);
  const pageText = pages.join("\n\n");
  const samePage = bookLanguage === language;
  const native = SPOKEN_LANGUAGES.find((l) => l.code === language)?.native ?? language;
  const loadExact = async () => {
    if (samePage) return setExact({ state: "idle", text: pageText });
    setExact({ state: "loading" });
    try {
      setExact({ state: "idle", text: await translatePage(pageText, bookLanguage, language, onTrace) });
    } catch {
      setExact({ state: "error" });
    }
  };
  const pick = (next: "hero" | "exact") => {
    telling.stop();
    exactVoice.stop();
    setMode(next);
    if (next === "exact" && exact.text === undefined && exact.state !== "loading") void loadExact();
  };
  const reader = mode === "hero" ? telling : exactVoice;
  const spoken = mode === "hero" ? kit.explanation : exact.text;

  const afterEvents = () => (kit.hardWords.length ? setPart("words") : onNext());

  return (
    <div className="flex flex-1 flex-col gap-5">
      <AnimatePresence mode="wait">
        {part === "tell" && (
          <motion.section key="tell" className="flex flex-1 flex-col gap-4" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} aria-label="The story">
            <div className="flex items-center gap-3">
              <Sticker emoji={host.emoji} size={76} mood={reader.state === "playing" ? "happy" : "idle"} label={host.name} />
              <h1 className="flex-1 text-2xl font-extrabold" lang={lang}>{host.name}</h1>
              {spoken && spoken.length <= MAX_TTS_CHARACTERS && (
                <SpeakButton state={reader.state} onClick={() => reader.toggle(spoken)} label={mode === "hero" ? `Listen to ${host.name}` : "Listen to the page"} />
              )}
            </div>
            <div role="radiogroup" aria-label="How to read it" className="grid grid-cols-2 gap-1 rounded-full border border-line bg-night-deep/60 p-1">
              {([["hero", <span key="h" lang={lang}>{host.name}</span>, " tells it"], ["exact", "Word for word", ""]] as const).map(([value, label, rest]) => (
                <button key={value} role="radio" aria-checked={mode === value} onClick={() => pick(value)}
                  className={`min-h-11 rounded-full px-3 text-base font-bold transition-colors ${mode === value ? "bg-lamp text-night" : "text-muted hover:text-ink"}`}>
                  {label}{rest}
                </button>
              ))}
            </div>

            {mode === "hero" && <ReadAlong text={kit.explanation} lang={lang} playing={telling.state === "playing"} progress={telling.progress} />}

            {mode === "exact" && (
              <div className="space-y-3">
                {exact.state === "loading" && (
                  <p className="panel flex items-center gap-3 p-5 text-lg font-bold" role="status"><Loader2 className="spin" aria-hidden /> Translating the page, word for word…</p>
                )}
                {exact.state === "error" && (
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="alert flex-1" role="alert">I couldn&apos;t translate the page just now.</p>
                    <button className="btn btn-small" onClick={() => void loadExact()}>Try again</button>
                  </div>
                )}
                {exact.text !== undefined && (
                  <>
                    <ReadAlong text={exact.text} lang={lang} playing={exactVoice.state === "playing"} progress={exactVoice.progress} testId="exact-text" />
                    <p className="flex items-start gap-2 text-sm text-muted">
                      <BookText size={18} className="mt-0.5 shrink-0" aria-hidden />
                      <span>{samePage ? "The page exactly as it is printed." : <>What the book says, word for word, in <span lang={lang}>{native}</span>.</>}
                        {!samePage && <> <button className="link" onClick={() => setShowBook(!showBook)} aria-expanded={showBook}>{showBook ? "Hide the book's words" : "Show the book's words"}</button></>}
                      </span>
                    </p>
                    {showBook && !samePage && (
                      <div className="panel story-text space-y-2 p-4 text-base text-muted" lang={bookLanguage === "indic" ? undefined : htmlLang(bookLanguage)} data-testid="book-text">
                        {pageText.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            <button className="btn btn-wide mt-auto" onClick={() => { reader.stop(); setPart("events"); }}>What happened?</button>
          </motion.section>
        )}

        {part === "events" && event && (
          <motion.section key={`event-${card}`} className="flex flex-1 flex-col gap-4" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} aria-label="What happened">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-extrabold">What happened</h1>
              <button className="link text-sm" onClick={() => setEnglish(!english)}>{english ? "Hide English" : "English for grown-ups"}</button>
            </div>
            <div className="panel flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
              <Sticker emoji={event.emoji} size={120} />
              <p className="story-text text-2xl font-bold" lang={lang}>{event.childText}</p>
              {english && <p className="text-muted">{event.text}</p>}
              <SpeakButton state={line.state} onClick={() => line.toggle(event.childText)} label="Listen" size="small" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <button className="icon-btn" onClick={() => { line.stop(); setCard(card - 1); }} disabled={card === 0} aria-label="Previous"><ChevronLeft size={24} /></button>
              <ol className="flex gap-1.5" aria-label={`Card ${card + 1} of ${kit.events.length}`}>
                {kit.events.map((e, i) => <li key={e.id} className={`h-2.5 rounded-full transition-all ${i === card ? "w-6 bg-lamp" : "w-2.5 bg-line"}`} />)}
              </ol>
              <button className="icon-btn" onClick={() => { line.stop(); setCard(card + 1); }} disabled={card === kit.events.length - 1} aria-label="Next card"><ChevronRight size={24} /></button>
            </div>
            <button className="btn btn-wide" onClick={() => { line.stop(); if (card < kit.events.length - 1) setCard(card + 1); else afterEvents(); }}>
              {card < kit.events.length - 1 ? "Next" : kit.hardWords.length ? "New words" : "Let's play"}
            </button>
          </motion.section>
        )}

        {part === "words" && (
          <motion.section key="words" className="flex flex-1 flex-col gap-4" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} aria-label="New words">
            <h1 className="text-2xl font-extrabold">New words</h1>
            <p className="text-muted">Tap a word to see what it means.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {kit.hardWords.map((w, i) => (
                <button key={i} onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className={`panel min-h-[5rem] p-4 text-left transition-colors ${open === i ? "border-lamp" : ""}`}>
                  <span className="block text-2xl font-extrabold">{w.word}</span>
                  {open === i && <span className="story-text mt-1 block text-lg text-muted" lang={lang}>{w.meaning}</span>}
                </button>
              ))}
            </div>
            <button className="btn btn-wide mt-auto" onClick={onNext}>Let&apos;s play</button>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
