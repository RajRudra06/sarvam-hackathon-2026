"use client";

import { useEffect, useRef } from "react";
import { useAnimate, useReducedMotion } from "motion/react";
import { Sticker } from "./Sticker";

/** Size the moves below are drawn for; smaller animals move less far. */
const BASE = 104;

/** What an animal does now and then, on top of breathing (and its sticker's own loop, if it has one). */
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

/** The next move: any but the last one, so an animal never does the same thing twice in a row. */
export function nextMove(last: Move | null, random: () => number = Math.random): Move {
  const choices = NAMES.filter((m) => m !== last);
  return choices[Math.floor(random() * choices.length) % choices.length];
}

/** A move's keyframes for an animal `size` pixels wide: the same turns, but steps in proportion to its size. */
export function movesFor(move: Move, size: number): Record<string, number[]> {
  const k = Math.min(1, size / BASE);
  return Object.fromEntries(
    Object.entries(MOVES[move].keyframes as Record<string, readonly number[]>).map(([prop, values]) => [prop, prop === "x" || prop === "y" ? values.map((v) => Math.round(v * k * 10) / 10) : [...values]]),
  );
}

/**
 * An animal that is alive in its own way. It breathes from a random point in the breath, and every few
 * seconds (a random gap between `every[0]` and `every[1]`) does a random move: a hop, a head tilt, a
 * wiggle, a peek to each side. So two copies of the same animal on one screen never move together, which
 * Noto's animated stickers alone do (Rudra, 28 Dec: three foxes doing one loop, then three still foxes,
 * were both "meh"). `still` draws Noto's still picture underneath instead of its animation. While
 * `talking`, it bobs as if speaking. With reduced motion it only shows its sticker.
 */
export function AliveSticker({ emoji, size, still = false, every = [1.8, 5], talking = false, label, testId }: {
  emoji: string;
  size: number;
  still?: boolean;
  /** The shortest and longest wait between moves, in seconds. */
  every?: [number, number];
  talking?: boolean;
  label?: string;
  testId?: string;
}) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const calm = useReducedMotion();
  const last = useRef<Move | null>(null);
  const breath = useRef<HTMLSpanElement>(null);
  const [from, to] = every;

  useEffect(() => {
    if (calm || !scope.current) return;
    // Breathing starts at a random point, so animals side by side breathe out of step.
    if (breath.current) breath.current.style.animationDelay = `-${(Math.random() * 3.2).toFixed(2)}s`;
    let timer: ReturnType<typeof setTimeout>;
    let alive = true;
    const go = () => {
      timer = setTimeout(async () => {
        const move = nextMove(last.current);
        last.current = move;
        if (scope.current) scope.current.dataset.move = move;
        await animate(scope.current, movesFor(move, size), { duration: MOVES[move].duration, ease: "easeInOut" });
        if (alive) go();
      }, (from + Math.random() * (to - from)) * 1000);
    };
    go();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [animate, scope, calm, size, from, to]);

  return (
    // Three layers, so no animation overrides another: the moves, then breathing (the still picture has
    // none of its own), then bobbing while talking.
    <span ref={scope} className="relative block" data-testid={testId} data-alive style={{ width: size, height: size }}>
      <span ref={breath} className={`block ${still ? "breathe" : ""}`}>
        <span className={`block ${talking && !calm ? "buddy-talking" : ""}`}>
          <Sticker emoji={emoji} size={size} label={label} still={still} />
        </span>
      </span>
    </span>
  );
}
