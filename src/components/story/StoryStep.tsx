"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BookOpen, BookText, ChevronLeft, ChevronRight, Lightbulb, Loader2, Mic, Sparkles } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { useSpeech } from "@/lib/client/useSpeech";
import { translatePage } from "@/lib/client/api";
import { htmlLang } from "@/lib/client/settings";
import { bookLines } from "@/lib/client/booklines";
import { splitSentences } from "@/lib/client/sentences";
import { repeatSentences } from "@/lib/repeat/match";
import { guessLanguage } from "@/lib/pagekit/language-check";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
/** Bulbul says at most this much in one request (MAX_TTS_CHARACTERS in src/lib/sarvam/tts.ts). */
const MAX_TTS_CHARACTERS = 2500;
import { ReadAlong } from "./ReadAlong";
import { RepeatAfterMe } from "./RepeatAfterMe";
import type { StepProps } from "./types";

export type HearMode = "tells" | "explains" | "exact" | "repeat";

/**
 * The story, in three short parts: the page itself, then what happened, one card at a time, then the
 * new words. There are four ways to hear the page:
 * - tells: the hero tells it as a story (each sentence lights up as it is read);
 * - explains: the hero says what it means and why things happen, and answers a curious child's questions;
 * - exact: the book's own words, translated word for word (Sarvam Translate) and read aloud;
 * - repeat: the book's sentences in the book's language; the hero reads one, the child says it back.
 */
export function StoryStep({ kit, host, language, lang, voice, pages, bookLanguage, onTrace, onNext }: StepProps) {
  const [part, setPart] = useState<"tell" | "events" | "words">("tell");
  const [card, setCard] = useState(0);
  const [english, setEnglish] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [asked, setAsked] = useState<number | null>(null);
  const telling = useSpeech(language, onTrace, voice);
  const explaining = useSpeech(language, onTrace, voice);
  const answer = useSpeech(language, onTrace, voice);
  const line = useSpeech(language, onTrace, voice);
  const event = kit.events[card];

  const [mode, setMode] = useState<HearMode>("tells");
  const [exact, setExact] = useState<{ state: "idle" | "loading" | "error"; text?: string }>({ state: "idle" });
  const [showBook, setShowBook] = useState(false);
  const exactVoice = useSpeech(language, onTrace, voice);
  const pageText = pages.join("\n\n");
  const samePage = bookLanguage === language;
  const native = SPOKEN_LANGUAGES.find((l) => l.code === language)?.native ?? language;
  // The book's own language, for "repeat after me" (a page scanned as "indic" is worked out from its letters).
  const bookSpoken = bookLanguage === "indic" ? guessLanguage(pageText, language) : bookLanguage;
  const sentences = useMemo(() => repeatSentences(pages, splitSentences), [pages]);
  const lines = useMemo(() => bookLines(kit.events, pages), [kit.events, pages]);
  const meaning = kit.meaning ?? kit.explanation;

  const loadExact = async () => {
    if (samePage) return setExact({ state: "idle", text: pageText });
    setExact({ state: "loading" });
    try {
      setExact({ state: "idle", text: await translatePage(pageText, bookLanguage, language, onTrace) });
    } catch {
      setExact({ state: "error" });
    }
  };
  const quiet = () => {
    telling.stop();
    explaining.stop();
    answer.stop();
    exactVoice.stop();
  };
  const pick = (next: HearMode) => {
    quiet();
    setMode(next);
    if (next === "exact" && exact.text === undefined && exact.state !== "loading") void loadExact();
  };
  const reader = mode === "tells" ? telling : mode === "explains" ? explaining : exactVoice;
  const spoken = mode === "tells" ? kit.explanation : mode === "explains" ? meaning : mode === "exact" ? exact.text : undefined;
  const modes: { value: HearMode; icon: typeof BookOpen; label: React.ReactNode; name: string }[] = [
    { value: "tells", icon: BookOpen, name: `${host.name} tells the story`, label: <><span lang={lang}>{host.name}</span> tells the story</> },
    { value: "explains", icon: Lightbulb, name: `${host.name} explains the page`, label: <><span lang={lang}>{host.name}</span> explains the page</> },
    { value: "exact", icon: BookText, name: "Word for word", label: "Word for word" },
    ...(sentences.length ? [{ value: "repeat" as const, icon: Mic, name: "Repeat after me", label: "Repeat after me" }] : []),
  ];

  const afterEvents = () => (kit.hardWords.length ? setPart("words") : onNext());

  return (
    <div className="flex flex-1 flex-col gap-5">
      <AnimatePresence mode="wait">
        {part === "tell" && (
          <motion.section key="tell" className="flex flex-1 flex-col gap-4" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} aria-label="The story">
            <div className="flex items-center gap-3">
              <Sticker emoji={host.emoji} size={76} mood={reader.state === "playing" || answer.state === "playing" ? "happy" : "idle"} label={host.name} />
              <h1 className="flex-1 text-2xl font-extrabold" lang={lang}>{host.name}</h1>
              {spoken && spoken.length <= MAX_TTS_CHARACTERS && (
                <SpeakButton state={reader.state} onClick={() => { answer.stop(); reader.toggle(spoken); }} label={mode === "exact" ? "Listen to the page" : `Listen to ${host.name}`} />
              )}
            </div>
            <div role="radiogroup" aria-label="How to hear it" className="grid grid-cols-2 gap-2">
              {modes.map(({ value, icon: Icon, label, name }) => (
                <button key={value} role="radio" aria-checked={mode === value} aria-label={name} onClick={() => pick(value)}
                  className={`flex min-h-14 items-center gap-2 rounded-2xl border-2 px-3 py-2 text-left text-sm font-bold leading-tight transition-colors sm:text-base ${mode === value ? "border-lamp bg-lamp text-night" : "border-line bg-night-deep/60 text-muted hover:text-ink"}`}>
                  <Icon size={20} className="shrink-0" aria-hidden />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {mode === "tells" && <ReadAlong text={kit.explanation} lang={lang} playing={telling.state === "playing"} progress={telling.progress} />}

            {mode === "explains" && (
              <div className="space-y-4">
                <ReadAlong text={meaning} lang={lang} playing={explaining.state === "playing"} progress={explaining.progress} testId="meaning-text" />
                {!!kit.wonder?.length && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-2 font-bold text-muted"><Sparkles size={18} className="text-lamp" aria-hidden /> Ask <span lang={lang}>{host.name}</span></p>
                    <ul className="space-y-2">
                      {kit.wonder.map((w, i) => (
                        <li key={i}>
                          <button className={`panel w-full p-4 text-left transition-colors ${asked === i ? "border-lamp" : ""}`} aria-expanded={asked === i}
                            onClick={() => { reader.stop(); if (asked === i) { answer.stop(); setAsked(null); } else { setAsked(i); answer.play(w.a); } }}>
                            <span className="story-text block text-lg font-bold" lang={lang}>{w.q}</span>
                            {asked === i && <span className="story-text mt-2 flex items-start gap-2 text-lg text-muted" lang={lang} data-testid="wonder-answer"><span aria-hidden>{host.emoji}</span> {w.a}</span>}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {mode === "repeat" && (
              <RepeatAfterMe sentences={sentences} language={bookSpoken} lang={htmlLang(bookSpoken)} voice={voice} hostName={host.name} onTrace={onTrace}
                onDone={() => setPart("events")} />
            )}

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
            {mode !== "repeat" && <button className="btn btn-wide mt-auto" onClick={() => { quiet(); setPart("events"); }}>What happened?</button>}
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
              {(mode === "exact" || mode === "repeat") && lines[event.id] && (
                <p className="max-w-prose text-base text-muted" data-testid="book-line">
                  <span className="block text-xs font-bold uppercase tracking-wide text-faint">In the book</span>
                  <span lang={bookLanguage === "indic" ? undefined : htmlLang(bookLanguage)}>{lines[event.id]}</span>
                </p>
              )}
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
