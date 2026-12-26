"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Camera, Cpu, ExternalLink, FileText, Heart, Image as ImageIcon, Languages, MessageCircle, Mic, Volume2, X } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { useT, type MsgKey } from "@/lib/i18n";
import { DEMO_URL, GITHUB_URL } from "@/lib/links";

/** Which Sarvam product does which job (product names stay in English: they are names). */
const PRODUCTS: { icon: typeof Camera; name: string; job: MsgKey }[] = [
  { icon: Camera, name: "Document AI", job: "about.docai" },
  { icon: ImageIcon, name: "Token Factory", job: "about.tokenFactory" },
  { icon: Cpu, name: "Sarvam 105B", job: "about.llm" },
  { icon: Volume2, name: "Bulbul", job: "about.bulbul" },
  { icon: Heart, name: "Voice cloning", job: "about.voiceClone" },
  { icon: Mic, name: "Dictate", job: "about.dictate" },
  { icon: MessageCircle, name: "Voice Agents", job: "about.voiceAgents" },
  { icon: Mic, name: "Saaras", job: "about.saaras" },
  { icon: FileText, name: "Prism", job: "about.prism" },
  { icon: Languages, name: "Sarvam Translate", job: "about.translate" },
];

/** What Kahani Saathi is, where the family's data goes, and what it is built on. */
export function AboutSheet({ onClose }: { onClose: () => void }) {
  const t = useT();
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-scrim/70 sm:items-center sm:p-6" onClick={onClose}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-title"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 32 }}
        className="panel max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-b-none p-6 sm:rounded-b-[var(--radius-card)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Sticker emoji="🐦‍⬛" size={56} />
            <h2 id="about-title" className="text-2xl font-extrabold">{t("shell.about")}</h2>
          </div>
          <button ref={close} className="icon-btn" onClick={onClose} aria-label={t("common.close")}><X size={22} strokeWidth={2.6} /></button>
        </div>
        <p className="mt-4 text-lg">{t("about.body")}</p>
        <p className="told mt-4 text-sm">{t("about.privacy")}</p>

        <h3 className="mt-6 font-extrabold">{t("about.builtOn")}</h3>
        <ul className="mt-2 space-y-2">
          {PRODUCTS.map(({ icon: Icon, name, job }) => (
            <li key={name} className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-lamp-text"><Icon size={18} aria-hidden /></span>
              <span><b lang="en">{name}</b> <span className="text-muted">{t(job)}</span></span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/#how" className="chip">{t("about.howItWorks")}</Link>
          <a href={DEMO_URL} target="_blank" rel="noopener noreferrer" className="chip">{t("about.demo")} <ExternalLink size={14} aria-hidden /></a>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="chip">{t("about.code")} <ExternalLink size={14} aria-hidden /></a>
        </div>
        <p className="mt-4 text-sm text-faint">{t("about.made")}</p>
      </motion.div>
    </div>
  );
}
