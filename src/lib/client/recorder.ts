/**
 * Records the child in pieces of at most `segmentMs` (Saaras takes 30 s per request).
 * Each piece is a complete audio file: a new MediaRecorder starts just before the old one stops,
 * so nothing is lost at the joins (a few milliseconds may be heard twice).
 */
import { hush, micOpened } from "./now-playing";
export interface Recording {
  /** Stops and returns the pieces in order. Safe to call more than once. */
  stop(): Promise<Blob[]>;
}

export class MicrophoneError extends Error {
  constructor(message: string, readonly kind: "unsupported" | "denied") {
    super(message);
    this.name = "MicrophoneError";
  }
}

const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];

export async function startRecording(options: { segmentMs?: number; maxMs?: number; onAutoStop?: () => void } = {}): Promise<Recording> {
  const { segmentMs = 25_000, maxMs = 75_000, onAutoStop } = options;
  hush(); // the hero stops talking when the microphone opens
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    throw new MicrophoneError("This browser can't record. Type it instead.", "unsupported");
  }
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch {
    throw new MicrophoneError("Please allow the microphone, or type it instead.", "denied");
  }
  micOpened(stream); // the wait hint (wait-hint.ts) stays quiet while it's open
  const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));

  const pieces: Blob[] = [];
  const pending: Promise<void>[] = [];
  let current: MediaRecorder | null = null;
  let finished: Promise<Blob[]> | null = null;

  const begin = () => {
    const index = pending.length;
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    pending.push(
      new Promise<void>((resolve) => {
        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) chunks.push(event.data);
        };
        recorder.onstop = () => {
          if (chunks.length) pieces[index] = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" });
          resolve();
        };
      }),
    );
    recorder.start();
    current = recorder;
  };

  begin();
  const rotate = setInterval(() => {
    const old = current;
    begin();
    old?.stop();
  }, segmentMs);

  const stop = () => {
    finished ??= (async () => {
      clearInterval(rotate);
      clearTimeout(limit);
      if (current && current.state !== "inactive") current.stop();
      await Promise.all(pending);
      stream.getTracks().forEach((track) => track.stop());
      return pieces.filter(Boolean);
    })();
    return finished;
  };
  const limit = setTimeout(() => {
    void stop();
    onAutoStop?.();
  }, maxMs);

  return { stop };
}
