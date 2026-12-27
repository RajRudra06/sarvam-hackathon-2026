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
