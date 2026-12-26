"use client";

import Link from "next/link";
import { BookOpen, Camera, Info, Languages, Moon, Plus, Sun, SunMoon, UserCog } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import type { Profile } from "@/lib/client/profiles";
import type { Book } from "@/lib/client/books";
import type { ThemeSetting } from "@/lib/client/theme";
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
  /** This child's books, newest first, with how many pages each has. */
  books?: { book: Book; pages: number; emoji?: string }[];
  onBook?: (book: Book) => void;
  /** What is open: "shelf", or a book's id (marked in the sidebar). */
  current?: string;
  theme?: ThemeSetting;
  onTheme?: (t: ThemeSetting) => void;
  onAbout?: () => void;
  children: React.ReactNode;
}

const SKIES = [["auto", SunMoon, "parent.lookAuto"], ["morning", Sun, "parent.lookMorning"], ["night", Moon, "parent.lookNight"]] as const;

const nativeName = (code: string) => SPOKEN_LANGUAGES.find((l) => l.code === code)?.native ?? code;

/**
 * Sidebar on wide screens: new page, the shelf and this child's books, children, the sky, grown-ups,
 * about, and the hero's language. On phones, a slim top bar (the rest lives in the grown-ups' area).
 */
export function Shell({ profile, profiles, mode = "app", onNew, onHome, onPick, onAdd, onLanguage, onWho, onGrownUps, books = [], onBook, current, theme = "auto", onTheme, onAbout, children }: ShellProps) {
  const t = useT();
  return (
    <div className="min-h-dvh lg:pl-72">
      <aside className="fixed inset-y-0 left-0 hidden w-72 flex-col gap-6 overflow-y-auto border-r border-line bg-night-deep/55 p-6 lg:flex" aria-label="Kahani Saathi">
        <Link href="/" className="text-2xl font-extrabold" lang="hi">कहानी <span className="text-lamp-text">साथी</span></Link>
        <button className="btn btn-wide" onClick={onNew}><Camera size={22} strokeWidth={2.6} aria-hidden /> {t("shell.newPage")}</button>
        <nav className="space-y-1">
          <button onClick={onHome} aria-current={current === "shelf" ? "page" : undefined} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-lg font-bold ${current === "shelf" ? "bg-surface-2" : "hover:bg-surface"}`}><BookOpen size={22} aria-hidden /> {t("shell.shelf", { name: profile.name })}</button>
          {books.length > 0 && (
            <div className="pt-2" role="group" aria-labelledby="sidebar-books">
              <p id="sidebar-books" className="px-3 pb-1 text-sm font-bold text-faint">{t("shell.books")}</p>
              {books.map(({ book, pages, emoji }) => (
                <button key={book.id} onClick={() => onBook?.(book)} aria-current={current === book.id ? "page" : undefined} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left ${current === book.id ? "bg-surface-2" : "hover:bg-surface"}`}>
                  <span className="text-xl" aria-hidden>{emoji ?? "📖"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold leading-tight">{book.title}</span>
                    <span className="text-sm text-muted">{t.n("home.pages", pages)}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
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
          {onTheme && (
            <div className="flex items-center justify-between gap-2 px-3">
              <span id="sidebar-sky" className="text-sm font-bold text-faint">{t("parent.look")}</span>
              <div className="flex gap-1 rounded-full bg-surface p-1" role="radiogroup" aria-labelledby="sidebar-sky">
                {SKIES.map(([value, Icon, key]) => (
                  <button key={value} role="radio" aria-checked={theme === value} aria-label={t(key)} title={t(key)} onClick={() => onTheme(value)}
                    className={`grid h-9 w-9 place-items-center rounded-full transition-colors ${theme === value ? "bg-lamp text-on-lamp" : "text-muted hover:text-ink"}`}>
                    <Icon size={18} aria-hidden />
                  </button>
                ))}
              </div>
            </div>
          )}
          <button onClick={onGrownUps} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left font-bold text-muted hover:bg-surface hover:text-ink"><UserCog size={22} aria-hidden /> {t("common.grownUps")}</button>
          {onAbout && <button onClick={onAbout} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left font-bold text-muted hover:bg-surface hover:text-ink"><Info size={22} aria-hidden /> {t("shell.about")}</button>}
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
