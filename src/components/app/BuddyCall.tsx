"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Sticker } from "@/components/ui/Sticker";

/** The half circle the words sit on: centre (76, 90), radius 61, from the left side over the top. */
const ARC = "M 15 90 A 61 61 0 0 1 137 90";
/** The arc is about 192 px long; longer words are squeezed to fit it. */
const MAX_TEXT = 180;

/**
 * The voice buddy, in the bottom corner of home: the child's own animal in a big round button, bobbing,
 * with "Talk with me!" written over it along a half circle. The words write themselves from left to right,
 * stay a moment, fade, and write again. Tapping opens the voice buddy.
 */
export function BuddyCall({ emoji, label, onTap }: { emoji: string; label: string; onTap: () => void }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const still = useReducedMotion();
  const text = useRef<SVGTextElement>(null);
  const [squeeze, setSqueeze] = useState(false);
  useLayoutEffect(() => {
    setSqueeze((text.current?.getComputedTextLength() ?? 0) > MAX_TEXT);
  }, [label]);
  const cycle = { duration: 5, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <div className="pointer-events-none fixed bottom-3 right-3 z-30 h-[9.5rem] w-[9.5rem] lg:bottom-6 lg:right-6">
      <svg viewBox="0 0 152 152" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <defs>
          <path id={`arc${id}`} d={ARC} />
          <mask id={`write${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="152" height="152">
            {/* A thick stroke along the same half circle, drawn from left to right, uncovers the words as it goes. */}
            <motion.path d={ARC} fill="none" stroke="white" strokeWidth={42}
              initial={{ pathLength: still ? 1 : 0 }}
              animate={still ? { pathLength: 1 } : { pathLength: [0, 1, 1, 1, 0] }}
              transition={still ? { duration: 0 } : { ...cycle, times: [0, 0.42, 0.88, 0.94, 1] }} />
          </mask>
        </defs>
        <motion.g mask={`url(#write${id})`}
          animate={still ? { opacity: 1 } : { opacity: [1, 1, 1, 0, 0] }}
          transition={still ? { duration: 0 } : { ...cycle, times: [0, 0.42, 0.74, 0.86, 1] }}>
          <text ref={text} className="fill-lamp-text font-extrabold" fontSize={19} letterSpacing={0.5}
            stroke="var(--color-surface)" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke"
            {...(squeeze ? { textLength: MAX_TEXT, lengthAdjust: "spacingAndGlyphs" } : {})}>
            <textPath href={`#arc${id}`} startOffset="50%" textAnchor="middle">{label}</textPath>
          </text>
        </motion.g>
      </svg>
      <motion.button
        type="button"
        onClick={onTap}
        aria-label={label}
        data-testid="talk-to-buddy"
        className="pointer-events-auto absolute left-[28px] top-[42px] grid h-24 w-24 place-items-center rounded-full border-[3px] border-lamp bg-surface shadow-xl"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.92 }}
      >
        {/* Only the animal bobs: the button itself stays put, so it is easy to tap. */}
        <motion.span className="block" animate={still ? undefined : { y: [0, -4, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}>
          <Sticker emoji={emoji} size={74} />
        </motion.span>
      </motion.button>
    </div>
  );
}
