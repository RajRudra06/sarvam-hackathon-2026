"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useT } from "@/lib/i18n";

/** "Is this the page?" For the grown-up: fix any misread word before the story is written. */
export function CheckPage({ pages, photos, lang, childName, onConfirm, onBack }: { pages: string[]; photos: string[]; lang: string; childName: string; onConfirm: (pages: string[]) => void; onBack: () => void }) {
  const t = useT();
  const [texts, setTexts] = useState(pages);
  const ready = texts.some((t) => t.trim().length > 0);
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-5 py-6 lg:py-10" aria-label={t("check.label")}>
      <header className="flex items-center gap-3">
        <button className="icon-btn" onClick={onBack} aria-label={t("common.back")}><ArrowLeft size={22} strokeWidth={2.6} /></button>
        <div>
          <h1 className="text-3xl font-extrabold">{t("check.title")}</h1>
          <p className="text-muted">{t("check.note")}</p>
        </div>
      </header>
      {texts.map((text, i) => (
        <div key={i} className="panel grid gap-4 p-4 sm:grid-cols-[8rem_1fr] sm:p-5">
          {photos[i] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photos[i]} alt={t("check.photo", { n: i + 1 })} className="hidden h-44 w-32 rounded-xl object-cover ring-2 ring-line sm:block" />
          ) : (
            <span className="hidden sm:block" />
          )}
          <label className="block space-y-2">
            <span className="field-label">{texts.length > 1 ? t("check.page", { n: i + 1 }) : t("check.thePage")}</span>
            <textarea className="input story-text" rows={Math.min(12, Math.max(6, text.split("\n").length + 1))} lang={lang} value={text} onChange={(e) => setTexts(texts.map((t, j) => (j === i ? e.target.value : t)))} aria-label={t("check.textOf", { n: i + 1 })} />
          </label>
        </div>
      ))}
      <div className="flex flex-wrap gap-3">
        <button className="btn flex-1" disabled={!ready} onClick={() => onConfirm(texts.filter((t) => t.trim()))}>{t("check.confirm", { name: childName })}</button>
        <button className="btn btn-ghost" onClick={onBack}>{t("check.retake")}</button>
      </div>
    </main>
  );
}
