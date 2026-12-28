/**
 * Which voice is playing. Only one plays at a time, like a parent reading aloud (src/lib/client/useSpeech.ts).
 * `hushed` is bumped by hush(): a line still on its way from Bulbul at that moment never starts.
 */
export const nowPlaying: { current: { audio: HTMLAudioElement; stop: () => void } | null; hushed: number } = { current: null, hushed: 0 };

/**
 * Silences every voice, including a line that is still loading. Called when a microphone opens, so a hero
 * line that plays by itself is never recorded as the child's words.
 */
export function hush() {
  nowPlaying.hushed++;
  nowPlaying.current?.stop();
  nowPlaying.current = null;
}

/** The microphone streams opened by recorder.ts, so nothing plays by itself into a recording. */
const openMics = new Set<Pick<MediaStream, "getTracks">>();
export function micOpened(stream: Pick<MediaStream, "getTracks">) {
  openMics.add(stream);
}
/** True while any of them still has a live track (a stopped or abandoned recording ends its tracks). */
export function micIsOpen(): boolean {
  for (const stream of openMics) if (!stream.getTracks().some((track) => track.readyState === "live")) openMics.delete(stream);
  return openMics.size > 0;
}
