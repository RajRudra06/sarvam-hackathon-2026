"use client";

import { useState } from "react";

/** "Is this your page?" The scanned text, editable, before any 105B credits are spent on it. */
export function ConfirmPages({ pages, lang, onConfirm, onBack }: { pages: string[]; lang: string; onConfirm: (pages: string[]) => void; onBack: () => void }) {
  const [texts, setTexts] = useState(pages);
  const ready = texts.some((t) => t.trim().length > 0);
  return (
    <section className="card space-y-4" aria-label="Check the page">
      <h2 className="text-xl font-bold">Is this your page?</h2>
      <p className="text-sm opacity-70">Fix any word that was read wrongly, then tap the button.</p>
      {texts.map((text, i) => (
        <label key={i} className="field">
          {texts.length > 1 && <span>Page {i + 1}</span>}
          <textarea className="input" rows={Math.min(12, Math.max(5, text.split("\n").length + 1))} lang={lang} value={text} onChange={(e) => setTexts(texts.map((t, j) => (j === i ? e.target.value : t)))} aria-label={`Text of page ${i + 1}`} />
        </label>
      ))}
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-big" disabled={!ready} onClick={() => onConfirm(texts.filter((t) => t.trim()))}>Yes, this is my page</button>
        <button className="btn btn-quiet" onClick={onBack}>Try another page</button>
      </div>
    </section>
  );
}
