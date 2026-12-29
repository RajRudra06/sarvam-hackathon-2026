"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import type { TraceEntry } from "@/lib/sarvam/client";
import { useT } from "@/lib/i18n";

/** A call that worked: any 2xx (Document AI answers a new job with 201 Created). */
export const callWorked = (status: TraceEntry["status"]) => typeof status === "number" && status >= 200 && status < 300;

/**
 * Behind the scenes: every Sarvam call of this visit, newest first, with how long it took. It shows a
 * judge (or a curious grown-up) that each story was made live, not played back.
 */
export function CallsSheet({ calls, onClose }: { calls: TraceEntry[]; onClose: () => void }) {
  const t = useT();
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const newest = [...calls].reverse();
  const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-scrim/70 sm:items-center sm:p-6" onClick={onClose}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="calls-title"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 32 }}
        className="panel max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-b-none p-6 sm:rounded-b-[var(--radius-card)]"
        onClick={(e) => e.stopPropagation()}
        data-testid="calls-sheet"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="calls-title" className="text-2xl font-extrabold">{t("calls.title")}</h2>
          <button ref={close} className="icon-btn" onClick={onClose} aria-label={t("common.close")}><X size={22} strokeWidth={2.6} /></button>
        </div>
        <p className="mt-2 text-muted">{t("calls.note")}</p>
        {newest.length === 0 ? (
          <p className="told mt-5">{t("calls.none")}</p>
        ) : (
          <ol className="mt-5 space-y-2" aria-label={t("calls.title")}>
            {newest.map((call, i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-4 py-2.5" data-testid="call">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${callWorked(call.status) ? "bg-mint" : "bg-rose"}`} aria-hidden />
                <span className="min-w-0 flex-1">
                  <b lang="en">{call.product}</b>
                  <span className="block truncate font-mono text-xs text-faint" lang="en">{call.endpoint}</span>
                </span>
                <span className="text-right text-sm tabular-nums" lang="en">
                  {seconds(call.ms)}
                  {!callWorked(call.status) && <span className="block text-xs text-rose">{call.status}</span>}
                </span>
              </li>
            ))}
          </ol>
        )}
      </motion.div>
    </div>
  );
}
