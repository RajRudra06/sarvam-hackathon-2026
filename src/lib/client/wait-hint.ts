"use client";

import { useEffect, useState } from "react";
import { micIsOpen, nowPlaying } from "./now-playing";

/**
 * The wait hint (Checkpoint 3: a parent trying the app for the first time didn't know what to tap next).
 * When nobody has tapped for WAIT_MS, nothing is speaking, no microphone is open, and the yellow main
 * button is the move to make, a recorded line says "Tap the yellow button to go on." in the story's
 * language (public/hint/<code>.mp3, made by scripts/record-hints.mjs) and the button glows. Once per
 * wait: the next tap starts the count again.
 */
export const WAIT_MS = 8000;
const TICK_MS = 500;

export type WaitState = { idle: number; hinted: boolean };
export const fresh = (): WaitState => ({ idle: 0, hinted: false });

/** One tick of the count. Time spent listening or recording doesn't count as waiting. */
export function stepWait(state: WaitState, ms: number, now: { busy: boolean; actionReady: boolean }): { state: WaitState; hint: boolean } {
  if (now.busy) return { state: { ...state, idle: 0 }, hint: false };
  const idle = state.idle + ms;
  const hint = !state.hinted && idle >= WAIT_MS && now.actionReady;
  return { state: { idle, hinted: state.hinted || hint }, hint };
}

/**
 * True when the yellow main button is the one move to make: an enabled main action, and not a screen
 * where the child is meant to do something else first (repeating a sentence, recording a voice).
 */
export function mainActionReady(root: ParentNode = document): boolean {
  if (root.querySelector('[data-testid="repeat"], [data-testid="record-in-story"]')) return false;
  return root.querySelector(".action-bar .btn:not(.btn-ghost):not(:disabled)") !== null;
}

function busy(): boolean {
  const audio = nowPlaying.current?.audio;
  return (!!audio && !audio.paused && !audio.ended) || micIsOpen();
}

/** Plays the recorded hint as the one voice playing (any line that starts later stops it). */
export function playHint(language: string) {
  nowPlaying.current?.stop();
  const audio = new Audio(`/hint/${language}.mp3`);
  nowPlaying.current = { audio, stop: () => audio.pause() };
  audio.addEventListener("ended", () => {
    if (nowPlaying.current?.audio === audio) nowPlaying.current = null;
  });
  audio.play().catch(() => {});
}

/** Counts the wait while `enabled`; true from the hint until the next tap or key. */
export function useWaitHint(language: string, enabled: boolean): boolean {
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let state = fresh();
    const reset = () => {
      state = fresh();
      setWaiting(false);
    };
    const tick = setInterval(() => {
      const step = stepWait(state, TICK_MS, { busy: busy(), actionReady: mainActionReady() });
      state = step.state;
      if (step.hint) {
        setWaiting(true);
        playHint(language);
      }
    }, TICK_MS);
    addEventListener("pointerdown", reset, true);
    addEventListener("keydown", reset, true);
    return () => {
      clearInterval(tick);
      removeEventListener("pointerdown", reset, true);
      removeEventListener("keydown", reset, true);
      setWaiting(false);
    };
  }, [language, enabled]);
  return waiting;
}
