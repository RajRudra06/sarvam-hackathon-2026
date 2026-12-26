"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Check, X } from "lucide-react";
import { SPOKEN_LANGUAGES, BOOK_LANGUAGES, type Language } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";
import { useT } from "@/lib/i18n";

/** A sheet of languages in their own scripts. Used for the hero's language and for the book's language. */
export function LanguageSheet({ title, note, value, onChoose, onClose, kind = "spoken" }: {
  title: string;
  note?: string;
  value: string;
  onChoose: (code: string) => void;
  onClose: () => void;
  kind?: "spoken" | "book";
}) {
  const t = useT();
  const list: Language[] = kind === "book" ? BOOK_LANGUAGES : SPOKEN_LANGUAGES;
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-night-deep/70 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 32 }}
        className="panel w-full max-w-lg rounded-b-none p-6 sm:rounded-b-[var(--radius-card)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold">{title}</h2>
            {note && <p className="text-muted">{note}</p>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t("common.close")}><X size={22} strokeWidth={2.6} /></button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {list.map((l, i) => (
            <button
              key={l.code}
              ref={i === 0 ? first : undefined}
              role="radio"
              aria-checked={l.code === value}
              onClick={() => onChoose(l.code)}
              className="chip h-auto min-h-[3.75rem] flex-col items-start justify-center rounded-2xl px-4 py-2 text-left"
            >
              <span lang={htmlLang(l.code)} className="text-xl font-bold leading-tight">{l.native}</span>
              <span className="flex items-center gap-1 text-sm opacity-75">{l.name}{l.code === value && <Check size={14} strokeWidth={3} />}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
