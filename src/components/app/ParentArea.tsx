"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { Download, Info, Languages, Map, Pencil, Plus, RotateCcw, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import { SkySwitch, type useSky } from "@/components/ui/SkySwitch";
import { Sticker } from "@/components/ui/Sticker";
import type { Profile } from "@/lib/client/profiles";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";
import { HoldToOpen } from "./HoldToOpen";
import { GrownUpVoiceSection } from "./GrownUpVoiceSection";
import { StoryMap } from "@/components/story/StoryMap";
import { useT } from "@/lib/i18n";

const nativeName = (code: string) => SPOKEN_LANGUAGES.find((l) => l.code === code)?.native ?? code;

export interface ParentAreaProps {
  profiles: Profile[];
  /** How many stories each child has on the shelf, by profile id. */
  storyCounts: Record<string, number>;
  /** Set once the gate has been opened in this visit, so it isn't asked again every time. */
  unlocked: boolean;
  onUnlock: () => void;
  onClose: () => void;
  onAdd: () => void;
  onEdit: (p: Profile) => void;
  onDelete: (p: Profile) => Promise<void>;
  onBackup: () => Promise<void>;
  /** Deletes everything on this phone and goes back to the first setup. */
  onStartOver: () => Promise<void>;
  onRestore: (file: File) => Promise<string>;
  /** The app's own language, and opening its picker. */
  appLanguage: string;
  onAppLanguage: () => void;
  /** Morning or night sky. */
  sky: ReturnType<typeof useSky>;
  onAbout: () => void;
}

/**
 * The grown-ups' area, behind a press-and-hold gate: change or remove a child, add one, and save or
 * restore a backup. The parent sets things up here; the story screens belong to the child.
 */
export function ParentArea({ profiles, storyCounts, unlocked, onUnlock, onClose, onAdd, onEdit, onDelete, onBackup, onStartOver, onRestore, appLanguage, onAppLanguage, sky, onAbout }: ParentAreaProps) {
  const t = useT();
  const [confirming, setConfirming] = useState<Profile | null>(null);
  const [startingOver, setStartingOver] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-5 py-6" aria-label={t("common.grownUps")}>
      <header className="flex items-center gap-3">
        <button className="icon-btn" onClick={onClose} aria-label={t("parent.closeArea")}><X size={22} strokeWidth={2.6} /></button>
        <h1 className="text-3xl font-extrabold">{t("common.grownUps")}</h1>
      </header>

      {!unlocked ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-16">
          <h2 className="text-2xl font-extrabold">{t("parent.justFor")}</h2>
          <HoldToOpen label={t("parent.hold")} hint={t("parent.holdHint")} onOpen={onUnlock} />
        </div>
      ) : (
        <motion.div className="flex flex-col gap-6" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          {message && <p className="told" role="status">{message}</p>}

          <section className="space-y-3" aria-labelledby="children-heading">
            <h2 id="children-heading" className="text-2xl font-extrabold">{t("parent.children")}</h2>
            <ul className="space-y-3">
              {profiles.map((p) => (
                <li key={p.id} className="panel p-4" data-testid="parent-child">
                  <div className="flex items-center gap-4">
                    <Sticker emoji={p.avatar} size={64} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xl font-extrabold">{p.name}</p>
                      <p className="text-muted"><span lang={htmlLang(p.language)}>{nativeName(p.language)}</span> · {t("parent.years", { n: p.age })}</p>
                      <p className="text-sm text-faint">{t.n("parent.stories", storyCounts[p.id] ?? 0)}</p>
                    </div>
                    <button className="icon-btn" onClick={() => onEdit(p)} aria-label={t("parent.change", { name: p.name })}><Pencil size={20} aria-hidden /></button>
                    <button className="icon-btn" onClick={() => { setMessage(null); setConfirming(p); }} aria-label={t("parent.remove", { name: p.name })}><Trash2 size={20} aria-hidden /></button>
                  </div>
                  {confirming?.id === p.id && (
                    <div className="hint mt-4 space-y-3" role="alertdialog" aria-label={t("parent.removeAsk", { name: p.name })}>
                      <p className="font-bold">
                        {storyCounts[p.id] ? t.n("parent.removeConfirmStories", storyCounts[p.id], { name: p.name }) : t("parent.removeConfirm", { name: p.name })}
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <button className="btn btn-small btn-rose" onClick={async () => { await onDelete(p); setConfirming(null); setMessage(t("parent.removed", { name: p.name })); }}>{t("parent.remove", { name: p.name })}</button>
                        <button className="btn btn-small btn-ghost" onClick={() => setConfirming(null)}>{t("common.keep")}</button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <button className="btn btn-ghost btn-wide" onClick={onAdd}><Plus size={22} aria-hidden /> {t("common.addChild")}</button>
          </section>

          <GrownUpVoiceSection />

          <section className="panel flex flex-wrap items-center gap-4 p-5" aria-labelledby="app-language-heading">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lamp text-on-lamp"><Languages size={24} aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <h2 id="app-language-heading" className="text-xl font-extrabold">{t("parent.appLanguage")}</h2>
              <p className="text-sm text-muted">{t("parent.appLanguageNote")}</p>
            </div>
            <button className="chip" onClick={onAppLanguage} data-testid="app-language"><span lang={htmlLang(appLanguage)}>{nativeName(appLanguage)}</span></button>
          </section>

          <section className="panel flex flex-wrap items-center gap-4 p-5" aria-labelledby="map-heading">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lamp text-on-lamp"><Map size={24} aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <h2 id="map-heading" className="text-xl font-extrabold">{t("map.title")}</h2>
              <p className="text-sm text-muted">{t("map.note")}</p>
            </div>
            <button className="btn btn-small btn-ghost" onClick={() => setShowMap(true)}>{t("map.show")}</button>
          </section>
          {showMap && (
            // The same card a family sees before their first story, over the Grown-ups area.
            <div className="fixed inset-0 z-40 overflow-y-auto bg-gradient-to-b from-night to-dusk" role="dialog" aria-modal="true" aria-labelledby="story-map-title">
              <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5 py-6">
                <StoryMap onStart={() => setShowMap(false)} startLabel={t("common.close")} />
              </div>
            </div>
          )}

          <section className="panel space-y-3 p-5" aria-labelledby="look-heading">
            <h2 id="look-heading" className="text-xl font-extrabold">{t("parent.look")}</h2>
            <p className="text-sm text-muted">{t("parent.lookNote")}</p>
            <SkySwitch setting={sky.setting} shown={sky.shown} onChange={sky.choose} size="large" className="flex-wrap" />
          </section>

          <section className="panel space-y-3 p-5" aria-labelledby="backup-heading">
            <h2 id="backup-heading" className="text-2xl font-extrabold">{t("parent.backup")}</h2>
            <p className="text-muted">{t("parent.backupNote")}</p>
            <div className="flex flex-wrap gap-3">
              <button className="btn btn-small" onClick={async () => { await onBackup(); setMessage(t("parent.saved")); }}><Download size={20} aria-hidden /> {t("parent.saveBackup")}</button>
              <button className="btn btn-small btn-ghost" onClick={() => file.current?.click()}><Upload size={20} aria-hidden /> {t("parent.restoreBackup")}</button>
              <input
                ref={file}
                type="file"
                accept="application/json,.json"
                className="hidden"
                data-testid="restore-input"
                onChange={async (e) => {
                  const chosen = e.target.files?.[0];
                  e.target.value = "";
                  if (chosen) setMessage(await onRestore(chosen));
                }}
              />
            </div>
          </section>

          <section className="panel space-y-3 p-5" aria-labelledby="start-over-heading">
            <h2 id="start-over-heading" className="text-xl font-extrabold">{t("parent.startOver")}</h2>
            <p className="text-muted">{t("parent.startOverNote")}</p>
            {startingOver ? (
              <div className="hint space-y-3" role="alertdialog" aria-label={t("parent.startOverAsk")}>
                <p className="font-bold">{t("parent.startOverConfirm")}</p>
                <div className="flex flex-wrap gap-3">
                  <button className="btn btn-small btn-rose" onClick={onStartOver}>{t("parent.startOverYes")}</button>
                  <button className="btn btn-small btn-ghost" onClick={() => setStartingOver(false)}>{t("common.keep")}</button>
                </div>
              </div>
            ) : (
              <button className="btn btn-small btn-ghost" onClick={() => setStartingOver(true)}><RotateCcw size={20} aria-hidden /> {t("parent.startOverButton")}</button>
            )}
          </section>

          <section className="flex items-start gap-3 text-muted">
            <ShieldCheck className="mt-1 shrink-0 text-mint" size={22} aria-hidden />
            <p>{t("parent.privacy")}</p>
          </section>
          <button className="btn btn-small btn-ghost" onClick={onAbout}><Info size={20} aria-hidden /> {t("shell.about")}</button>
        </motion.div>
      )}
    </main>
  );
}
