"use client";

import { useEffect, useState } from "react";
import { markTried } from "@/lib/demo/tour";
import { isOlderReader } from "@/lib/age";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, Languages, X } from "lucide-react";
import { StepStrip } from "@/components/ui/StepStrip";
import type { ShelfEntry } from "@/lib/client/shelf";
import type { TraceEntry } from "@/lib/sarvam/client";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";
import { MeetStep } from "./MeetStep";
import { StoryStep } from "./StoryStep";
import { PlayStep } from "./PlayStep";
import { QuizStep } from "./QuizStep";
import { TeachStep } from "./TeachStep";
import { DoneStep } from "./DoneStep";
import { WaitHint } from "./WaitHint";
import { StoryMap } from "./StoryMap";
import { markStoryMapSeen, storyMapSeen } from "@/lib/client/story-map";
import { useWaitHint } from "@/lib/client/wait-hint";
import { useT, type MsgKey } from "@/lib/i18n";

const STEPS = ["Meet", "Story", "Play", "Quiz", "Teach"];

/** One story session, one step per screen, with the step strip and the language always at hand. */
export function StoryFlow({ entry, childName, childAge, startAt, onTrace, onUpdate, onExit, onNextPage, onLanguage }: {
  entry: ShelfEntry;
  /** Open on this step (the demo checklist's "Try it"), else the first. */
  startAt?: number;
  childName: string;
  childAge?: number;
  onTrace: (t: TraceEntry[]) => void;
  onUpdate: (e: ShelfEntry) => void;
  onExit: () => void;
  onNextPage: () => void;
  onLanguage: () => void;
}) {
  const t = useT();
  // Older readers start at the telling; the hello stays one tap back on the step bar.
  const older = isOlderReader(childAge);
  const first = startAt ?? (older ? 1 : 0);
  const [step, setStep] = useState(first);
  // The furthest step reached: the step bar lets the child go back, and forward again up to here.
  const [furthest, setFurthest] = useState(first);
  // The demo checklist ticks the story's parts as they are reached.
  useEffect(() => {
    if (step === 1) markTried("hear");
    if (step === 2) markTried("mixup");
  }, [step]);
  const go = (next: number) => {
    setStep(next);
    setFurthest((f) => Math.max(f, Math.min(next, STEPS.length - 1)));
  };
  const { kit, language } = entry;
  const host = kit.characters.find((c) => c.name === kit.host) ?? kit.characters[0];
  const lang = htmlLang(language);
  const voice = host.gender === "male" ? ("male" as const) : ("female" as const);
  const props = { kit, host, language, lang, voice, childName, older, pages: entry.pages, bookLanguage: entry.bookLanguage, onTrace, onNext: () => go(step + 1) };
  const native = SPOKEN_LANGUAGES.find((l) => l.code === language)?.native ?? language;
  // A family that waits on a step hears what to do next, and the yellow button glows (not on "Done").
  // Before the very first story on this phone: the five steps, once.
  const [mapOpen, setMapOpen] = useState(() => !storyMapSeen());
  const waiting = useWaitHint(language, step < STEPS.length && !mapOpen);

  return (
    // Phones: the step fills the screen. Large screens: a storybook card, centred on the sky.
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-5 px-5 py-5 lg:max-w-3xl lg:justify-center lg:py-8" data-step={STEPS[step] ?? "Done"} data-waiting={waiting || undefined}>
      <div className="story-card flex flex-1 flex-col gap-5 lg:flex-none lg:min-h-[44rem] lg:rounded-[2rem] lg:border lg:border-line lg:bg-night-deep/45 lg:p-8 lg:shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)] lg:backdrop-blur-sm">
      {/* Phones: the buttons on one row, then where we are and the pills across the whole width under them.
          Wider screens: all on one row, the pills between the buttons. */}
      <header className={`grid grid-cols-[auto_auto_1fr_auto] items-center gap-x-3 gap-y-1 ${step < STEPS.length ? "sm:items-end" : ""}`}>
        <button className="icon-btn col-start-1 row-start-1" onClick={onExit} aria-label={t("story.close")}><X size={22} strokeWidth={2.6} /></button>
        {step > 0 && <button className="icon-btn col-start-2 row-start-1" onClick={() => go(Math.min(step, STEPS.length) - 1)} aria-label={t("common.back")}><ChevronLeft size={24} strokeWidth={2.6} /></button>}
        <StepStrip steps={STEPS.map((s) => t(`story.steps.${s}` as MsgKey))} current={Math.min(step, STEPS.length - 1)} furthest={furthest} onPick={go} named={step < STEPS.length}
          className="col-span-4 row-start-2 sm:col-span-1 sm:col-start-3 sm:row-start-1" />
        <button className="chip col-start-4 row-start-1 justify-self-end" onClick={onLanguage} aria-label={t("common.languageChange", { language: native })}><Languages size={18} aria-hidden /> <span lang={lang}>{native}</span></button>
      </header>

      {mapOpen ? (
        <StoryMap onStart={() => { markStoryMapSeen(); setMapOpen(false); }} />
      ) : (
      <AnimatePresence mode="wait">
        {/* A new language remakes the step (fresh text and voices) but keeps the child on it. */}
        <motion.div key={`${step}-${language}`} className="flex flex-1 flex-col" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}>
          {step === 0 && <MeetStep {...props} />}
          {step === 1 && <StoryStep {...props} />}
          {step === 2 && <PlayStep {...props} />}
          {step === 3 && <QuizStep {...props} onScore={(score, total) => { markTried("quiz"); onUpdate({ ...entry, quiz: { score, total } }); }} />}
          {step === 4 && <TeachStep {...props} onResult={(taught) => { markTried("teach"); onUpdate({ ...entry, taught: { ...taught, at: Date.now() } }); }} />}
          {step >= 5 && <DoneStep {...props} onNext={onNextPage} onShelf={onExit} taught={entry.taught} quiz={entry.quiz} />}
        </motion.div>
      </AnimatePresence>
      )}
      </div>
      <WaitHint show={waiting} />
    </main>
  );
}
