"use client";

import { Loader2, Pause, Play, RotateCw } from "lucide-react";
import type { SpeechState } from "@/lib/client/useSpeech";
import { useT } from "@/lib/i18n";

/**
 * "Listen to Margaret Murry": a play button that says in words what it will read, for the story's ways
 * of hearing (a bare round ▶ did not say what it played). It reads "Pause" while playing.
 */
export function ListenButton({ state, onClick, label }: { state: SpeechState; onClick: () => void; label: string }) {
  const t = useT();
  const Icon = state === "loading" ? Loader2 : state === "playing" ? Pause : state === "error" ? RotateCw : Play;
  return (
    <button type="button" onClick={onClick} disabled={state === "loading"} aria-pressed={state === "playing"} data-state={state} data-testid="listen" className="btn btn-small btn-rose self-start">
      <Icon size={20} strokeWidth={2.6} className={state === "loading" ? "spin" : ""} fill={state === "idle" ? "currentColor" : "none"} aria-hidden />
      {state === "playing" ? t("common.pause") : state === "error" ? t("common.cantPlay") : label}
    </button>
  );
}
