"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Keyboard, Loader2, Mic, RotateCcw, Square } from "lucide-react";
import { motion } from "motion/react";
import { ApiError, checkRetellingRemote, transcribePieces } from "@/lib/client/api";
import type { RetellingCheck } from "@/lib/teachback/check";
import { MicrophoneError, startRecording, type Recording } from "@/lib/client/recorder";
import { Sticker } from "@/components/ui/Sticker";
import { heroLines } from "@/lib/hero-lines";
import { HeroLine } from "./HeroLine";
import { AskBack } from "./AskBack";
import type { StepProps } from "./types";
import { useT } from "@/lib/i18n";

type State =
  | { name: "ready" }
  | { name: "recording"; seconds: number }
  | { name: "writing" }
  | { name: "typing" }
  | { name: "done"; text: string; spoken: boolean; check: RetellingCheck | "checking" | "failed" };

const MAX_SECONDS = 75;

/**
 * The core moment: the child becomes the teacher and tells the story back, by voice (Saaras writes it
 * down) or typing. Sarvam Prism then checks which parts they taught.
 */
export function TeachStep({ kit, host, language, lang, voice, childName, onTrace, onNext, onResult }: StepProps & { onResult: (told: number, total: number) => void }) {
  const t = useT();
  const [state, setState] = useState<State>({ name: "ready" });
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recording = useRef<Recording | null>(null);

  useEffect(() => () => void recording.current?.stop(), []);
  useEffect(() => {
    if (state.name !== "recording") return;
    const timer = setInterval(() => setState((s) => (s.name === "recording" ? { ...s, seconds: s.seconds + 1 } : s)), 1000);
    return () => clearInterval(timer);
  }, [state.name]);

  const check = async (text: string, spoken: boolean) => {
    setState({ name: "done", text, spoken, check: "checking" });
    try {
      const result = await checkRetellingRemote(text, kit.events);
      onTrace(result.trace);
      setState({ name: "done", text, spoken, check: result.check });
      onResult(result.check.onTopic ? result.check.told : 0, result.check.total);
    } catch (err) {
      if (err instanceof ApiError) onTrace(err.trace);
      setState({ name: "done", text, spoken, check: "failed" });
    }
  };

  const stopAndWrite = async () => {
    const pieces = (await recording.current?.stop()) ?? [];
    recording.current = null;
    if (pieces.length === 0) {
      setError(t("teach.nothing"));
      return setState({ name: "ready" });
    }
    setState({ name: "writing" });
    try {
      const { text, trace } = await transcribePieces(pieces, language);
      onTrace(trace);
      if (!text) {
        setError(t("teach.unclear"));
        return setState({ name: "ready" });
      }
      void check(text, true);
    } catch (err) {
      if (err instanceof ApiError) onTrace(err.trace);
      setError(err instanceof ApiError && err.status === 402 ? t("error.credits") : err instanceof ApiError && err.status === 429 ? t("error.busy") : t("common.somethingWrong"));
      setState({ name: "ready" });
    }
  };

  const start = async () => {
    setError(null);
    try {
      recording.current = await startRecording({ maxMs: MAX_SECONDS * 1000, onAutoStop: () => void stopAndWrite() });
      setState({ name: "recording", seconds: 0 });
    } catch (err) {
      setError(err instanceof MicrophoneError ? t(err.kind === "denied" ? "error.allowMic" : "error.cantRecord") : t("teach.noMic"));
    }
  };

  const again = () => {
    setError(null);
    setTyped("");
    setState({ name: "ready" });
  };

  return (
    <section className="flex flex-1 flex-col gap-5" aria-label={t("teach.label")}>
      <h1 className="text-3xl font-extrabold">{t("teach.title")}</h1>
      {state.name !== "done" && (
        <HeroLine voice={voice} emoji={host.emoji} name={host.name} text={`${childName}! ${heroLines(language).teach}`} language={language} lang={lang} onTrace={onTrace} />
      )}
      {error && <p className="alert" role="alert">{error}</p>}

      {(state.name === "ready" || state.name === "recording" || state.name === "writing") && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-4">
          {state.name === "ready" && (
            <>
              <button onClick={start} className="relative grid h-36 w-36 place-items-center rounded-full bg-rose text-on-lamp shadow-[0_8px_0_var(--color-rose-edge)] transition-transform active:translate-y-1.5 active:shadow-[0_2px_0_var(--color-rose-edge)]" aria-label={t("teach.start")}>
                <Mic size={60} strokeWidth={2.4} aria-hidden />
              </button>
              <p className="text-xl font-bold">{t("teach.tap")}</p>
              <button className="link inline-flex items-center gap-1.5" onClick={() => { setError(null); setState({ name: "typing" }); }}><Keyboard size={18} aria-hidden /> {t("teach.typeInstead")}</button>
            </>
          )}
          {state.name === "recording" && (
            <>
              <div className="relative grid h-36 w-36 place-items-center">
                <motion.span className="absolute inset-0 rounded-full bg-rose/30" animate={{ scale: [1, 1.35, 1] }} transition={{ duration: 1.4, repeat: Infinity }} aria-hidden />
                <span className="relative grid h-28 w-28 place-items-center rounded-full bg-rose text-on-lamp"><Mic size={48} strokeWidth={2.4} aria-hidden /></span>
              </div>
              <p className="flex items-center gap-2 text-xl font-bold" role="status"><span className="rec-dot" aria-hidden />
                <span data-testid="rec-time">0:{String(state.seconds).padStart(2, "0")} / 1:{String(MAX_SECONDS - 60).padStart(2, "0")}</span>
              </p>
              <button className="btn" onClick={() => void stopAndWrite()}><Square size={20} fill="currentColor" aria-hidden /> {t("teach.done")}</button>
            </>
          )}
          {state.name === "writing" && (
            <p className="flex items-center gap-3 text-xl font-bold" role="status"><Loader2 className="spin" aria-hidden /> {t("teach.writing")}</p>
          )}
        </div>
      )}

      {state.name === "typing" && (
        <div className="flex flex-1 flex-col gap-3">
          <textarea className="input story-text flex-1 text-lg" rows={6} lang={lang} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t("teach.writeHere")} aria-label={t("teach.yourRetelling")} />
          <div className="flex gap-3">
            <button className="btn flex-1" disabled={typed.trim().length < 5} onClick={() => void check(typed.trim(), false)}>{t("teach.finishTyping")}</button>
            <button className="btn btn-ghost" onClick={() => setState({ name: "ready" })}><Mic size={20} aria-hidden /> {t("teach.useMic")}</button>
          </div>
        </div>
      )}

      {state.name === "done" && (
        <div className="flex flex-1 flex-col gap-4">
          <div>
            <p className="field-label">{state.spoken ? t("teach.youSaid") : t("teach.youWrote")}</p>
            <p className="panel story-text mt-1 p-4 text-lg" lang={lang} data-testid="retelling">{state.text}</p>
          </div>
          {state.check === "checking" && <p className="flex items-center gap-3 text-lg font-bold" role="status"><Loader2 className="spin" aria-hidden /> {t("teach.checking")}</p>}
          {state.check === "failed" && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="alert flex-1" role="alert">{t("teach.checkFailed")}</p>
              <button className="btn btn-small" onClick={() => void check(state.text, state.spoken)}>{t("teach.checkAgain")}</button>
            </div>
          )}
          {typeof state.check === "object" && <Taught check={state.check} kit={kit} emoji={host.emoji} language={language} lang={lang} />}
          <div className="mt-auto flex gap-3">
            {typeof state.check === "object" && <button className="btn flex-1" onClick={onNext}>{t("teach.finish")}</button>}
            <button className="btn btn-ghost" onClick={again}><RotateCcw size={20} aria-hidden /> {t("teach.again")}</button>
          </div>
        </div>
      )}
    </section>
  );
}

/** Told parts get a tick; missed parts become questions for the parent, in the home language. Never a red "wrong". */
function Taught({ check, kit, emoji, language, lang }: { check: RetellingCheck; kit: StepProps["kit"]; emoji: string; language: string; lang: string }) {
  const t = useT();
  const told = new Set(check.events.filter((e) => e.told).map((e) => e.id));
  const missed = kit.events.filter((e) => !told.has(e.id));
  const headline = !check.onTopic
    ? t("teach.different")
    : check.told === check.total
      ? t("teach.every")
      : check.told === 0
        ? t("teach.goodTry")
        : t("teach.some", { told: check.told, total: check.total });
  return (
    <div className="space-y-3" data-testid="teach-result">
      <div className="flex items-center gap-3">
        <Sticker emoji={emoji} size={72} mood={check.onTopic && check.told > 0 ? "happy" : "thinking"} />
        <p className="text-2xl font-extrabold" data-testid="told-count">{headline}</p>
      </div>
      <ul className="space-y-2">
        {kit.events.filter((e) => told.has(e.id)).map((e) => (
          <li key={e.id} className="told story-text flex items-start gap-2" lang={lang}><Check className="mt-1 shrink-0 text-mint" size={20} strokeWidth={3} aria-hidden /> {e.childText}</li>
        ))}
      </ul>
      {missed.length > 0 && (
        <div className="hint space-y-1">
          <p className="story-text font-bold" lang={lang}>{heroLines(language).askMissed}</p>
          <ul className="list-disc space-y-1 pl-5">
            {missed.map((e) => <AskBack key={e.id} event={e} language={language} lang={lang} testId="ask-back" />)}
          </ul>
        </div>
      )}
    </div>
  );
}
