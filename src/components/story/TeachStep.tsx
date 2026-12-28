"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Keyboard, Loader2, Mic, RotateCcw, Square, Users } from "lucide-react";
import { motion } from "motion/react";
import { ApiError, checkRetellingRemote, writeDownRetelling } from "@/lib/client/api";
import type { RetellingCheck } from "@/lib/teachback/check";
import { MicrophoneError, startRecording, type Recording } from "@/lib/client/recorder";
import { Sticker } from "@/components/ui/Sticker";
import { heroLines } from "@/lib/hero-lines";
import { HeroLine } from "./HeroLine";
import { AskBack } from "./AskBack";
import type { StepProps } from "./types";
import type { Taught as TaughtResult } from "@/lib/client/shelf";
import { useT } from "@/lib/i18n";

type State =
  | { name: "ready" }
  | { name: "recording"; seconds: number }
  | { name: "writing" }
  | { name: "typing" }
  /** `text` is what the grown-up reads; `heard` is the raw words Prism checks (only when Dictate cleaned them up). */
  | { name: "done"; text: string; heard?: string; spoken: boolean; check: RetellingCheck | "checking" | "failed" };

const MAX_SECONDS = 75;

type Audience = "hero" | "family";

/**
 * The core moment: the child becomes the teacher and tells the story back, by voice (Dictate writes it
 * down, with the story's names; Saaras if Dictate is down) or typing. Sarvam Prism then checks which
 * parts they taught, from the raw words, so the clean-up can never add credit.
 *
 * Who listens is the child's choice. "My family": a grown-up hears it and gets questions about the parts
 * left out. "The hero": the hero can't remember its own story and the child teaches it alone (learning
 * by teaching works with a character too); the hero then asks about the missing parts itself, and the
 * grown-ups find a note on the shelf later.
 */
export function TeachStep({ kit, host, language, lang, voice, childName, onTrace, onNext, onResult }: StepProps & { onResult: (taught: Omit<TaughtResult, "at">) => void }) {
  const t = useT();
  const lines = heroLines(language);
  const [audience, setAudience] = useState<Audience | null>(null);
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

  const check = async (text: string, spoken: boolean, heard?: string) => {
    setState({ name: "done", text, heard, spoken, check: "checking" });
    try {
      const result = await checkRetellingRemote(heard ?? text, kit.events);
      onTrace(result.trace);
      setState({ name: "done", text, heard, spoken, check: result.check });
      const told = new Set(result.check.onTopic ? result.check.events.filter((e) => e.told).map((e) => e.id) : []);
      onResult({ told: told.size, total: result.check.total, to: audience ?? "family", missed: kit.events.filter((e) => !told.has(e.id)).map((e) => e.id) });
    } catch (err) {
      if (err instanceof ApiError) onTrace(err.trace);
      setState({ name: "done", text, heard, spoken, check: "failed" });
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
      const names = [host.name, ...kit.characters.map((c) => c.name)];
      const { transcript, text, trace } = await writeDownRetelling(pieces, language, names, { onTrace });
      onTrace(trace);
      if (!transcript) {
        setError(t("teach.unclear"));
        return setState({ name: "ready" });
      }
      void check(text || transcript, true, text && text !== transcript ? transcript : undefined);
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

  const nameOf = <span lang={lang}>{host.name}</span>;
  if (!audience)
    return (
      <section className="flex flex-1 flex-col gap-5" aria-label={t("teach.label")}>
        <h1 className="text-3xl font-extrabold">{t("teach.title")}</h1>
        <HeroLine voice={voice} emoji={host.emoji} name={host.name} text={`${childName}! ${lines.teachWho}`} language={language} lang={lang} onTrace={onTrace} autoPlay />
        <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label={t("teach.who")}>
          <button className="answer min-h-[6.5rem] gap-4" onClick={() => setAudience("hero")}>
            <Sticker emoji={host.emoji} size={64} />
            <span>
              <span className="block text-xl font-extrabold">{t.rich("teach.toHero", { name: nameOf })}</span>
              <span className="text-base font-semibold text-muted">{t.rich("teach.toHeroNote", { name: nameOf })}</span>
            </span>
          </button>
          <button className="answer min-h-[6.5rem] gap-4" onClick={() => setAudience("family")}>
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-lamp text-on-lamp"><Users size={32} aria-hidden /></span>
            <span>
              <span className="block text-xl font-extrabold">{t("teach.toFamily")}</span>
              <span className="text-base font-semibold text-muted">{t("teach.toFamilyNote")}</span>
            </span>
          </button>
        </div>
      </section>
    );

  return (
    <section className="flex flex-1 flex-col gap-5" aria-label={t("teach.label")}>
      <h1 className="text-3xl font-extrabold">{audience === "hero" ? t.rich("teach.toHero", { name: nameOf }) : t("teach.title")}</h1>
      {state.name !== "done" && (
        <HeroLine key={audience} voice={voice} emoji={host.emoji} name={host.name} text={`${childName}! ${audience === "hero" ? lines.teachHero : lines.teach}`} language={language} lang={lang} onTrace={onTrace} autoPlay />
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
          <div className="action-bar flex gap-3">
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
            {state.heard && (
              <details className="mt-2 text-muted" data-testid="exact-words">
                <summary className="cursor-pointer font-bold">{t("teach.exactWords")}</summary>
                <p className="story-text mt-1" lang={lang}>{state.heard}</p>
              </details>
            )}
          </div>
          {state.check === "checking" && <p className="flex items-center gap-3 text-lg font-bold" role="status"><Loader2 className="spin" aria-hidden /> {t("teach.checking")}</p>}
          {state.check === "failed" && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="alert flex-1" role="alert">{t("teach.checkFailed")}</p>
              <button className="btn btn-small" onClick={() => void check(state.text, state.spoken, state.heard)}>{t("teach.checkAgain")}</button>
            </div>
          )}
          {typeof state.check === "object" && <Taught check={state.check} kit={kit} host={host} voice={voice} audience={audience} language={language} lang={lang} onTrace={onTrace} />}
          <div className="action-bar flex gap-3">
            {typeof state.check === "object" && <button className="btn flex-1" onClick={onNext}>{t("teach.finish")}</button>}
            <button className="btn btn-ghost" onClick={again}><RotateCcw size={20} aria-hidden /> {t("teach.again")}</button>
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * Told parts get a tick. Missed parts become questions in the home language: for the parent when the
 * family listened, or asked by the hero itself when the child taught the hero. Never a red "wrong".
 */
function Taught({ check, kit, host, voice, audience, language, lang, onTrace }: { check: RetellingCheck; kit: StepProps["kit"]; host: StepProps["host"]; voice: StepProps["voice"]; audience: Audience; language: string; lang: string; onTrace: StepProps["onTrace"] }) {
  const emoji = host.emoji;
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
      {missed.length > 0 && audience === "hero" && check.onTopic && (
        <div data-testid="hero-wonders">
          <HeroLine voice={voice} emoji={host.emoji} name={host.name} text={`${heroLines(language).heroWonders} ${missed.map((e) => e.askBackHome ?? e.askBack).join(" ")}`} language={language} lang={lang} onTrace={onTrace} autoPlay />
        </div>
      )}
      {missed.length > 0 && audience === "family" && (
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
