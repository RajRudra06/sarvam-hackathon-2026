"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Volume2 } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { HELLOS, playHello } from "./hellos";

/** The crow says hello in each language in turn; "Hear it" plays the one showing (and holds it there). */
export function GreetingCycle() {
  const [i, setI] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    if (speaking) return;
    const timer = setInterval(() => setI((n) => (n + 1) % HELLOS.length), 2600);
    return () => clearInterval(timer);
  }, [speaking]);
  const hello = HELLOS[i];
  const hear = () => {
    setSpeaking(true);
    playHello(hello.code, () => setSpeaking(false));
  };

  return (
    <div className="relative flex flex-col items-center">
      <div className="moon absolute -top-4 right-4 h-16 w-16 rounded-full bg-[#ffe9a8] shadow-[0_0_80px_30px_rgb(255_233_168/0.22)] sm:h-20 sm:w-20" aria-hidden />
      <div className="relative mt-24 w-full max-w-sm">
        <AnimatePresence mode="wait">
          <motion.p
            key={hello.code}
            lang={hello.lang}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="bubble min-h-[4.6rem] text-center text-2xl"
            aria-live="off"
          >
            {hello.text}
          </motion.p>
        </AnimatePresence>
        <div className="mt-2 flex items-center justify-center gap-3">
          <span className="text-sm font-semibold text-muted" lang={hello.lang}>{hello.name}</span>
          <button className="chip min-h-9 px-3 text-sm" onClick={hear} aria-label="Hear the crow say it">
            <Volume2 size={16} aria-hidden /> Hear it
          </button>
        </div>
      </div>
      <Sticker emoji="🐦‍⬛" size={260} mood={speaking ? "happy" : "idle"} label="The crow from The Thirsty Crow" className="-mt-1" />
    </div>
  );
}
