"use client";

import { useEffect, useMemo } from "react";
import { motion } from "motion/react";
import { Scene } from "@/components/scene/Scene";
import { storyScenes } from "@/lib/scene/story";
import type { Scene as SceneSpec } from "@/lib/scene/spec";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { useSpeech } from "@/lib/client/useSpeech";
import type { StepProps } from "./types";
import { useT } from "@/lib/i18n";

/**
 * The hero appears in their own story's world: the place, time and weather where the story starts (its
 * first card's scene, without the things in it, which are for the story), the hero alone in the middle,
 * talking while the hello plays. Then their name, and the hello in the child's language, spoken straight away.
 */
export function MeetStep({ kit, host, language, lang, voice, onTrace, onNext }: StepProps) {
  const t = useT();
  const speech = useSpeech(language, onTrace, voice);
  useEffect(() => {
    void speech.play(kit.greeting);
  }, [kit.greeting]); // eslint-disable-line react-hooks/exhaustive-deps

  const first = useMemo(() => storyScenes(kit)[0], [kit]);
  const talking = speech.state === "playing";
  const opening = useMemo<SceneSpec>(
    () => ({ ...first, mood: "calm", props: [], cast: [{ name: host.name, action: talking ? "talk" : "happy", at: "center" }] }),
    [first, host.name, talking],
  );

  return (
    <div className="flex flex-1 flex-col items-center gap-5 text-center">
      {/* The scene is 5:3. On a short laptop screen it is narrowed (it scales as one), so the hero's name and
          greeting still show above the yellow button without scrolling (Rudra, 29 Dec). */}
      <motion.div className="panel w-full max-w-lg overflow-hidden" style={{ maxWidth: "min(32rem, max(15rem, calc((100dvh - 28rem) * 5 / 3)))" }} data-testid="meet-scene" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 }}>
        <Scene scene={opening} seed={`${kit.title}|meet`} characters={kit.characters} castSize={0.4} label={host.name} />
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
