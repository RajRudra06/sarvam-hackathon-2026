"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchSpeech, fetchSpeechAs, type SpokenPart } from "./api";
import { nowPlaying } from "./now-playing";
import type { TraceEntry } from "@/lib/sarvam/client";

export type SpeechState = "idle" | "loading" | "playing" | "error";



/**
 * Plays one line in the hero's Bulbul voice (female, or male for a male character), or, with `as`, in a
 * grown-up's own voice (voice cloning, which may come in several parts, played one after another).
 * `progress` (0–1) follows the audio across the parts, so a screen can highlight the sentence being read.
 */
export function useSpeech(language: string, onTrace?: (trace: TraceEntry[]) => void, gender: "female" | "male" = "female", as?: { id: string; clip: Blob } | null) {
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
      const hushAt = nowPlaying.hushed;
      setState("loading");
      setProgress(0);
      try {
        const { parts, trace }: { parts: SpokenPart[]; trace: TraceEntry[] } = as
          ? await fetchSpeechAs(text, language, as)
          : await fetchSpeech(text, language, { gender }).then(({ url, trace }) => ({ parts: [{ url, chars: 1 }], trace }));
        if (trace.length) onTrace?.(trace);
        if (mineNow !== latest.current) return;
        if (hushAt !== nowPlaying.hushed) return setState("idle");
        if (nowPlaying.current && nowPlaying.current.audio !== mine.current) nowPlaying.current.stop();
        mine.current?.pause();
        const total = parts.reduce((n, p) => n + p.chars, 0) || 1;
        let before = 0;
        for (const part of parts) {
          const audio = new Audio(part.url);
          mine.current = audio;
          nowPlaying.current = { audio, stop };
          const start = before / total;
          const share = part.chars / total;
          const tick = () => {
            if (audio.duration) setProgress(start + (share * audio.currentTime) / audio.duration);
            frame.current = requestAnimationFrame(tick);
          };
          // true when this part played to its end; false when it was paused or stopped.
          const finished = new Promise<boolean>((resolve) => {
            audio.onended = () => resolve(true);
            audio.onpause = () => {
              if (!audio.ended) resolve(false);
            };
          });
          await audio.play();
          if (mineNow !== latest.current) return;
          setState("playing");
          cancelAnimationFrame(frame.current);
          tick();
          const ended = await finished;
          cancelAnimationFrame(frame.current);
          if (!ended || mineNow !== latest.current) {
            if (mineNow === latest.current) setState("idle");
            return;
          }
          before += part.chars;
        }
        setProgress(1);
        setState("idle");
      } catch (err) {
        // A newer line, or a pause, interrupted this one: that's expected, not a failure.
        if (mineNow !== latest.current || (err instanceof DOMException && err.name === "AbortError")) return;
        setState("error");
      }
    },
    [language, gender, as, onTrace, stop],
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
