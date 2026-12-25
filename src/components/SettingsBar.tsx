"use client";

import { BOOK_LANGUAGES, SPOKEN_LANGUAGES } from "@/lib/languages";
import type { Settings } from "@/lib/client/settings";

const AGES = Array.from({ length: 13 }, (_, i) => i + 4);

export function SettingsBar({ settings, onChange }: { settings: Settings; onChange: (s: Settings) => void }) {
  return (
    <section className="card grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Settings">
      <label className="field">
        <span>Talk to my child in</span>
        <select value={settings.childLanguage} onChange={(e) => onChange({ ...settings, childLanguage: e.target.value })}>
          {SPOKEN_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.native} · {l.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>The book is in</span>
        <select value={settings.bookLanguage} onChange={(e) => onChange({ ...settings, bookLanguage: e.target.value })}>
          {BOOK_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.native} · {l.name}
            </option>
          ))}
          <option value="indic">Another Indian language</option>
        </select>
      </label>
      <label className="field">
        <span>Child&apos;s age</span>
        <select value={settings.childAge} onChange={(e) => onChange({ ...settings, childAge: Number(e.target.value) })}>
          {AGES.map((a) => (
            <option key={a} value={a}>
              {a} years
            </option>
          ))}
        </select>
      </label>
    </section>
  );
}
