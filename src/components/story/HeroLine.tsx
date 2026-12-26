"use client";

import { Sticker } from "@/components/ui/Sticker";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { useSpeech } from "@/lib/client/useSpeech";
import type { TraceEntry } from "@/lib/sarvam/client";
import { useEffect } from "react";
import { useT } from "@/lib/i18n";

/** The hero, small, saying one line in a bubble, with a button to hear it. */
export function HeroLine({ emoji, name, text, language, lang, voice = "female", mood = "idle", autoPlay = false, onTrace, testId }: {
  emoji: string;
  name: string;
  text: string;
  language: string;
  lang: string;
  voice?: "female" | "male";
  mood?: "idle" | "happy" | "thinking";
  autoPlay?: boolean;
  onTrace: (t: TraceEntry[]) => void;
  testId?: string;
}) {
  const t = useT();
  const speech = useSpeech(language, onTrace, voice);
  useEffect(() => {
    if (autoPlay) void speech.play(text);
    // Play once when the line first appears.
  }, [autoPlay, text]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex items-start gap-2.5 pb-3">
      <Sticker emoji={emoji} size={72} mood={mood} label={name} className="shrink-0" />
      <div className="relative min-w-0 flex-1">
        <p className="bubble story-text pb-6" lang={lang} data-testid={testId}>{text}</p>
        <div className="absolute -bottom-3 right-3">
          <SpeakButton state={speech.state} onClick={() => speech.toggle(text)} label={t("common.listenTo", { name })} size="small" />
        </div>
      </div>
    </div>
  );
}
