"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { Download, Pencil, Plus, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import type { Profile } from "@/lib/client/profiles";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";
import { HoldToOpen } from "./HoldToOpen";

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
  onRestore: (file: File) => Promise<string>;
}

/**
 * The grown-ups' area, behind a press-and-hold gate: change or remove a child, add one, and save or
 * restore a backup. The parent sets things up here; the story screens belong to the child.
 */
export function ParentArea({ profiles, storyCounts, unlocked, onUnlock, onClose, onAdd, onEdit, onDelete, onBackup, onRestore }: ParentAreaProps) {
  const [confirming, setConfirming] = useState<Profile | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-5 py-6" aria-label="Grown-ups">
      <header className="flex items-center gap-3">
        <button className="icon-btn" onClick={onClose} aria-label="Close the grown-ups' area"><X size={22} strokeWidth={2.6} /></button>
        <h1 className="text-3xl font-extrabold">Grown-ups</h1>
      </header>

      {!unlocked ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-16">
          <h2 className="text-2xl font-extrabold">Just for grown-ups</h2>
          <HoldToOpen label="Hold for two seconds to open" hint="Press and hold the lock for two seconds. It keeps little fingers out of the settings." onOpen={onUnlock} />
        </div>
      ) : (
        <motion.div className="flex flex-col gap-6" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          {message && <p className="told" role="status">{message}</p>}

          <section className="space-y-3" aria-labelledby="children-heading">
            <h2 id="children-heading" className="text-2xl font-extrabold">Children</h2>
            <ul className="space-y-3">
              {profiles.map((p) => (
                <li key={p.id} className="panel p-4" data-testid="parent-child">
                  <div className="flex items-center gap-4">
                    <Sticker emoji={p.avatar} size={64} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xl font-extrabold">{p.name}</p>
                      <p className="text-muted"><span lang={htmlLang(p.language)}>{nativeName(p.language)}</span> · {p.age} years</p>
                      <p className="text-sm text-faint">{storyCounts[p.id] ?? 0} {storyCounts[p.id] === 1 ? "story" : "stories"}</p>
                    </div>
                    <button className="icon-btn" onClick={() => onEdit(p)} aria-label={`Change ${p.name}`}><Pencil size={20} aria-hidden /></button>
                    <button className="icon-btn" onClick={() => { setMessage(null); setConfirming(p); }} aria-label={`Remove ${p.name}`}><Trash2 size={20} aria-hidden /></button>
                  </div>
                  {confirming?.id === p.id && (
                    <div className="hint mt-4 space-y-3" role="alertdialog" aria-label={`Remove ${p.name}?`}>
                      <p className="font-bold">
                        Remove {p.name}{storyCounts[p.id] ? ` and ${storyCounts[p.id]} ${storyCounts[p.id] === 1 ? "story" : "stories"}` : ""}? This can&apos;t be undone, unless you have a backup.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <button className="btn btn-small btn-rose" onClick={async () => { await onDelete(p); setConfirming(null); setMessage(`${p.name} was removed.`); }}>Remove {p.name}</button>
                        <button className="btn btn-small btn-ghost" onClick={() => setConfirming(null)}>Keep</button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <button className="btn btn-ghost btn-wide" onClick={onAdd}><Plus size={22} aria-hidden /> Add a child</button>
          </section>

          <section className="panel space-y-3 p-5" aria-labelledby="backup-heading">
            <h2 id="backup-heading" className="text-2xl font-extrabold">Backup</h2>
            <p className="text-muted">There&apos;s no account: everything lives on this phone. Save a backup file to keep a copy, or to move to a new phone.</p>
            <div className="flex flex-wrap gap-3">
              <button className="btn btn-small" onClick={async () => { await onBackup(); setMessage("Backup saved to your downloads."); }}><Download size={20} aria-hidden /> Save a backup</button>
              <button className="btn btn-small btn-ghost" onClick={() => file.current?.click()}><Upload size={20} aria-hidden /> Restore a backup</button>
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

          <section className="flex items-start gap-3 text-muted">
            <ShieldCheck className="mt-1 shrink-0 text-mint" size={22} aria-hidden />
            <p>No sign-up and no copy on a server. The page photo and your child&apos;s voice go to Sarvam AI only to be read and heard; stories stay on this phone.</p>
          </section>
        </motion.div>
      )}
    </main>
  );
}
