"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { useSpeech } from "@/lib/client/useSpeech";
import { sentenceAt, splitSentences } from "@/lib/client/sentences";
import type { StepProps } from "./types";

/**
 * The story, in three short parts: the hero tells it (each sentence lights up as it is read), then
 * what happened, one card at a time, then the new words.
 */
export function StoryStep({ kit, host, language, lang, onTrace, onNext }: StepProps) {
  const [part, setPart] = useState<"tell" | "events" | "words">("tell");
  const [card, setCard] = useState(0);
  const [english, setEnglish] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const telling = useSpeech(language, onTrace);
  const line = useSpeech(language, onTrace);
  const sentences = useMemo(() => splitSentences(kit.explanation), [kit.explanation]);
  const reading = telling.state === "playing" ? sentenceAt(sentences, telling.progress) : -1;
  const event = kit.events[card];

  const afterEvents = () => (kit.hardWords.length ? setPart("words") : onNext());

  return (
    <div className="flex flex-1 flex-col gap-5">
      <AnimatePresence mode="wait">
        {part === "tell" && (
          <motion.section key="tell" className="flex flex-1 flex-col gap-4" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} aria-label="The story">
            <div className="flex items-center gap-3">
              <Sticker emoji={host.emoji} size={76} mood={telling.state === "playing" ? "happy" : "idle"} label={host.name} />
              <h1 className="flex-1 text-2xl font-extrabold" lang={lang}>{host.name}</h1>
              <SpeakButton state={telling.state} onClick={() => telling.toggle(kit.explanation)} label={`Listen to ${host.name}`} />
            </div>
            <div className="panel story-text p-5 text-xl sm:p-6" lang={lang}>
              {sentences.map((s, i) => (
                <span key={i} className={`rounded-lg transition-colors duration-200 ${reading === i ? "bg-lamp/25 text-ink" : reading >= 0 ? "text-muted" : ""}`}>{s} </span>
              ))}
            </div>
            <button className="btn btn-wide mt-auto" onClick={() => { telling.stop(); setPart("events"); }}>What happened?</button>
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
