"use client";

import { motion } from "motion/react";
import { Sticker } from "@/components/ui/Sticker";
import type { ShelfEntry } from "@/lib/client/shelf";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { useT } from "@/lib/i18n";

/** A small note over the story while its hero switches language; the story stays where it was underneath. */
export function Switching({ entry, language }: { entry: ShelfEntry; language: string }) {
  const t = useT();
  const host = entry.kit.characters.find((c) => c.name === entry.kit.host) ?? entry.kit.characters[0];
  const native = SPOKEN_LANGUAGES.find((l) => l.code === language)?.native ?? language;
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-scrim/40 p-6 backdrop-blur-[2px]">
      <motion.div
        role="status"
        data-testid="switching"
        className="panel flex max-w-sm flex-col items-center gap-3 p-6 text-center"
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <Sticker emoji={host.emoji} size={96} mood="thinking" />
        <p className="text-xl font-extrabold">{t("story.switching", { name: host.name, language: native })}</p>
      </motion.div>
    </div>
  );
}
