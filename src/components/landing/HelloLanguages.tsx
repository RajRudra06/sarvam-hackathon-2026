"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Volume2 } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { HELLOS, playHello, type Hello } from "./hellos";

/** Eleven language chips: tapping one makes the crow say hello in it, in that language's Bulbul voice. */
export function HelloLanguages() {
  const [picked, setPicked] = useState<Hello>(HELLOS[0]);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const tap = (hello: Hello) => {
    setPicked(hello);
    setSpeaking(hello.code);
    playHello(hello.code, () => setSpeaking((now) => (now === hello.code ? null : now)));
  };

  return (
    <div className="grid items-center gap-10 md:grid-cols-[0.8fr_1.2fr]">
      <div className="flex flex-col items-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={picked.code}
            lang={picked.lang}
            data-testid="hello-text"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="bubble min-h-[4.6rem] w-full max-w-sm text-center text-2xl"
          >
            {picked.text}
          </motion.p>
        </AnimatePresence>
        <Sticker emoji="🐦‍⬛" size={170} mood={speaking ? "happy" : "idle"} className="mt-1" />
      </div>
      <div>
        <ul className="flex flex-wrap gap-3" aria-label="Tap a language to hear the crow">
          {HELLOS.map((h) => (
            <li key={h.code}>
              <button className="chip min-h-12 px-4 text-xl" aria-pressed={picked.code === h.code} onClick={() => tap(h)}>
                <Volume2 size={18} className={speaking === h.code ? "animate-pulse" : "opacity-60"} aria-hidden />
                <span lang={h.lang}>{h.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-muted">
          Each hero speaks in a female or male voice to match who they are, and the app&apos;s own buttons
          and hints come in your language too.
        </p>
      </div>
    </div>
  );
}
