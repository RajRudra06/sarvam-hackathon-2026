"use client";

import { ArrowLeft, Camera, Check } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { StepStrip } from "@/components/ui/StepStrip";

/** Every design token and component state on one page, to check the look before building screens. */
const SWATCHES = ["night", "dusk", "surface", "surface-2", "ink", "muted", "lamp", "rose", "mint", "amber"];

export default function Styleguide() {
  return (
    <main className="mx-auto max-w-5xl space-y-10 px-5 py-10">
      <header>
        <p className="text-muted">Kahani Saathi design system</p>
        <h1 className="text-5xl font-extrabold">Bedtime sky</h1>
      </header>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Colours</h2>
        <div className="grid grid-cols-5 gap-3 sm:grid-cols-10">
          {SWATCHES.map((s) => (
            <div key={s} className="space-y-1 text-center text-sm">
              <div className="h-14 rounded-2xl border border-line" style={{ background: `var(--color-${s})` }} />
              <span className="text-muted">{s}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-2xl font-bold">Type, one Baloo per script</h2>
          <p className="story-text text-xl" lang="mr">कावळ्याला खूप तहान लागली होती. त्याला एक माठ दिसला.</p>
          <p className="story-text text-xl" lang="ta">காகத்துக்கு மிகவும் தாகமாக இருந்தது.</p>
          <p className="story-text text-xl" lang="ml">കാക്കയ്ക്ക് വല്ലാതെ ദാഹിച്ചു.</p>
          <p className="story-text text-xl" lang="bn">কাকটার খুব তেষ্টা পেয়েছিল।</p>
          <p className="story-text text-xl" lang="en">The crow was very thirsty.</p>
        </div>
        <div className="space-y-3">
          <h2 className="text-2xl font-bold">The hero sticker</h2>
          <div className="flex flex-wrap items-end gap-4">
            <Sticker emoji="🐦‍⬛" size={120} label="Crow, idle" />
            <Sticker emoji="🐦‍⬛" size={120} mood="happy" label="Crow, happy" />
            <Sticker emoji="🐇" size={100} label="Rabbit" />
            <Sticker emoji="🦌" size={100} label="Deer (static)" />
            <Sticker emoji="👵" size={100} label="Grandmother (static)" />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Buttons</h2>
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn">Tell me the story</button>
          <button className="btn btn-rose"><Camera size={22} strokeWidth={2.6} /> Snap a page</button>
          <button className="btn btn-ghost">Type it instead</button>
          <button className="btn" disabled>Disabled</button>
          <button className="btn btn-small">Small</button>
          <button className="icon-btn" aria-label="Back"><ArrowLeft size={22} strokeWidth={2.6} /></button>
          <SpeakButton state="idle" onClick={() => {}} label="Listen" />
          <SpeakButton state="playing" onClick={() => {}} label="Pause" />
          <SpeakButton state="idle" size="small" onClick={() => {}} label="Listen" />
        </div>
        <div className="flex flex-wrap gap-2">
          {["हिन्दी", "मराठी", "বাংলা", "தமிழ்", "తెలుగు", "ಕನ್ನಡ", "മലയാളം", "ગુજરાતી", "ਪੰਜਾਬੀ", "ଓଡ଼ିଆ", "English"].map((l, i) => (
            <button key={l} className="chip" aria-pressed={i === 1}>{l}</button>
          ))}
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <h2 className="text-2xl font-bold">Hero speaking</h2>
          <div className="flex items-center gap-3">
            <button className="icon-btn" aria-label="Back"><ArrowLeft size={22} strokeWidth={2.6} /></button>
            <StepStrip steps={["Meet", "Story", "Play", "Quiz", "Teach"]} current={1} />
            <span className="chip" lang="mr">मराठी</span>
          </div>
          <p className="bubble story-text" lang="mr">नमस्कार मित्रा! मी कावळा. आज मी तुला माझी गोष्ट सांगणार आहे.</p>
          <div className="panel space-y-2 p-5">
            <p className="field-label">Page text</p>
            <textarea className="input" rows={3} defaultValue="It was a hot summer day. A crow had been flying for a long time." />
          </div>
        </div>
        <div className="space-y-3">
          <h2 className="text-2xl font-bold">Answers and feedback</h2>
          <button className="answer" lang="mr">कारण तो खूप वेळ उडत होता</button>
          <button className="answer" data-state="right" lang="mr"><Check className="text-mint" strokeWidth={3} /> कारण तो खूप वेळ उडत होता</button>
          <button className="answer" data-state="try" lang="mr">कारण तो झोपला होता</button>
          <button className="answer" data-state="dim" lang="mr">कारण तो खेळत होता</button>
          <p className="hint">Almost! Look at the second picture again, then try once more.</p>
          <p className="told" lang="mr">कावळा खूप तहानलेला होता.</p>
          <p className="alert" role="alert">The page couldn&apos;t be read. Try a brighter photo.</p>
        </div>
      </section>
    </main>
  );
}
