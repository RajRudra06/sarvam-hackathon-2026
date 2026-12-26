"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { BookOpen, BookText, Check, Hand, Lightbulb, Mic, ThumbsUp } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";

const CROW = "🐦‍⬛";
/** Every mock plays when it scrolls into view, and again if the reader scrolls back to it. */
const inView = { initial: "hidden", whileInView: "shown", viewport: { amount: 0.6 } } as const;

/** 1. A phone over the page, with a lamp-yellow line reading it. */
function SnapMock() {
  return (
    <motion.div {...inView} className="relative mx-auto h-48 w-36 overflow-hidden rounded-[1.4rem] border-4 border-surface-3 bg-[#f6f0df] p-4">
      {[90, 70, 85, 60, 80, 75, 50].map((w, i) => <span key={i} className="mb-2.5 block h-2 rounded-full bg-[#c9c2ad]" style={{ width: `${w}%` }} />)}
      <motion.span className="absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-lamp/70 to-transparent"
        variants={{ hidden: { top: "-20%" }, shown: { top: ["-20%", "100%"], transition: { duration: 1.6, ease: "easeInOut" } } }} aria-hidden />
      {["left-2 top-2 border-l-4 border-t-4 rounded-tl-lg", "right-2 top-2 border-r-4 border-t-4 rounded-tr-lg", "bottom-2 left-2 border-b-4 border-l-4 rounded-bl-lg", "bottom-2 right-2 border-b-4 border-r-4 rounded-br-lg"].map((c) => (
        <span key={c} className={`absolute h-5 w-5 border-lamp ${c}`} aria-hidden />
      ))}
    </motion.div>
  );
}

/** 2. The hero pops out and says hello in the child's language. */
function MeetMock() {
  return (
    <motion.div {...inView} className="flex flex-col items-center gap-2">
      <motion.p lang="hi" className="bubble text-lg" variants={{ hidden: { opacity: 0, y: 8 }, shown: { opacity: 1, y: 0, transition: { delay: 0.5 } } }}>नमस्ते दोस्त! मैं कौआ हूँ।</motion.p>
      <motion.div variants={{ hidden: { scale: 0, rotate: -20 }, shown: { scale: 1, rotate: 0, transition: { type: "spring", stiffness: 260, damping: 13 } } }}>
        <Sticker emoji={CROW} size={110} />
      </motion.div>
    </motion.div>
  );
}

/**
 * Counts 0, 1, 2… at the given times (ms) once the element is in view, and back to 0 when it leaves.
 * Colours then come from classes, so the mocks follow the morning or night sky.
 */
function useStages(times: number[]) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.6 });
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (!seen) {
      setStage(0);
      return;
    }
    const timers = times.map((ms, i) => setTimeout(() => setStage(i + 1), ms));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- each mock passes fixed times
  }, [seen]);
  return [ref, stage] as const;
}

/** 3. Four ways to hear it, lighting up one after another. */
function HearMock() {
  const modes = [[BookOpen, "Tells the story"], [Lightbulb, "Explains the page"], [BookText, "Word for word"], [Mic, "Repeat after me"]] as const;
  const [ref, stage] = useStages([200, 750, 1300, 1850]);
  return (
    <div ref={ref} className="grid grid-cols-2 gap-2">
      {modes.map(([Icon, label], i) => (
        <span key={label} className={`flex min-h-14 items-center gap-2 rounded-2xl border-2 px-3 py-2 text-sm font-bold transition-colors duration-300 ${stage - 1 === i ? "border-lamp bg-lamp text-on-lamp" : "border-line bg-night-deep/60 text-muted"}`}>
          <Icon size={18} className="shrink-0" aria-hidden /> {label}
        </span>
      ))}
    </div>
  );
}

/** 4. The hero gets one detail wrong on purpose; the child catches it. */
function PlayMock() {
  const [ref, stage] = useStages([800, 1300]);
  return (
    <div ref={ref} className="space-y-3">
      <p className="bubble text-lg">So I threw the stones at a lion, right?</p>
      <div className="grid grid-cols-2 gap-2">
        <span className="answer min-h-0 justify-center py-3 text-base"><ThumbsUp size={18} className="text-mint" aria-hidden /> That&apos;s right</span>
        <span className={`answer min-h-0 justify-center py-3 text-base transition-colors duration-300 ${stage >= 1 ? "border-lamp" : ""}`}>
          <Hand size={18} className="text-lamp-text" aria-hidden /> That&apos;s wrong!
        </span>
      </div>
      <p className={`told font-bold transition-opacity duration-500 ${stage >= 2 ? "opacity-100" : "opacity-0"}`}>You caught me! Into the pot, not at a lion.</p>
    </div>
  );
}

/** 5. A quiz question: the right answer turns mint, the others fade. */
function QuizMock() {
  const [ref, stage] = useStages([700, 900]);
  return (
    <div ref={ref} className="space-y-2">
      <p className="font-bold">What did the crow drop into the pot?</p>
      {["Pebbles", "Leaves", "Sticks"].map((o, i) => (
        <span key={o} className="answer min-h-0 py-3 text-base transition-all duration-300" data-state={i === 0 ? (stage >= 1 ? "right" : undefined) : stage >= 2 ? "dim" : undefined}>
          {i === 0 && stage >= 1 && <Check size={18} className="text-mint" strokeWidth={3} aria-hidden />}
          {o}
        </span>
      ))}
    </div>
  );
}

/** 6. The child tells it back; told parts get a tick, a missed one becomes a question for the parent. */
function TeachMock() {
  const lines = ["कावळ्याला खूप तहान लागली होती.", "त्याला एक माठ दिसला.", "त्याने माठात खडे टाकले."];
  return (
    <motion.div {...inView} className="space-y-2">
      <div className="flex items-center gap-3">
        <span className="relative grid h-12 w-12 place-items-center rounded-full bg-rose text-on-lamp">
          <motion.span className="absolute inset-0 rounded-full bg-rose/40" variants={{ hidden: { scale: 1 }, shown: { scale: [1, 1.5, 1], transition: { duration: 1.2, repeat: 1 } } }} aria-hidden />
          <Mic size={22} className="relative" aria-hidden />
        </span>
        <span className="font-bold text-muted">Now you teach!</span>
      </div>
      {lines.map((l, i) => (
        <motion.p key={l} lang="mr" className="told flex items-center gap-2" variants={{ hidden: { opacity: 0, x: -10 }, shown: { opacity: 1, x: 0, transition: { delay: 0.9 + i * 0.35 } } }}>
          <Check size={16} className="shrink-0 text-mint" strokeWidth={3} aria-hidden /> {l}
        </motion.p>
      ))}
      <motion.p className="hint" variants={{ hidden: { opacity: 0 }, shown: { opacity: 1, transition: { delay: 2.1 } } }}><b>Ask next:</b> How did the water reach the top?</motion.p>
    </motion.div>
  );
}

/** 7. Pages of one book stay together; the hero remembers what came before. */
function BookMock() {
  return (
    <motion.div {...inView} className="relative mx-auto h-40 w-64">
      {[2, 1, 0].map((i) => (
        <motion.span key={i} className="panel absolute inset-x-0 flex h-28 items-center gap-3 px-4"
          variants={{ hidden: { y: 0, opacity: i === 0 ? 1 : 0 }, shown: { y: i * 14, opacity: 1, transition: { delay: 0.3 + (2 - i) * 0.25 } } }} style={{ zIndex: 3 - i }}>
          {i === 0 && <><Sticker emoji={CROW} size={52} /><span><b className="block">The Thirsty Crow</b><span className="text-sm text-muted">📖 3 pages</span></span></>}
        </motion.span>
      ))}
    </motion.div>
  );
}

const MOMENTS: { title: string; text: ReactNode; mock: ReactNode }[] = [
  { title: "Snap the page", text: "Any page of any book, in English or any of 10 Indian languages. Sarvam's Document AI reads it.", mock: <SnapMock /> },
  { title: "Meet its hero", text: "The story's own character steps out and says hello, in the language you speak at home, in a voice that fits them.", mock: <MeetMock /> },
  { title: "Hear it four ways", text: "The hero tells it as a story, or explains what it means and answers a curious child's questions. Or hear the book word for word, or read it aloud together, one sentence at a time.", mock: <HearMock /> },
  { title: "Catch the mix-up", text: "The hero gets one detail wrong on purpose. Your child catches it, and laughs.", mock: <PlayMock /> },
  { title: "A quick quiz", text: "Easy or tricky. A wrong answer gets a hint and a second try, never a red cross.", mock: <QuizMock /> },
  { title: "Your child teaches it back", text: "The best way to learn a story is to teach it. Your child tells it in their own words; the parts they told get a tick, and the parts they missed become questions for you to ask, in your language.", mock: <TeachMock /> },
  { title: "Keep the whole book", text: "Pages from one book stay together on the shelf, and the hero remembers what happened before, page after page.", mock: <BookMock /> },
];

/**
 * "How it works" as a storybook path: a dotted trail down the page with one stop per moment, and the
 * crow hopping along it as the reader scrolls.
 */
export function StoryPath() {
  const trail = useRef<HTMLOListElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: trail, offset: ["start 55%", "end 55%"] });
  const top = useTransform(scrollYProgress, (p) => `calc(${Math.min(1, Math.max(0, p)) * 100}% - 2.5rem)`);
  // One hop between each pair of stops.
  const hop = useTransform(scrollYProgress, (p) => (still ? 0 : -Math.abs(Math.sin(p * Math.PI * (MOMENTS.length - 1))) * 18));
  const tilt = useTransform(scrollYProgress, (p) => (still ? 0 : Math.sin(p * Math.PI * 2 * (MOMENTS.length - 1)) * 8));

  return (
    <div className="relative">
      {/* The trail, and the crow on it. */}
      <div className="absolute bottom-0 left-6 top-0 w-1 -translate-x-1/2 md:left-1/2" aria-hidden>
        <div className="h-full w-full bg-[radial-gradient(circle,var(--color-lamp-text)_45%,transparent_50%)] bg-[length:4px_16px] bg-repeat-y opacity-50" />
        <motion.div className="absolute left-1/2 z-10 -translate-x-1/2" style={{ top }}>
          <motion.div style={{ y: hop, rotate: tilt }}><Sticker emoji={CROW} size={72} /></motion.div>
        </motion.div>
      </div>

      <ol ref={trail} className="relative space-y-16 py-6 md:space-y-24">
        {MOMENTS.map((m, i) => (
          <li key={m.title} className="relative grid items-center gap-6 pl-16 md:grid-cols-2 md:gap-20 md:pl-0">
            {/* The stop on the trail. */}
            <span className="absolute left-6 top-2 grid h-9 w-9 -translate-x-1/2 place-items-center rounded-full border-2 border-lamp bg-night text-sm font-extrabold text-lamp-text md:left-1/2 md:top-1/2 md:-translate-y-1/2" aria-hidden>{i + 1}</span>
            <motion.div className={i % 2 ? "md:order-2" : "md:text-right"} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 0.45 }}>
              <h3 className="text-3xl font-extrabold">{m.title}</h3>
              <p className="mt-2 text-lg text-muted">{m.text}</p>
            </motion.div>
            <div className={`panel p-5 ${i % 2 ? "md:order-1" : ""}`}>{m.mock}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}
