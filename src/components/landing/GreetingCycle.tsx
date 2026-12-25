"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Sticker } from "@/components/ui/Sticker";

/** The crow says hello in each language in turn: the landing page's one moving moment. */
const HELLOS: { lang: string; name: string; text: string }[] = [
  { lang: "mr", name: "मराठी", text: "नमस्कार मित्रा! मी कावळा." },
  { lang: "ta", name: "தமிழ்", text: "வணக்கம் நண்பா! நான் காகம்." },
  { lang: "hi", name: "हिन्दी", text: "नमस्ते दोस्त! मैं कौआ हूँ।" },
  { lang: "bn", name: "বাংলা", text: "নমস্কার বন্ধু! আমি কাক।" },
  { lang: "te", name: "తెలుగు", text: "నమస్తే మిత్రమా! నేను కాకిని." },
  { lang: "kn", name: "ಕನ್ನಡ", text: "ನಮಸ್ಕಾರ ಗೆಳೆಯ! ನಾನು ಕಾಗೆ." },
  { lang: "ml", name: "മലയാളം", text: "നമസ്കാരം കൂട്ടുകാരാ! ഞാൻ കാക്കയാണ്." },
  { lang: "gu", name: "ગુજરાતી", text: "નમસ્તે મિત્ર! હું કાગડો છું." },
  { lang: "pa", name: "ਪੰਜਾਬੀ", text: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਦੋਸਤ! ਮੈਂ ਕਾਂ ਹਾਂ।" },
  { lang: "or", name: "ଓଡ଼ିଆ", text: "ନମସ୍କାର ବନ୍ଧୁ! ମୁଁ କାଉ।" },
  { lang: "en", name: "English", text: "Hello friend! I'm the crow." },
];

export function GreetingCycle() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setI((n) => (n + 1) % HELLOS.length), 2600);
    return () => clearInterval(timer);
  }, []);
  const hello = HELLOS[i];

  return (
    <div className="relative flex flex-col items-center">
      <div className="absolute -top-4 right-4 h-16 w-16 rounded-full bg-[#ffe9a8] shadow-[0_0_80px_30px_rgb(255_233_168/0.22)] sm:h-20 sm:w-20" aria-hidden />
      <div className="relative mt-24 w-full max-w-sm">
        <AnimatePresence mode="wait">
          <motion.p
            key={hello.lang}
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
        <p className="mt-2 text-center text-sm font-semibold text-muted">{hello.name}</p>
      </div>
      <Sticker emoji="🐦‍⬛" size={260} label="The crow from The Thirsty Crow" className="-mt-1" />
    </div>
  );
}
