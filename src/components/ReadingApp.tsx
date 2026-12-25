"use client";

import { useEffect, useState } from "react";
import type { PageKit } from "@/lib/pagekit/schema";
import type { TraceEntry } from "@/lib/sarvam/client";
import { ApiError, buildKit, scanPages, shrinkImage, type ScanProgress } from "@/lib/client/api";
import type { SamplePage } from "@/lib/client/samples";
import { DEFAULT_SETTINGS, htmlLang, loadSettings, saveSettings, type Settings } from "@/lib/client/settings";
import { SettingsBar } from "./SettingsBar";
import { PageInput } from "./PageInput";
import { ConfirmPages } from "./ConfirmPages";
import { KitView } from "./KitView";
import { BehindTheScenes } from "./BehindTheScenes";

type Phase =
  | { name: "input" }
  | { name: "scanning"; progress: ScanProgress }
  | { name: "confirm"; pages: string[]; bookLanguage: string }
  | { name: "building"; pages: string[]; bookLanguage: string }
  | { name: "kit"; kit: PageKit };

export function ReadingApp() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [phase, setPhase] = useState<Phase>({ name: "input" });
  const [error, setError] = useState<string | null>(null);
  const [trace, setTrace] = useState<TraceEntry[]>([]);
  const [seconds, setSeconds] = useState(0);

  const [ready, setReady] = useState(false);

  // Saved settings are read after the first render, so the server and browser render the same page.
  // `ready` marks the page as interactive (end-to-end tests wait for it before tapping).
  useEffect(() => {
    setSettings(loadSettings());
    setReady(true);
  }, []);

  const busy = phase.name === "scanning" || phase.name === "building";
  useEffect(() => {
    if (!busy) return;
    setSeconds(0);
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [busy, phase.name]);

  const changeSettings = (next: Settings) => {
    setSettings(next);
    saveSettings(next);
  };

  const fail = (err: unknown, back: Phase) => {
    if (err instanceof ApiError) setTrace((t) => [...t, ...err.trace]);
    setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    setPhase(back);
  };

  const scan = async (pages: { name: string; data: Blob }[], bookLanguage: string) => {
    setError(null);
    setPhase({ name: "scanning", progress: { stage: "uploading" } });
    try {
      const result = await scanPages(pages, bookLanguage, { onProgress: (progress) => setPhase({ name: "scanning", progress }) });
      setTrace((t) => [...t, ...result.trace]);
      setPhase({ name: "confirm", pages: result.pages.map((p) => p.text), bookLanguage });
    } catch (err) {
      fail(err, { name: "input" });
    }
  };

  const onPhotos = async (files: File[]) => {
    try {
      const shrunk = await Promise.all(files.map(async (f, i) => ({ name: f.name || `page-${i + 1}.jpg`, data: await shrinkImage(f) })));
      await scan(shrunk, settings.bookLanguage);
    } catch (err) {
      fail(err, { name: "input" });
    }
  };

  const onSample = async (sample: SamplePage) => {
    try {
      const response = await fetch(sample.file);
      if (!response.ok) throw new Error("Could not load the sample page.");
      await scan([{ name: sample.file.split("/").pop()!, data: await response.blob() }], sample.bookLanguage);
    } catch (err) {
      fail(err, { name: "input" });
    }
  };

  const build = async (pages: string[], bookLanguage: string) => {
    setError(null);
    setPhase({ name: "building", pages, bookLanguage });
    try {
      const result = await buildKit({ pages, childLanguage: settings.childLanguage, childAge: settings.childAge, bookLanguage });
      setTrace((t) => [...t, ...result.trace]);
      setPhase({ name: "kit", kit: result.kit });
    } catch (err) {
      fail(err, { name: "confirm", pages, bookLanguage });
    }
  };

  const restart = () => {
    setError(null);
    setTrace([]);
    setPhase({ name: "input" });
  };

  return (
    <main className="mx-auto max-w-2xl space-y-4 px-4 py-6" data-ready={ready || undefined}>
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Kahani Saathi</h1>
          <p className="opacity-70">Your child&apos;s story, retold at home in your language.</p>
        </div>
        {phase.name !== "input" && !busy && <button className="btn btn-quiet" onClick={restart}>New page</button>}
      </header>

      {(phase.name === "input" || phase.name === "confirm") && <SettingsBar settings={settings} onChange={changeSettings} />}

      {error && <p className="alert" role="alert">{error}</p>}

      {phase.name === "input" && <PageInput onPhotos={onPhotos} onSample={onSample} onTyped={(text) => setPhase({ name: "confirm", pages: [text], bookLanguage: settings.bookLanguage })} />}

      {phase.name === "scanning" && (
        <section className="card busy" role="status">
          <span className="spinner" aria-hidden />
          {phase.progress.stage === "uploading" ? "Sending your page…" : `Reading your page… ${seconds} s`}
        </section>
      )}

      {phase.name === "confirm" && <ConfirmPages pages={phase.pages} lang={htmlLang(phase.bookLanguage)} onConfirm={(pages) => build(pages, phase.bookLanguage)} onBack={restart} />}

      {phase.name === "building" && (
        <section className="card busy" role="status">
          <span className="spinner" aria-hidden />
          Getting your story friend ready… {seconds} s
        </section>
      )}

      {phase.name === "kit" && <KitView kit={phase.kit} language={settings.childLanguage} lang={htmlLang(settings.childLanguage)} onTrace={(t) => setTrace((all) => [...all, ...t])} />}

      <BehindTheScenes trace={trace} />

      <footer className="pt-4 text-center text-xs opacity-60">Reads pages with Sarvam Document AI, writes the story kit with Sarvam 105B, speaks it with Bulbul, listens with Saaras and checks the retelling with Sarvam Prism.</footer>
    </main>
  );
}
