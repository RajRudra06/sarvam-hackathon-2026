"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { AGES, AVATARS, type Profile } from "@/lib/client/profiles";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";

type Draft = Omit<Profile, "id">;

/**
 * Three short questions, one per screen, for a grown-up setting up a child: name + animal, home language,
 * age. With `initial`, the same questions change an existing child (from the grown-ups' area).
 */
export function Onboarding({ onDone, onCancel, initial }: { onDone: (draft: Draft) => void; onCancel?: () => void; initial?: Draft }) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(initial ?? { name: "", avatar: AVATARS[0], language: "hi-IN", age: 8 });
  const editing = !!initial;
  const name = draft.name.trim() || "your child";

  const back = () => (step === 0 ? onCancel?.() : setStep(step - 1));

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 py-6">
      <header className="flex items-center justify-between gap-4">
        {step > 0 || onCancel ? (
          <button className="icon-btn" onClick={back} aria-label="Back"><ArrowLeft size={22} strokeWidth={2.6} /></button>
        ) : (
          <span className="text-xl font-extrabold" lang="hi">कहानी <span className="text-lamp">साथी</span></span>
        )}
        <ol className="flex gap-2" aria-label={`Question ${step + 1} of 3`}>
          {[0, 1, 2].map((i) => <li key={i} className={`h-2.5 rounded-full transition-all ${i === step ? "w-8 bg-lamp" : "w-2.5 bg-line"}`} />)}
        </ol>
        <span className="w-12" />
      </header>

      <div className="grid flex-1 content-start items-center gap-5 py-5 md:content-center md:grid-cols-2 md:gap-8 md:py-8">
        <div className="flex items-center justify-center gap-3 md:flex-col">
          <div className="md:hidden"><Sticker emoji={draft.avatar} size={96} label={`${name}'s animal`} /></div>
          <div className="hidden md:block"><Sticker emoji={draft.avatar} size={240} label={`${name}'s animal`} /></div>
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
                <h1 className="text-3xl font-extrabold">{editing ? `Change ${initial.name}` : "Who's reading tonight?"}</h1>
                <label className="block space-y-2">
                  <span className="field-label">Child&apos;s first name</span>
                  <input className="input text-2xl font-bold" value={draft.name} maxLength={40} autoFocus placeholder="Aarav" onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </label>
                <div className="space-y-2">
                  <p className="field-label">Pick an animal friend</p>
                  <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label="Animal friend">
                    {AVATARS.map((a) => (
                      <button key={a} role="radio" aria-checked={draft.avatar === a} aria-label={`Animal ${a}`} onClick={() => setDraft({ ...draft, avatar: a })} className={`grid aspect-square place-items-center rounded-2xl border-2 text-3xl transition-transform active:scale-95 ${draft.avatar === a ? "border-lamp bg-surface-3" : "border-transparent bg-surface-2"}`}>
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
                <button className="btn btn-wide" disabled={!draft.name.trim()} onClick={() => setStep(1)}>Next</button>
              </>
            )}
            {step === 1 && (
              <>
                <h1 className="text-3xl font-extrabold">Which language do you speak at home?</h1>
                <p className="text-muted">The story&apos;s hero will talk to {name} in it. You can change it any time.</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Home language">
                  {SPOKEN_LANGUAGES.map((l) => (
                    <button key={l.code} role="radio" aria-checked={draft.language === l.code} onClick={() => setDraft({ ...draft, language: l.code })} className="chip h-auto min-h-[3.5rem] justify-center rounded-2xl text-xl font-bold">
                      <span lang={htmlLang(l.code)}>{l.native}</span>
                    </button>
                  ))}
                </div>
                <button className="btn btn-wide" onClick={() => setStep(2)}>Next</button>
              </>
            )}
            {step === 2 && (
              <>
                <h1 className="text-3xl font-extrabold">How old is {name}?</h1>
                <p className="text-muted">So the hero uses the right words and the right quiz.</p>
                <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Age">
                  {AGES.map((a) => (
                    <button key={a} role="radio" aria-checked={draft.age === a} onClick={() => setDraft({ ...draft, age: a })} className="chip h-16 justify-center rounded-2xl text-2xl font-extrabold">{a}</button>
                  ))}
                </div>
                <button className="btn btn-wide" onClick={() => onDone({ ...draft, name: draft.name.trim() })}>{editing ? "Save" : "Start reading"}</button>
              </>
            )}
          </motion.section>
        </AnimatePresence>
      </div>
    </div>
  );
}
