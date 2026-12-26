"use client";

import { useEffect, useRef, useState } from "react";
import { Lock } from "lucide-react";

export const HOLD_MS = 2000;

/**
 * The parent gate: the button opens only after being held for two seconds, which a grown-up does on
 * purpose and a young child tapping around doesn't. Works with touch, mouse and keyboard (hold Space or
 * Enter). Letting go early resets it.
 */
export function HoldToOpen({ label, hint, onOpen }: { label: string; hint: string; onOpen: () => void }) {
  const [progress, setProgress] = useState(0);
  const start = useRef<number | null>(null);
  const frame = useRef(0);

  const stop = () => {
    start.current = null;
    cancelAnimationFrame(frame.current);
    setProgress(0);
  };
  const begin = () => {
    if (start.current !== null) return;
    start.current = performance.now();
    const tick = () => {
      if (start.current === null) return;
      const p = Math.min(1, (performance.now() - start.current) / HOLD_MS);
      setProgress(p);
      if (p >= 1) {
        start.current = null;
        onOpen();
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <button
        type="button"
        className="relative grid h-36 w-36 select-none place-items-center rounded-full bg-surface-2 text-ink [touch-action:none]"
        aria-label={label}
        onPointerDown={(e) => { e.preventDefault(); begin(); }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); begin(); } }}
        onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") stop(); }}
        data-progress={progress.toFixed(2)}
      >
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r="46" fill="none" stroke="var(--color-line)" strokeWidth="6" />
          <circle cx="50" cy="50" r="46" fill="none" stroke="var(--color-lamp)" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${progress * 289} 289`} />
        </svg>
        <Lock size={44} strokeWidth={2.4} aria-hidden />
      </button>
      <p className="max-w-xs text-muted">{hint}</p>
    </div>
  );
}
