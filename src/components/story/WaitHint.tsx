"use client";

import { AnimatePresence, motion } from "motion/react";
import { useT } from "@/lib/i18n";

/**
 * The words of the wait hint (src/lib/client/wait-hint.ts), in the app's language, while it plays in the
 * story's language: a small bubble just above the pinned yellow button.
 */
export function WaitHint({ show }: { show: boolean }) {
  const t = useT();
  return (
    <AnimatePresence>
      {show && (
        <motion.p
          role="status"
          data-testid="wait-hint"
          className="pointer-events-none fixed inset-x-0 bottom-28 z-30 mx-auto flex w-fit max-w-[90%] items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2 text-center font-bold shadow-lg lg:bottom-8"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
        >
          <span className="h-3 w-3 shrink-0 rounded-full bg-lamp" aria-hidden />
          {t("story.hint")}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
