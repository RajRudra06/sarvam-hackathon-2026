"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";

/** "Is this the page?" For the grown-up: fix any misread word before the story is written. */
export function CheckPage({ pages, photos, lang, childName, onConfirm, onBack }: { pages: string[]; photos: string[]; lang: string; childName: string; onConfirm: (pages: string[]) => void; onBack: () => void }) {
  const [texts, setTexts] = useState(pages);
  const ready = texts.some((t) => t.trim().length > 0);
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-5 py-6 lg:py-10" aria-label="Check the page">
      <header className="flex items-center gap-3">
        <button className="icon-btn" onClick={onBack} aria-label="Back"><ArrowLeft size={22} strokeWidth={2.6} /></button>
        <div>
          <h1 className="text-3xl font-extrabold">Is this the page?</h1>
          <p className="text-muted">Grown-ups: fix any word that was read wrongly.</p>
        </div>
      </header>
      {texts.map((text, i) => (
        <div key={i} className="panel grid gap-4 p-4 sm:grid-cols-[8rem_1fr] sm:p-5">
          {photos[i] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photos[i]} alt={`Photo of page ${i + 1}`} className="hidden h-44 w-32 rounded-xl object-cover ring-2 ring-line sm:block" />
          ) : (
            <span className="hidden sm:block" />
          )}
          <label className="block space-y-2">
            <span className="field-label">{texts.length > 1 ? `Page ${i + 1}` : "The page"}</span>
            <textarea className="input story-text" rows={Math.min(12, Math.max(6, text.split("\n").length + 1))} lang={lang} value={text} onChange={(e) => setTexts(texts.map((t, j) => (j === i ? e.target.value : t)))} aria-label={`Text of page ${i + 1}`} />
          </label>
        </div>
      ))}
      <div className="flex flex-wrap gap-3">
        <button className="btn flex-1" disabled={!ready} onClick={() => onConfirm(texts.filter((t) => t.trim()))}>Yes, tell {childName} the story</button>
        <button className="btn btn-ghost" onClick={onBack}>Retake</button>
      </div>
    </main>
  );
}
