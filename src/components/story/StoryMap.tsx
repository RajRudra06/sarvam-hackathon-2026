"use client";

import { motion } from "motion/react";
import { BookOpen, CircleQuestionMark, Hand, Mic, Sparkles } from "lucide-react";
import { useT, type MsgKey } from "@/lib/i18n";

/** The five steps, named as on the step pills, each with what happens in it. */
const ROWS = [
  { step: "story.steps.Meet", text: "map.Meet", Icon: Hand },
  { step: "story.steps.Story", text: "map.Story", Icon: BookOpen },
  { step: "story.steps.Play", text: "map.Play", Icon: Sparkles },
  { step: "story.steps.Quiz", text: "map.Quiz", Icon: CircleQuestionMark },
  { step: "story.steps.Teach", text: "map.Teach", Icon: Mic },
] as const satisfies readonly { step: MsgKey; text: MsgKey; Icon: unknown }[];

/**
 * How a story goes, before the first one (Checkpoint 3: a parent trying the app for the first time lost
 * track of where she was and what came next). Shown once per phone; a grown-up can open it again from the
 * Grown-ups area. The yellow button that starts the story is pinned like every step's main button.
 */
export function StoryMap({ onStart, startLabel }: { onStart: () => void; startLabel?: string }) {
  const t = useT();
  return (
    <section className="flex flex-1 flex-col gap-5" aria-labelledby="story-map-title" data-testid="story-map">
      <div className="space-y-2">
        <h1 id="story-map-title" className="text-3xl font-extrabold">{t("map.title")}</h1>
        <p className="flex items-center gap-2.5 font-bold"><span className="h-3.5 w-3.5 shrink-0 rounded-full bg-lamp" aria-hidden />{t("map.yellow")}</p>
      </div>
      <ol className="space-y-3">
        {ROWS.map(({ step, text, Icon }, i) => (
          <motion.li key={step} className="panel flex items-center gap-4 p-4" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }}>
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lamp text-on-lamp"><Icon size={24} strokeWidth={2.4} aria-hidden /></span>
            <span>
              <span className="block text-lg font-extrabold">{i + 1}. {t(step)}</span>
              <span className="block text-muted">{t(text)}</span>
            </span>
          </motion.li>
        ))}
      </ol>
      <div className="action-bar">
        <button className="btn btn-wide" onClick={onStart}>{startLabel ?? t("map.start")}</button>
      </div>
    </section>
  );
}
