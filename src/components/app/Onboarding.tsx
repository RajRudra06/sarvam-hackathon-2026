"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Languages } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { AGES, AVATARS, type Profile } from "@/lib/client/profiles";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";
import { useT } from "@/lib/i18n";
import { LanguageSheet } from "./LanguageSheet";

type Draft = Omit<Profile, "id">;

/**
 * Three short questions, one per screen, for a grown-up setting up a child: name + animal, home language,
 * age. With `initial`, the same questions change an existing child (from the grown-ups' area).
 * With `onAppLanguage` (the very first setup), the language question also asks which language the
 * app's own words should be in. They stay English until a grown-up picks another one there: picking the
 * home language only sets the hero's language. The app switches on "Next", so the last question is
 * already in the chosen language.
 */
const nativeName = (code: string) => SPOKEN_LANGUAGES.find((l) => l.code === code)?.native ?? code;

export function Onboarding({ onDone, onCancel, initial, onAppLanguage }: { onDone: (draft: Draft) => void; onCancel?: () => void; initial?: Draft; onAppLanguage?: (code: string) => void }) {
  const t = useT();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(initial ?? { name: "", avatar: AVATARS[0], language: "hi-IN", age: 8 });
  // The app's own language at first setup: English until a grown-up picks one (not the home language).
  const [appLanguage, setAppChoice] = useState("en-IN");
  const [appSheet, setAppSheet] = useState(false);
  // Always at least two choices: the home language (unless it is English), English, and whatever else was picked.
  const appOptions = [...new Set([draft.language, "en-IN", appLanguage])];
  const editing = !!initial;
  const name = draft.name.trim() || t("onboard.yourChild");

  const back = () => (step === 0 ? onCancel?.() : setStep(step - 1));

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 py-6">
      <header className="flex items-center justify-between gap-4">
        {step > 0 || onCancel ? (
          <button className="icon-btn" onClick={back} aria-label={t("common.back")}><ArrowLeft size={22} strokeWidth={2.6} /></button>
        ) : (
          <span className="text-xl font-extrabold" lang="hi">कहानी <span className="text-lamp-text">साथी</span></span>
        )}
        <ol className="flex gap-2" aria-label={t("onboard.question", { n: step + 1, total: 3 })}>
          {[0, 1, 2].map((i) => <li key={i} className={`h-2.5 rounded-full transition-all ${i === step ? "w-8 bg-lamp" : "w-2.5 bg-line"}`} />)}
        </ol>
        <span className="w-12" />
      </header>

      <div className="grid flex-1 content-start items-center gap-5 py-5 md:content-center md:grid-cols-2 md:gap-8 md:py-8">
        <div className="flex items-center justify-center gap-3 md:flex-col">
          <div className="md:hidden"><Sticker emoji={draft.avatar} size={96} label={t("onboard.childsAnimal", { name })} /></div>
          <div className="hidden md:block"><Sticker emoji={draft.avatar} size={240} label={t("onboard.childsAnimal", { name })} /></div>
          <p className="text-2xl font-extrabold md:mt-2">{draft.name.trim() || " "}</p>
        </div>

        <AnimatePresence mode="wait">
          <motion.section
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.22 }}
            className="panel space-y-5 p-6 sm:p-8"
          >
            {step === 0 && (
              <>
                <h1 className="text-3xl font-extrabold">{editing ? t("onboard.change", { name: initial.name }) : t("onboard.title")}</h1>
                <label className="block space-y-2">
                  <span className="field-label">{t("onboard.firstName")}</span>
                  <input className="input text-2xl font-bold" value={draft.name} maxLength={40} autoFocus placeholder="Aarav" onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </label>
                <div className="space-y-2">
                  <p className="field-label">{t("onboard.pickAnimal")}</p>
                  <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label={t("onboard.animalGroup")}>
                    {AVATARS.map((a) => (
                      <button key={a} role="radio" aria-checked={draft.avatar === a} aria-label={t("onboard.animal", { emoji: a })} onClick={() => setDraft({ ...draft, avatar: a })} className={`grid aspect-square place-items-center rounded-2xl border-2 text-3xl transition-transform active:scale-95 ${draft.avatar === a ? "border-lamp bg-surface-3" : "border-transparent bg-surface-2"}`}>
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="action-bar action-bar-panel">
                  <button className="btn btn-wide" disabled={!draft.name.trim()} onClick={() => setStep(1)}>{t("common.next")}</button>
                </div>
              </>
            )}
            {step === 1 && (
              <>
                <h1 className="text-3xl font-extrabold">{t("onboard.homeLanguage")}</h1>
                <p className="text-muted">{t("onboard.homeLanguageNote", { name })}</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label={t("onboard.homeLanguageGroup")}>
                  {SPOKEN_LANGUAGES.map((l) => (
                    <button key={l.code} role="radio" aria-checked={draft.language === l.code} onClick={() => setDraft({ ...draft, language: l.code })} className="chip h-auto min-h-[3.5rem] justify-center rounded-2xl text-xl font-bold">
                      <span lang={htmlLang(l.code)}>{l.native}</span>
                    </button>
                  ))}
                </div>
                {onAppLanguage && (
                  <div className="space-y-2 border-t border-line pt-4">
                    <p className="field-label">{t("onboard.appLanguage")}</p>
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("onboard.appLanguageGroup")}>
                      {appOptions.map((code) => (
                        <button key={code} role="radio" aria-checked={appLanguage === code} className="chip" onClick={() => setAppChoice(code)}>
                          <span lang={htmlLang(code)}>{nativeName(code)}</span>
                        </button>
                      ))}
                      <button className="chip" onClick={() => setAppSheet(true)}><Languages size={18} aria-hidden /> {t("onboard.appLanguageOther")}</button>
                    </div>
                  </div>
                )}
                <div className="action-bar action-bar-panel">
                  <button className="btn btn-wide" onClick={() => { onAppLanguage?.(appLanguage); setStep(2); }}>{t("common.next")}</button>
                </div>
                {appSheet && (
                  <LanguageSheet title={t("sheet.appLanguage")} value={appLanguage} onChoose={(code) => { setAppChoice(code); setAppSheet(false); }} onClose={() => setAppSheet(false)} />
                )}
              </>
            )}
            {step === 2 && (
              <>
                <h1 className="text-3xl font-extrabold">{t("onboard.age", { name })}</h1>
                <p className="text-muted">{t("onboard.ageNote")}</p>
                <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label={t("onboard.ageGroup")}>
                  {AGES.map((a) => (
                    <button key={a} role="radio" aria-checked={draft.age === a} onClick={() => setDraft({ ...draft, age: a })} className="chip h-16 justify-center rounded-2xl text-2xl font-extrabold">{a}</button>
                  ))}
                </div>
                <div className="action-bar action-bar-panel">
                  <button className="btn btn-wide" onClick={() => onDone({ ...draft, name: draft.name.trim() })}>{editing ? t("onboard.save") : t("onboard.start")}</button>
                </div>
              </>
            )}
          </motion.section>
        </AnimatePresence>
      </div>
    </div>
  );
}
