"use client";

import { useEffect } from "react";
import { motion } from "motion/react";
import { Sticker } from "@/components/ui/Sticker";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { useSpeech } from "@/lib/client/useSpeech";
import type { StepProps } from "./types";
import { useT } from "@/lib/i18n";

/** The hero appears: a pop, their name, and a hello in the child's language, spoken straight away. */
export function MeetStep({ kit, host, language, lang, voice, onTrace, onNext }: StepProps) {
  const t = useT();
  const speech = useSpeech(language, onTrace, voice);
  useEffect(() => {
    void speech.play(kit.greeting);
  }, [kit.greeting]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-1 flex-col items-center gap-5 text-center">
      <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }}>
        <Sticker emoji={host.emoji} size={210} mood={speech.state === "playing" ? "happy" : "idle"} label={host.name} />
      </motion.div>
      <div>
        <h1 className="text-4xl font-extrabold" lang={lang}>{host.name}</h1>
        <p className="text-muted">{kit.title}</p>
      </div>
      <p className="bubble story-text w-full max-w-lg text-left text-xl" lang={lang} data-testid="greeting">{kit.greeting}</p>
      <SpeakButton state={speech.state} onClick={() => speech.toggle(kit.greeting)} label={t("common.listenTo", { name: host.name })} />
      <div className="action-bar">
        <button className="btn btn-wide mx-auto flex max-w-lg" onClick={onNext}>{t("meet.tellMe")}</button>
      </div>
    </div>
  );
}
