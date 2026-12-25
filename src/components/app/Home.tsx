"use client";

import { useEffect, useState } from "react";
import { Camera, Keyboard } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import type { Profile } from "@/lib/client/profiles";
import type { ShelfEntry } from "@/lib/client/shelf";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";

function greeting(hour: number) {
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

function when(ts: number) {
  const days = Math.floor((Date.now() - ts) / 86_400_000);
  return days === 0 ? "Today" : days === 1 ? "Yesterday" : new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/** Home: one big "read a new page" action, then the child's shelf of stories read so far. */
export function Home({ profile, shelf, onNew, onType, onOpen }: { profile: Profile; shelf: ShelfEntry[]; onNew: () => void; onType: () => void; onOpen: (e: ShelfEntry) => void }) {
  const [hello, setHello] = useState("Hello");
  useEffect(() => setHello(greeting(new Date().getHours())), []);

  return (
    <main className="mx-auto max-w-4xl space-y-10 px-5 py-8 lg:py-12">
      <section className="flex items-center gap-4">
        <Sticker emoji={profile.avatar} size={84} />
        <div>
          <p className="text-lg text-muted">{hello},</p>
          <h1 className="text-4xl font-extrabold leading-tight">{profile.name}!</h1>
        </div>
      </section>

      <section className="panel relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-lamp/15 blur-2xl" aria-hidden />
        <h2 className="text-3xl font-extrabold">Which page did you read today?</h2>
        <p className="mt-1 max-w-lg text-lg text-muted">Snap it, and its hero will tell you the story.</p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button className="btn" onClick={onNew}><Camera size={24} strokeWidth={2.6} aria-hidden /> Snap a page</button>
          <button className="btn btn-ghost" onClick={onType}><Keyboard size={22} strokeWidth={2.4} aria-hidden /> Type it</button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-extrabold">{profile.name}&apos;s shelf</h2>
        {shelf.length === 0 ? (
          <div className="flex items-center gap-5 rounded-[var(--radius-card)] border-2 border-dashed border-line p-6 text-muted">
            <span className="h-14 w-14 shrink-0 rounded-full bg-[#ffe9a8] shadow-[0_0_40px_10px_rgb(255_233_168/0.15)]" aria-hidden />
            <p className="text-lg">No stories yet. Tonight&apos;s page will be the first hero on the shelf.</p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shelf.map((e) => {
              const host = e.kit.characters.find((c) => c.name === e.kit.host) ?? e.kit.characters[0];
              const lang = htmlLang(e.language);
              return (
                <li key={e.id}>
                  <button onClick={() => onOpen(e)} className="panel flex w-full items-center gap-4 p-4 text-left transition-transform hover:-translate-y-0.5 active:scale-[0.98]" aria-label={`Open ${e.kit.title}`}>
                    <Sticker emoji={host.emoji} size={72} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg font-extrabold leading-snug" lang={lang}>{host.name}</span>
                      <span className="block truncate text-muted">{e.kit.title}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                        <span className="text-faint">{when(e.createdAt)}</span>
                        <span lang={lang} className="text-faint">· {SPOKEN_LANGUAGES.find((l) => l.code === e.language)?.native}</span>
                        {e.taught && <span className="rounded-full bg-mint/15 px-2 font-bold text-mint">Taught {e.taught.told}/{e.taught.total}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
