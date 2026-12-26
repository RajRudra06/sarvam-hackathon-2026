"use client";

import { Plus, UserCog } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import type { Profile } from "@/lib/client/profiles";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";
import { useT } from "@/lib/i18n";

/** Pick the child who is reading now. Each child keeps their own shelf and language. */
export function WhoIsReading({ profiles, onPick, onAdd, onGrownUps }: { profiles: Profile[]; onPick: (p: Profile) => void; onAdd: () => void; onGrownUps: () => void }) {
  const t = useT();
  return (
    <div className="mx-auto flex min-h-dvh max-w-4xl flex-col items-center justify-center px-5 py-10 text-center">
      <span className="text-xl font-extrabold" lang="hi">कहानी <span className="text-lamp-text">साथी</span></span>
      <h1 className="mt-6 text-4xl font-extrabold sm:text-5xl">{t("who.title")}</h1>
      <ul className="mt-10 flex flex-wrap justify-center gap-5">
        {profiles.map((p) => {
          const language = SPOKEN_LANGUAGES.find((l) => l.code === p.language);
          return (
            <li key={p.id}>
              <button onClick={() => onPick(p)} className="panel flex w-40 flex-col items-center gap-1 p-5 transition-transform hover:-translate-y-1 active:scale-95">
                <Sticker emoji={p.avatar} size={96} />
                <span className="text-2xl font-extrabold">{p.name}</span>
                <span className="text-muted" lang={htmlLang(p.language)}>{language?.native}</span>
              </button>
            </li>
          );
        })}
        <li>
          <button onClick={onAdd} className="flex h-full min-h-[11.5rem] w-40 flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-2 border-dashed border-line p-5 text-muted transition-colors hover:border-lamp hover:text-ink">
            <Plus size={36} strokeWidth={2.4} />
            <span className="text-lg font-bold">{t("common.addChild")}</span>
          </button>
        </li>
      </ul>
      <button onClick={onGrownUps} className="mt-10 inline-flex items-center gap-2 font-bold text-muted hover:text-ink"><UserCog size={20} aria-hidden /> {t("common.grownUps")}</button>
    </div>
  );
}
