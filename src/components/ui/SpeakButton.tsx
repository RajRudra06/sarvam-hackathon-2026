"use client";

import { Loader2, Pause, Play, RotateCw, Volume2 } from "lucide-react";
import type { SpeechState } from "@/lib/client/useSpeech";
import { useT } from "@/lib/i18n";

/** The big round "hear it" button: a rose circle with a soft ring that pulses while the hero talks. */
export function SpeakButton({ state, onClick, label, size = "big" }: { state: SpeechState; onClick: () => void; label: string; size?: "big" | "small" }) {
  const t = useT();
  const big = size === "big";
  const Icon = state === "loading" ? Loader2 : state === "playing" ? Pause : state === "error" ? RotateCw : big ? Play : Volume2;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={state === "loading"}
      aria-label={label}
      aria-pressed={state === "playing"}
      title={state === "error" ? t("common.cantPlay") : label}
      data-state={state}
      className={`relative inline-grid shrink-0 place-items-center rounded-full transition-transform active:scale-95 ${
        big ? "h-[4.5rem] w-[4.5rem] bg-rose text-on-lamp shadow-[0_5px_0_var(--color-rose-edge)]" : "h-11 w-11 bg-surface-3 text-ink ring-4 ring-night"
      }`}
    >
      {state === "playing" && <span className="absolute inset-0 animate-ping rounded-full bg-rose/40" aria-hidden />}
      <Icon className={state === "loading" ? "spin" : ""} size={big ? 30 : 20} strokeWidth={2.6} fill={big && state !== "loading" && state !== "error" && state !== "playing" ? "currentColor" : "none"} aria-hidden />
    </button>
  );
}
