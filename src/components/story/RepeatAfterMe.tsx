"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Loader2, Mic, Square, Star } from "lucide-react";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { useSpeech } from "@/lib/client/useSpeech";
import { ApiError, transcribePieces } from "@/lib/client/api";
import { MicrophoneError, startRecording, type Recording } from "@/lib/client/recorder";
import { sayMatch, sayResult, type SayResult } from "@/lib/repeat/match";
import type { TraceEntry } from "@/lib/sarvam/client";
import { useT } from "@/lib/i18n";

type Turn =
  | { name: "ready" }
  | { name: "recording" }
  | { name: "writing" }
  | { name: "heard"; text: string; result: SayResult };

/** At most this long to say one sentence; then the recording stops by itself. */
const MAX_SAY_MS = 15_000;

/**
 * "Repeat after me": the book's own sentences, one at a time, in the book's language. The hero reads
 * a sentence (Bulbul), the child says it back (Saaras writes it down), and the app says "Perfect!" or
 * "Almost! Once more?" from how many of the book's words came back in order. Never "wrong".
 */
export function RepeatAfterMe({ sentences, language, lang, voice, hostName, onTrace, onDone, doneLabel }: {
  sentences: string[];
  /** The book's language: the hero reads in it and Saaras listens in it. */
  language: string;
  lang: string;
  voice: "female" | "male";
  hostName: string;
  onTrace: (t: TraceEntry[]) => void;
  onDone: (said: number, total: number) => void;
  /** What the last sentence's button says: where the story goes next. */
  doneLabel: string;
}) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [turn, setTurn] = useState<Turn>({ name: "ready" });
  const [best, setBest] = useState<Record<number, SayResult>>({});
  const [error, setError] = useState<string | null>(null);
  const speech = useSpeech(language, onTrace, voice);
  const recording = useRef<Recording | null>(null);
  const sentence = sentences[index];
  const perfect = Object.values(best).filter((r) => r === "perfect").length;

  useEffect(() => () => void recording.current?.stop(), []);

  const go = (next: number) => {
    speech.stop();
    void recording.current?.stop();
    recording.current = null;
    setError(null);
    setTurn({ name: "ready" });
    setIndex(next);
  };

  const stopAndCheck = async () => {
    const pieces = (await recording.current?.stop()) ?? [];
    recording.current = null;
    if (pieces.length === 0) {
      setError(t("repeat.nothing"));
      return setTurn({ name: "ready" });
    }
    setTurn({ name: "writing" });
    try {
      const { text, trace } = await transcribePieces(pieces, language);
      onTrace(trace);
      const result = sayResult(sayMatch(sentence, text));
      setTurn({ name: "heard", text, result });
      setBest((b) => (b[index] === "perfect" ? b : { ...b, [index]: result }));
    } catch (err) {
      if (err instanceof ApiError) onTrace(err.trace);
      setError(t("repeat.unclear"));
      setTurn({ name: "ready" });
    }
  };

  const say = async () => {
    speech.stop();
    setError(null);
    try {
      recording.current = await startRecording({ maxMs: MAX_SAY_MS, onAutoStop: () => void stopAndCheck() });
      setTurn({ name: "recording" });
    } catch (err) {
      setError(err instanceof MicrophoneError ? t(err.kind === "denied" ? "error.allowMic" : "error.cantRecord") : t("repeat.noMic"));
    }
  };

  if (!sentence) return null;
  const last = index === sentences.length - 1;

  return (
    <div className="flex flex-1 flex-col gap-4" data-testid="repeat">
      <div className="flex items-center justify-between text-sm font-bold text-muted">
        <span>{t("repeat.sentenceOf", { n: index + 1, total: sentences.length })}</span>
        <span className="inline-flex items-center gap-1"><Star size={16} className="fill-lamp text-lamp-text" aria-hidden /> {perfect}</span>
      </div>

      <div className="panel flex flex-col gap-4 p-5">
        <p className="story-text text-2xl font-bold" lang={lang} data-testid="repeat-sentence">{sentence}</p>
        <div className="flex flex-wrap items-center gap-3">
          <SpeakButton state={speech.state} onClick={() => speech.toggle(sentence)} label={t("repeat.readsIt", { name: hostName })} size="small" />
          <span className="text-muted">{t("repeat.listenFirst", { name: hostName })}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {turn.name === "recording" ? (
            <button className="btn btn-small btn-rose" onClick={() => void stopAndCheck()}><Square size={18} aria-hidden /> {t("repeat.done")}</button>
          ) : (
            <button className="btn btn-small" onClick={() => void say()} disabled={turn.name === "writing"}><Mic size={20} aria-hidden /> {t("repeat.sayIt")}</button>
          )}
          <span className="text-muted">{turn.name === "recording" ? <span className="inline-flex items-center gap-2"><span className="rec-dot" aria-hidden /> {t("repeat.listening")}</span> : t("repeat.nowYou")}</span>
        </div>
        {turn.name === "writing" && <p className="flex items-center gap-2 text-muted" role="status"><Loader2 className="spin" size={20} aria-hidden /> {t("repeat.carefully")}</p>}
        {turn.name === "heard" && (
          <div className={turn.result === "perfect" ? "told" : "hint"} role="status" data-testid="repeat-result">
            <p className="flex items-center gap-2 text-lg font-extrabold">
              {turn.result === "perfect" ? <><Check className="text-mint" size={22} strokeWidth={3} aria-hidden /> {t("repeat.perfect")}</> : turn.result === "almost" ? t("repeat.almost") : t("repeat.again")}
            </p>
            <p className="story-text text-muted">{t.rich("repeat.heard", { text: <span lang={lang}>{turn.text || "…"}</span> })}</p>
          </div>
        )}
        {error && <p className="hint" role="alert">{error}</p>}
      </div>

      <div className="flex items-center justify-between gap-3">
        <button className="icon-btn" onClick={() => go(index - 1)} disabled={index === 0} aria-label={t("repeat.previous")}><ChevronLeft size={24} /></button>
        <ol className="flex flex-wrap justify-center gap-1.5" aria-label={t("repeat.sentenceOf", { n: index + 1, total: sentences.length })}>
          {sentences.map((_, i) => (
            <li key={i} className={`h-2.5 rounded-full transition-all ${i === index ? "w-6 bg-lamp" : best[i] === "perfect" ? "w-2.5 bg-mint" : best[i] ? "w-2.5 bg-amber" : "w-2.5 bg-line"}`} />
          ))}
        </ol>
        <button className="icon-btn" onClick={() => go(index + 1)} disabled={last} aria-label={t("repeat.skip")}><ChevronRight size={24} /></button>
      </div>
      <div className="action-bar">
        <button className="btn btn-wide" onClick={() => (last ? onDone(perfect, sentences.length) : go(index + 1))}>
          {last ? doneLabel : t("repeat.next")}
        </button>
      </div>
    </div>
  );
}
