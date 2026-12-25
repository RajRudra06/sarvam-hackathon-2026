"use client";

import { useEffect, useRef, useState } from "react";
import type { TraceEntry } from "@/lib/sarvam/client";
import { ApiError, transcribePieces } from "@/lib/client/api";
import { MicrophoneError, startRecording, type Recording } from "@/lib/client/recorder";

type State =
  | { name: "ready" }
  | { name: "recording"; seconds: number }
  | { name: "writing" }
  | { name: "typing" }
  | { name: "done"; text: string; spoken: boolean };

const MAX_SECONDS = 75;

/** The core moment: the child teaches the story back in their own words, by voice (Saaras) or typing. */
export function TeachBack({ hostEmoji, language, lang, onTrace, onRetelling }: {
  hostEmoji: string;
  language: string;
  lang: string;
  onTrace: (trace: TraceEntry[]) => void;
  onRetelling?: (text: string) => void;
}) {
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

  const finish = (text: string, spoken: boolean) => {
    setState({ name: "done", text, spoken });
    onRetelling?.(text);
  };

  const stopAndWrite = async () => {
    const pieces = (await recording.current?.stop()) ?? [];
    recording.current = null;
    if (pieces.length === 0) {
      setError("I didn't hear anything. Try again, a little louder!");
      setState({ name: "ready" });
      return;
    }
    setState({ name: "writing" });
    try {
      const { text, trace } = await transcribePieces(pieces, language);
      onTrace(trace);
      if (!text) {
        setError("I couldn't make out the words. Try again, a little closer to the phone!");
        setState({ name: "ready" });
        return;
      }
      finish(text, true);
    } catch (err) {
      if (err instanceof ApiError) onTrace(err.trace);
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setState({ name: "ready" });
    }
  };

  const start = async () => {
    setError(null);
    try {
      recording.current = await startRecording({ maxMs: MAX_SECONDS * 1000, onAutoStop: () => void stopAndWrite() });
      setState({ name: "recording", seconds: 0 });
    } catch (err) {
      setError(err instanceof MicrophoneError ? err.message : "The microphone didn't start. Type it instead.");
    }
  };

  return (
    <section className="card space-y-3" aria-label="Teach it back">
      <h3 className="text-lg font-bold">🎓 Now you teach!</h3>
      <p className="bubble"><span aria-hidden>{hostEmoji}</span> Your turn! Tell your grown-up what happened in the story, in your own words.</p>

      {error && <p className="alert" role="alert">{error}</p>}

      {state.name === "ready" && (
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn btn-big" onClick={start}>🎙️ Start telling</button>
          <button className="link text-sm" onClick={() => { setError(null); setState({ name: "typing" }); }}>Type it instead</button>
        </div>
      )}

      {state.name === "recording" && (
        <div className="flex items-center gap-3" role="status">
          <span className="rec-dot" aria-hidden />
          <span className="font-mono" data-testid="rec-time">
            0:{String(state.seconds).padStart(2, "0")} / 1:{String(MAX_SECONDS - 60).padStart(2, "0")}
          </span>
          <button className="btn" onClick={() => void stopAndWrite()}>⏹ I&apos;m done</button>
        </div>
      )}

      {state.name === "writing" && (
        <p className="busy" role="status"><span className="spinner" aria-hidden /> Writing down what you said…</p>
      )}

      {state.name === "typing" && (
        <div className="space-y-2">
          <textarea className="input" rows={4} lang={lang} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Write what happened in the story…" aria-label="Your retelling" />
          <div className="flex gap-2">
            <button className="btn" disabled={typed.trim().length < 5} onClick={() => finish(typed.trim(), false)}>Done</button>
            <button className="btn btn-quiet" onClick={() => setState({ name: "ready" })}>Use the mic</button>
          </div>
        </div>
      )}

      {state.name === "done" && (
        <div className="space-y-2">
          <p className="text-sm opacity-60">{state.spoken ? "Here's what you said:" : "Here's what you wrote:"}</p>
          <p className="bubble text-lg" lang={lang} data-testid="retelling">{state.text}</p>
          <button className="btn btn-quiet" onClick={() => { setError(null); setTyped(""); setState({ name: "ready" }); }}>🔁 Tell it again</button>
        </div>
      )}
    </section>
  );
}
