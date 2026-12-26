"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";

/**
 * The waits, made visible. Reading: the photo with a lamp-yellow scan line sweeping over it.
 * Writing: a mystery hero behind a "?", who appears on the next screen.
 */
export function Working({ stage, photo, seconds }: { stage: "read" | "write"; photo?: string; seconds: number }) {
  const t = useT();
  const lines = (stage === "read" ? (["working.read1", "working.read2", "working.read3"] as const) : (["working.write1", "working.write2", "working.write3"] as const)).map((k) => t(k));
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, lines.length - 1)), 2400);
    return () => clearInterval(t);
  }, [lines.length]);

  return (
    <main className="mx-auto flex min-h-[80dvh] max-w-xl flex-col items-center justify-center gap-8 px-5 py-10 text-center" role="status" aria-live="polite">
      {stage === "read" && photo ? (
        <div className="relative h-80 w-60 overflow-hidden rounded-3xl border-2 border-line bg-night-deep shadow-[0_20px_60px_rgb(0_0_0/0.4)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt={t("working.yourPage")} className="h-full w-full object-cover opacity-80" />
          <motion.span
            className="absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-lamp/50 to-transparent"
            animate={{ top: ["-15%", "95%", "-15%"] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            aria-hidden
          />
        </div>
      ) : (
        <div className="relative grid h-56 w-56 place-items-center">
          <motion.span className="absolute inset-0 rounded-full bg-lamp/15 blur-2xl" animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 2, repeat: Infinity }} aria-hidden />
          <motion.span
            className="relative grid h-40 w-40 place-items-center rounded-full border-4 border-dashed border-lamp/70 text-7xl font-extrabold text-lamp-text"
            animate={{ rotate: [0, -6, 6, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            aria-hidden
          >
            ?
          </motion.span>
          {[0, 1, 2].map((k) => (
            <motion.span key={k} className="absolute h-2.5 w-2.5 rounded-full bg-lamp" style={{ left: `${20 + k * 30}%`, top: `${10 + (k % 2) * 70}%` }} animate={{ opacity: [0, 1, 0], scale: [0.5, 1.2, 0.5] }} transition={{ duration: 1.8, repeat: Infinity, delay: k * 0.5 }} aria-hidden />
          ))}
        </div>
      )}
      <div className="min-h-[5rem]">
        <AnimatePresence mode="wait">
          <motion.p key={i} className="text-3xl font-extrabold" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            {lines[i]}
          </motion.p>
        </AnimatePresence>
        <p className="mt-1 text-faint">{seconds} s</p>
      </div>
    </main>
  );
}
