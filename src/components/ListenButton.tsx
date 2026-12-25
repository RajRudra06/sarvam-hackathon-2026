"use client";

import { useState } from "react";
import { fetchSpeech } from "@/lib/client/api";
import type { TraceEntry } from "@/lib/sarvam/client";

/** Only one line plays at a time, like a parent reading aloud. */
let current: HTMLAudioElement | null = null;

type State = "idle" | "loading" | "playing" | "error";

export function ListenButton({ text, language, label, onTrace }: { text: string; language: string; label?: string; onTrace?: (trace: TraceEntry[]) => void }) {
  const [state, setState] = useState<State>("idle");

  const toggle = async () => {
    if (state === "playing") {
      current?.pause();
      return;
    }
    setState("loading");
    try {
      const { url, trace } = await fetchSpeech(text, language);
      if (trace.length) onTrace?.(trace);
      current?.pause();
      const audio = new Audio(url);
      current = audio;
      audio.onpause = () => setState("idle");
      await audio.play();
      setState("playing");
    } catch {
      setState("error");
    }
  };

  const icon = state === "loading" ? "⏳" : state === "playing" ? "⏸" : state === "error" ? "↻" : "🔊";
  // A stable name plus aria-pressed (the play/pause pattern), so screen readers and tests can follow it.
  const name = label ?? "Listen";
  const hint = state === "error" ? "Couldn't play. Tap to try again" : state === "playing" ? "Tap to pause" : name;
  return (
    <button className={`listen ${label ? "listen-labelled" : ""}`} onClick={toggle} data-state={state} aria-label={name} aria-pressed={state === "playing"} title={hint} disabled={state === "loading"}>
      <span aria-hidden>{icon}</span>
      {label && <span>{state === "error" ? "Try again" : label}</span>}
    </button>
  );
}
