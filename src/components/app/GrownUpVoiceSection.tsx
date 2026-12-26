"use client";

import { useEffect, useRef, useState } from "react";
import { Heart, Mic, Play, Square, Trash2 } from "lucide-react";
import { deleteGrownUpVoice, loadGrownUpVoice, saveGrownUpVoice, saveSampleVoice, type GrownUpVoice } from "@/lib/client/grown-up-voice";
import { MicrophoneError, startRecording, type Recording } from "@/lib/client/recorder";
import { MAX_CLIP_SECONDS, toWavClip } from "@/lib/client/wav";
import { useT } from "@/lib/i18n";

/** Voice cloning wants 10–15 s of one person speaking. */
export const MIN_CLIP_SECONDS = 10;

type Step = { name: "idle" } | { name: "recording"; seconds: number } | { name: "making" } | { name: "recorded"; clip: Blob; url: string };

/**
 * "A grown-up's voice", in the grown-ups' area: a grown-up records 10–15 s of themselves, so a page can be
 * read in their own voice ("Aai reads it", src/components/story/StoryStep.tsx). It needs their name (what
 * the child calls them) and their consent, stays on this phone, and can be deleted. A sample voice, made
 * with Bulbul and labelled as such, lets anyone try it without recording.
 */
export function GrownUpVoiceSection() {
  const t = useT();
  const [voice, setVoice] = useState<GrownUpVoice | null>(null);
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [step, setStep] = useState<Step>({ name: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const recording = useRef<Recording | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const player = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    void loadGrownUpVoice().then(setVoice);
    return () => {
      clearInterval(timer.current);
      void recording.current?.stop();
      player.current?.pause();
    };
  }, []);

  const finish = async () => {
    clearInterval(timer.current);
    const current = recording.current;
    recording.current = null;
    if (!current) return;
    setStep({ name: "making" });
    try {
      const { clip, seconds } = await toWavClip(await current.stop());
      if (seconds < MIN_CLIP_SECONDS - 0.5) {
        setError(t("voice.tooShort", { n: MIN_CLIP_SECONDS }));
        return setStep({ name: "idle" });
      }
      setStep({ name: "recorded", clip, url: URL.createObjectURL(clip) });
    } catch {
      setError(t("voice.cantRecord"));
      setStep({ name: "idle" });
    }
  };

  const record = async () => {
    setError(null);
    try {
      recording.current = await startRecording({ segmentMs: 30_000, maxMs: MAX_CLIP_SECONDS * 1000, onAutoStop: () => void finish() });
    } catch (err) {
      return setError(err instanceof MicrophoneError && err.kind === "denied" ? t("voice.allowMic") : t("voice.cantRecord"));
    }
    const started = Date.now();
    setStep({ name: "recording", seconds: 0 });
    timer.current = setInterval(() => setStep({ name: "recording", seconds: Math.floor((Date.now() - started) / 1000) }), 250);
  };

  const save = async (clip: Blob) => {
    setVoice(await saveGrownUpVoice({ name, clip, sample: false }));
    setStep({ name: "idle" });
  };

  const listen = (clip: Blob) => {
    player.current?.pause();
    player.current = new Audio(URL.createObjectURL(clip));
    void player.current.play().catch(() => undefined);
  };

  const remove = async () => {
    player.current?.pause();
    await deleteGrownUpVoice();
    setVoice(null);
    setConfirming(false);
    setConsent(false);
  };

  const ready = name.trim().length > 0 && consent;

  return (
    <section className="panel space-y-4 p-5" aria-labelledby="voice-heading" data-testid="grown-up-voice">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lamp text-on-lamp"><Heart size={24} aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h2 id="voice-heading" className="text-xl font-extrabold">{t("voice.title")}</h2>
          <p className="text-sm text-muted">{t("voice.note")}</p>
        </div>
      </div>

      {voice ? (
        <div className="space-y-3">
          <p className="text-lg font-bold" data-testid="saved-voice">
            {voice.sample ? t("voice.sampleSaved") : t("voice.saved", { name: voice.name })}
          </p>
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-small btn-ghost" onClick={() => listen(voice.clip)}><Play size={20} aria-hidden /> {t("voice.listen")}</button>
            <button className="btn btn-small btn-ghost" onClick={() => setConfirming(true)}><Trash2 size={20} aria-hidden /> {t("voice.delete")}</button>
          </div>
          {confirming && (
            <div className="hint space-y-3" role="alertdialog" aria-label={t("voice.deleteAsk")}>
              <p className="font-bold">{t("voice.deleteAsk")}</p>
              <div className="flex flex-wrap gap-3">
                <button className="btn btn-small" onClick={() => void remove()}>{t("voice.deleteYes")}</button>
                <button className="btn btn-small btn-ghost" onClick={() => setConfirming(false)}>{t("common.keep")}</button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <label className="block space-y-2">
            <span className="field-label">{t("voice.nameLabel")}</span>
            <input className="input" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder={t("voice.namePlaceholder")} />
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-lamp)]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span className="text-sm">{t("voice.consent")}</span>
          </label>
          <div className="space-y-2 rounded-2xl border-2 border-line p-4">
            <p className="field-label">{t("voice.readThis")}</p>
            <p className="story-text text-lg">{t("voice.script")}</p>
          </div>

          {step.name === "idle" && (
            <button className="btn btn-small" disabled={!ready} onClick={() => void record()}><Mic size={20} aria-hidden /> {t("voice.record", { n: MAX_CLIP_SECONDS })}</button>
          )}
          {step.name === "recording" && (
            <div className="flex flex-wrap items-center gap-3" role="status">
              <span className="text-lg font-bold">{t("voice.recording", { n: step.seconds })}</span>
              <button className="btn btn-small" disabled={step.seconds < MIN_CLIP_SECONDS} onClick={() => void finish()}><Square size={18} aria-hidden /> {t("voice.stop")}</button>
            </div>
          )}
          {step.name === "making" && <p role="status" className="font-bold">{t("voice.making")}</p>}
          {step.name === "recorded" && (
            <div className="space-y-3">
              <audio controls src={step.url} className="w-full" data-testid="voice-preview" />
              <div className="flex flex-wrap gap-3">
                <button className="btn btn-small" onClick={() => void save(step.clip)}>{t("voice.save")}</button>
                <button className="btn btn-small btn-ghost" onClick={() => setStep({ name: "idle" })}>{t("voice.again")}</button>
              </div>
            </div>
          )}
          {error && <p className="alert" role="alert">{error}</p>}

          <p className="text-sm text-muted">
            {t("voice.orSample")}{" "}
            <button className="link" onClick={async () => setVoice(await saveSampleVoice(t("voice.sampleName")))}>{t("voice.trySample")}</button>
          </p>
        </div>
      )}
    </section>
  );
}
