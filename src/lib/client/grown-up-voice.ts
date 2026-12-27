/**
 * A grown-up's voice for "Aai reads it": one per phone (the family's, not one child's), kept in this
 * browser's IndexedDB and never in a backup file. It leaves the phone only inside a reading request,
 * which voice cloning uses for that request alone (see src/lib/sarvam/voice-clone.ts).
 */
import { del, get, set } from "idb-keyval";

const KEY = "kahani-saathi:grown-up-voice";
export const SAMPLE_VOICE_URL = "/voices/sample-grown-up.wav";

export interface GrownUpVoice {
  /** Changes whenever the clip changes, so cached readings of an old clip are never reused. */
  id: string;
  /** What the child calls this grown-up ("Aai", "Papa", "Nani"): the mode reads "{name} reads it". */
  name: string;
  /** 16-bit mono WAV, 10–15 s (src/lib/client/wav.ts). */
  clip: Blob;
  /** The made-up sample voice (made with Bulbul), not a real person's. */
  sample: boolean;
  savedAt: number;
}

const isVoice = (v: unknown): v is GrownUpVoice => {
  const x = v as Partial<GrownUpVoice> | undefined;
  return !!x && typeof x.id === "string" && typeof x.name === "string" && x.clip instanceof Blob && typeof x.sample === "boolean";
};

/** The grown-up's own recorded voice, if one is saved. A sample voice saved by an older version is ignored. */
export async function loadGrownUpVoice(): Promise<GrownUpVoice | null> {
  try {
    const stored = await get(KEY);
    return isVoice(stored) && !stored.sample ? stored : null;
  } catch {
    return null;
  }
}

export async function saveGrownUpVoice(voice: Omit<GrownUpVoice, "id" | "savedAt">, now = Date.now()): Promise<GrownUpVoice> {
  const saved: GrownUpVoice = { ...voice, name: voice.name.trim().slice(0, 30), id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, savedAt: now };
  await set(KEY, saved);
  return saved;
}

export async function deleteGrownUpVoice(): Promise<void> {
  await del(KEY);
}

/**
 * The sample voice, to try once (fetched from the app's own files, so it costs nothing). It is never saved:
 * the phone's grown-up voice is only ever one a grown-up recorded.
 */
export async function sampleVoice(name: string, fetchImpl: typeof fetch = fetch): Promise<GrownUpVoice> {
  const response = await fetchImpl(SAMPLE_VOICE_URL);
  if (!response.ok) throw new Error("The sample voice is missing.");
  const clip = new Blob([await response.arrayBuffer()], { type: "audio/wav" });
  return { id: "sample", name, clip, sample: true, savedAt: 0 };
}
