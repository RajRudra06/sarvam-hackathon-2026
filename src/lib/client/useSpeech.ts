"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchSpeech } from "./api";
import type { TraceEntry } from "@/lib/sarvam/client";

export type SpeechState = "idle" | "loading" | "playing" | "error";

/** Only one voice plays at a time, like a parent reading aloud. */
let current: { audio: HTMLAudioElement; stop: () => void } | null = null;

/**
 * Plays one line in the hero's Bulbul voice (female, or male for a male character). `progress` (0–1) follows the audio, so a screen can
 * highlight the sentence being read.
 */
export function useSpeech(language: string, onTrace?: (trace: TraceEntry[]) => void, gender: "female" | "male" = "female") {
  const [state, setState] = useState<SpeechState>("idle");
  const [progress, setProgress] = useState(0);
  const mine = useRef<HTMLAudioElement | null>(null);
  const frame = useRef(0);
  // Each play() gets a number; a newer one wins, and an older one that gets cut off is not an error.
  const latest = useRef(0);

  const stop = useCallback(() => {
    latest.current++;
    cancelAnimationFrame(frame.current);
    mine.current?.pause();
    setState((s) => (s === "playing" || s === "loading" ? "idle" : s));
  }, []);

  const play = useCallback(
    async (text: string) => {
      const mineNow = ++latest.current;
      setState("loading");
      setProgress(0);
      try {
        const { url, trace } = await fetchSpeech(text, language, { gender });
        if (trace.length) onTrace?.(trace);
        if (mineNow !== latest.current) return;
        if (current && current.audio !== mine.current) current.stop();
        mine.current?.pause();
        const audio = new Audio(url);
        mine.current = audio;
        current = { audio, stop };
        const tick = () => {
          if (audio.duration) setProgress(audio.currentTime / audio.duration);
          frame.current = requestAnimationFrame(tick);
        };
        audio.onended = () => {
          cancelAnimationFrame(frame.current);
          setProgress(1);
          setState("idle");
        };
        audio.onpause = () => {
          cancelAnimationFrame(frame.current);
          if (!audio.ended) setState("idle");
        };
        await audio.play();
        if (mineNow !== latest.current) return;
        setState("playing");
        tick();
      } catch (err) {
        // A newer line, or a pause, interrupted this one: that's expected, not a failure.
        if (mineNow !== latest.current || (err instanceof DOMException && err.name === "AbortError")) return;
        setState("error");
      }
    },
    [language, gender, onTrace, stop],
  );

  const toggle = useCallback((text: string) => (state === "playing" ? stop() : play(text)), [state, play, stop]);

  // Leaving the screen silences it, including a line whose audio is still on its way from Bulbul: without
  // bumping `latest`, that line used to start playing on the next screen (heard while adding a child).
  useEffect(() => () => {
    latest.current++;
    cancelAnimationFrame(frame.current);
    mine.current?.pause();
  }, []);

  return { state, progress, play, stop, toggle };
}
