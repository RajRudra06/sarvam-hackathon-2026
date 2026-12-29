"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Activity, BookOpen, Camera, Info, Languages, Menu, Plus, UserCog, X } from "lucide-react";
import { SkySwitch, type useSky } from "@/components/ui/SkySwitch";
import { Sticker } from "@/components/ui/Sticker";
import { AliveSticker } from "@/components/ui/AliveSticker";
import type { Profile } from "@/lib/client/profiles";
import type { Book } from "@/lib/client/books";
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
  sky?: ReturnType<typeof useSky>;
  onAbout?: () => void;
  /** Behind the scenes: every Sarvam call of this visit. */
  onCalls?: () => void;
  children: React.ReactNode;
}

const nativeName = (code: string) => SPOKEN_LANGUAGES.find((l) => l.code === code)?.native ?? code;

type ItemsProps = Omit<ShellProps, "mode" | "children" | "onWho"> & { onDone?: () => void };

/** What the sidebar holds, shared by the wide-screen sidebar and the phone menu (where each tap also closes the menu). */
function SidebarItems({ profile, profiles, onNew, onHome, onPick, onAdd, onLanguage, onGrownUps, books = [], onBook, current, sky, onAbout, onCalls, onDone }: ItemsProps) {
  const t = useT();
  const booksId = useId();
  const act = (fn?: () => void) => () => {
    onDone?.();
    fn?.();
  };
  return (
    <>
      <Link href="/" className="text-2xl font-extrabold" lang="hi">कहानी <span className="text-lamp-text">साथी</span></Link>
      <button className="btn btn-wide" onClick={act(onNew)}><Camera size={22} strokeWidth={2.6} aria-hidden /> {t("shell.newPage")}</button>
      <nav className="space-y-1">
        <button onClick={act(onHome)} aria-current={current === "shelf" ? "page" : undefined} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-lg font-bold ${current === "shelf" ? "bg-surface-2" : "hover:bg-surface"}`}><BookOpen size={22} aria-hidden /> {t("shell.shelf", { name: profile.name })}</button>
        {books.length > 0 && (
          <div className="pt-2" role="group" aria-labelledby={booksId}>
            <p id={booksId} className="px-3 pb-1 text-sm font-bold text-faint">{t("shell.books")}</p>
            {books.map(({ book, pages, emoji }) => (
              <button key={book.id} onClick={act(() => onBook?.(book))} aria-current={current === book.id ? "page" : undefined} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left ${current === book.id ? "bg-surface-2" : "hover:bg-surface"}`}>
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
          <button key={p.id} onClick={act(() => onPick(p))} aria-current={p.id === profile.id || undefined} className={`flex w-full items-center gap-3 rounded-2xl px-2 py-1.5 text-left ${p.id === profile.id ? "bg-surface-2" : "hover:bg-surface"}`}>
            {p.id === profile.id ? <AliveSticker emoji={p.avatar} size={40} still every={[4, 9]} /> : <Sticker emoji={p.avatar} size={40} still />}
            <span className="flex-1">
              <span className="block font-bold leading-tight">{p.name}</span>
              <span className="text-sm text-muted" lang={htmlLang(p.language)}>{nativeName(p.language)}</span>
            </span>
          </button>
        ))}
        <button onClick={act(onAdd)} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left font-bold text-muted hover:bg-surface hover:text-ink"><Plus size={20} aria-hidden /> {t("common.addChild")}</button>
      </div>
      <div className="mt-auto space-y-3">
        {sky && <SkySwitch setting={sky.setting} shown={sky.shown} onChange={sky.choose} className="px-1" />}
        <button onClick={act(onGrownUps)} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left font-bold text-muted hover:bg-surface hover:text-ink"><UserCog size={22} aria-hidden /> {t("common.grownUps")}</button>
        {onAbout && <button onClick={act(onAbout)} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left font-bold text-muted hover:bg-surface hover:text-ink"><Info size={22} aria-hidden /> {t("shell.about")}</button>}
        {onCalls && <button onClick={act(onCalls)} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left font-bold text-muted hover:bg-surface hover:text-ink" data-testid="calls-button"><Activity size={22} aria-hidden /> {t("calls.title")}</button>}
        <button onClick={act(onLanguage)} className="panel flex w-full items-center gap-3 p-3 text-left">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-lamp text-on-lamp"><Languages size={22} aria-hidden /></span>
          <span>
            <span className="block text-sm text-muted">{t("shell.heroSpeaks")}</span>
            <span className="text-lg font-bold" lang={htmlLang(profile.language)}>{nativeName(profile.language)}</span>
          </span>
        </button>
      </div>
    </>
  );
}

/**
 * The phone menu: everything the wide-screen sidebar has (new page, the shelf and books, children, the
 * sky, grown-ups, about, the hero's language), sliding in from the left. On a phone those were spread
 * over home, the top bar and the grown-ups' area, so the sky and "About" were hard to find (Rudra, 28 Dec).
 */
function PhoneMenu({ open, onClose, ...props }: ItemsProps & { open: boolean; onClose: () => void }) {
  const t = useT();
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <motion.button type="button" className="absolute inset-0 bg-scrim/70" aria-label={t("common.close")} tabIndex={-1} onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div id="phone-menu" role="dialog" aria-modal="true" aria-label={t("shell.menu")} data-testid="phone-menu"
            className="absolute inset-y-0 left-0 flex w-[min(20rem,86vw)] flex-col gap-6 overflow-y-auto border-r border-line bg-night-deep p-6 shadow-2xl"
            initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 380, damping: 36 }}>
            <button ref={close} className="icon-btn absolute right-4 top-4" onClick={onClose} aria-label={t("common.close")}><X size={22} strokeWidth={2.6} /></button>
            <SidebarItems {...props} onDone={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/**
 * Sidebar on wide screens: new page, the shelf and this child's books, children, the sky, grown-ups,
 * about, and the hero's language. On phones, a slim top bar (the hero's language, the child, and a menu
 * button that opens all of the sidebar).
 */
export function Shell({ mode = "app", onWho, children, ...props }: ShellProps) {
  const t = useT();
  const { profile } = props;
  const [menu, setMenu] = useState(false);
  const closeMenu = useCallback(() => setMenu(false), []);
  return (
    <div className="min-h-dvh lg:pl-72">
      <aside className="fixed inset-y-0 left-0 hidden w-72 flex-col gap-6 overflow-y-auto border-r border-line bg-night-deep/55 p-6 lg:flex" aria-label="Kahani Saathi">
        <SidebarItems {...props} />
      </aside>
      <PhoneMenu {...props} open={menu} onClose={closeMenu} />

      {mode === "app" && (
        <header className="flex items-center justify-between gap-2 px-5 pt-5 lg:hidden">
          <Link href="/" className="shrink-0 whitespace-nowrap text-xl font-extrabold" lang="hi">कहानी <span className="text-lamp-text">साथी</span></Link>
          <div className="flex min-w-0 items-center gap-1.5">
            <button className="chip min-w-0 px-3" onClick={props.onLanguage} aria-label={t("common.languageChange", { language: nativeName(profile.language) })}>
              <Languages size={18} className="shrink-0" aria-hidden /> <span className="truncate" lang={htmlLang(profile.language)}>{nativeName(profile.language)}</span>
            </button>
            <button onClick={onWho} aria-label={t("shell.switchChild", { name: profile.name })} className="rounded-full bg-surface-2 p-0.5"><AliveSticker emoji={profile.avatar} size={40} still every={[4, 9]} /></button>
            <button className="icon-btn" onClick={() => setMenu(true)} aria-label={t("shell.menu")} aria-expanded={menu} aria-controls="phone-menu" data-testid="menu-button"><Menu size={22} strokeWidth={2.6} aria-hidden /></button>
          </div>
        </header>
      )}

      {children}
    </div>
  );
}
