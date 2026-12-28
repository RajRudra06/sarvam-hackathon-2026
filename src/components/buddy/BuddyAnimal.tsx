"use client";

import { useEffect, useRef } from "react";
import { useAnimate, useReducedMotion } from "motion/react";
import { Sticker } from "@/components/ui/Sticker";

/** What the buddy does now and then, on top of its own sticker's loop. */
export const MOVES = {
  hop: { keyframes: { y: [0, -16, 0, -6, 0] }, duration: 0.9 },
  tiltLeft: { keyframes: { rotate: [0, -13, -13, 0] }, duration: 1.4 },
  tiltRight: { keyframes: { rotate: [0, 12, 12, 0] }, duration: 1.4 },
  wiggle: { keyframes: { rotate: [0, -7, 7, -7, 7, 0] }, duration: 0.8 },
  squash: { keyframes: { scaleY: [1, 0.86, 1.08, 1], scaleX: [1, 1.1, 0.95, 1], y: [0, 4, -6, 0] }, duration: 0.7 },
  nod: { keyframes: { y: [0, 5, 0, 5, 0], rotate: [0, 3, 0, 3, 0] }, duration: 0.9 },
  peek: { keyframes: { x: [0, -8, -8, 8, 8, 0] }, duration: 1.8 },
} as const;
export type Move = keyof typeof MOVES;
const NAMES = Object.keys(MOVES) as Move[];

/** The next move: any but the last one, so the buddy never does the same thing twice in a row. */
export function nextMove(last: Move | null, random: () => number = Math.random): Move {
  const choices = NAMES.filter((m) => m !== last);
  return choices[Math.floor(random() * choices.length) % choices.length];
}

/**
 * The voice buddy's animal, alive: its Noto sticker, plus a move of its own every few seconds (a hop, a
 * head tilt, a wiggle, a peek to each side), picked at random and at random gaps, so it never repeats
 * one loop. While it is `talking` (its words are being written), it bobs as if speaking. With reduced
 * motion it only shows its sticker.
 */
export function BuddyAnimal({ emoji, size, talking = false, label }: { emoji: string; size: number; talking?: boolean; label?: string }) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const still = useReducedMotion();
  const last = useRef<Move | null>(null);

  useEffect(() => {
    if (still) return;
    let timer: ReturnType<typeof setTimeout>;
    let alive = true;
    const go = () => {
      timer = setTimeout(async () => {
        const move = nextMove(last.current);
        last.current = move;
        if (scope.current) scope.current.dataset.move = move;
        await animate(scope.current, MOVES[move].keyframes, { duration: MOVES[move].duration, ease: "easeInOut" });
        if (alive) go();
      }, 1800 + Math.random() * 3200);
    };
    go();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [animate, scope, still]);

  return (
    <span ref={scope} className="relative block" data-testid="buddy-animal" style={{ width: size, height: size }}>
      <span className={`block ${talking && !still ? "buddy-talking" : ""}`}>
        <Sticker emoji={emoji} size={size} label={label} />
      </span>
    </span>
  );
}
