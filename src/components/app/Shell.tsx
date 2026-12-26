"use client";

import Link from "next/link";
import { BookOpen, Camera, Languages, Plus, UserCog } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import type { Profile } from "@/lib/client/profiles";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";
import { useT } from "@/lib/i18n";

export interface ShellProps {
  profile: Profile;
  profiles: Profile[];
  /** "focus" hides the phone top bar (story and camera screens bring their own). */
  mode?: "app" | "focus";
  onNew: () => void;
  onHome: () => void;
  onPick: (p: Profile) => void;
  onAdd: () => void;
  onLanguage: () => void;
  onWho: () => void;
  onGrownUps: () => void;
  children: React.ReactNode;
}

const nativeName = (code: string) => SPOKEN_LANGUAGES.find((l) => l.code === code)?.native ?? code;

/** Sidebar on wide screens (new page, shelf, children, language); a slim top bar on phones. */
export function Shell({ profile, profiles, mode = "app", onNew, onHome, onPick, onAdd, onLanguage, onWho, onGrownUps, children }: ShellProps) {
  const t = useT();
  return (
    <div className="min-h-dvh lg:pl-72">
      <aside className="fixed inset-y-0 left-0 hidden w-72 flex-col gap-7 border-r border-line bg-night-deep/55 p-6 lg:flex" aria-label="Kahani Saathi">
        <Link href="/" className="text-2xl font-extrabold" lang="hi">कहानी <span className="text-lamp-text">साथी</span></Link>
        <button className="btn btn-wide" onClick={onNew}><Camera size={22} strokeWidth={2.6} aria-hidden /> {t("shell.newPage")}</button>
        <nav className="space-y-1">
          <button onClick={onHome} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-lg font-bold hover:bg-surface"><BookOpen size={22} aria-hidden /> {t("shell.shelf", { name: profile.name })}</button>
        </nav>
        <div className="space-y-2">
          <p className="px-3 text-sm font-bold text-faint">{t("shell.children")}</p>
          {profiles.map((p) => (
            <button key={p.id} onClick={() => onPick(p)} aria-current={p.id === profile.id || undefined} className={`flex w-full items-center gap-3 rounded-2xl px-2 py-1.5 text-left ${p.id === profile.id ? "bg-surface-2" : "hover:bg-surface"}`}>
              <Sticker emoji={p.avatar} size={40} />
              <span className="flex-1">
                <span className="block font-bold leading-tight">{p.name}</span>
                <span className="text-sm text-muted" lang={htmlLang(p.language)}>{nativeName(p.language)}</span>
              </span>
            </button>
          ))}
          <button onClick={onAdd} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left font-bold text-muted hover:bg-surface hover:text-ink"><Plus size={20} aria-hidden /> {t("common.addChild")}</button>
        </div>
        <div className="mt-auto space-y-3">
          <button onClick={onGrownUps} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left font-bold text-muted hover:bg-surface hover:text-ink"><UserCog size={22} aria-hidden /> {t("common.grownUps")}</button>
          <button onClick={onLanguage} className="panel flex w-full items-center gap-3 p-3 text-left">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-lamp text-on-lamp"><Languages size={22} aria-hidden /></span>
            <span>
              <span className="block text-sm text-muted">{t("shell.heroSpeaks")}</span>
              <span className="text-lg font-bold" lang={htmlLang(profile.language)}>{nativeName(profile.language)}</span>
            </span>
          </button>
        </div>
      </aside>

      {mode === "app" && (
        <header className="flex items-center justify-between gap-3 px-5 pt-5 lg:hidden">
          <Link href="/" className="text-xl font-extrabold" lang="hi">कहानी <span className="text-lamp-text">साथी</span></Link>
          <div className="flex items-center gap-2">
            <button className="chip" onClick={onLanguage} aria-label={t("common.languageChange", { language: nativeName(profile.language) })}>
              <Languages size={18} aria-hidden /> <span lang={htmlLang(profile.language)}>{nativeName(profile.language)}</span>
            </button>
            <button className="icon-btn" onClick={onGrownUps} aria-label={t("common.grownUps")}><UserCog size={20} aria-hidden /></button>
            <button onClick={onWho} aria-label={t("shell.switchChild", { name: profile.name })} className="rounded-full bg-surface-2 p-0.5"><Sticker emoji={profile.avatar} size={40} /></button>
          </div>
        </header>
      )}

      {children}
    </div>
  );
}
