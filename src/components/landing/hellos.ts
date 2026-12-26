import hellos from "@/lib/landing/hellos.json";

/** The crow's hello in each of the 11 languages, recorded once with Bulbul (scripts/record-hellos.mjs). */
export type Hello = { code: string; lang: string; name: string; text: string };
export const HELLOS: Hello[] = hellos;

let playing: HTMLAudioElement | null = null;

/** Plays one hello (public/hello/<code>.mp3), stopping any other first. onEnd also runs if it can't play. */
export function playHello(code: string, onEnd: () => void): void {
  playing?.pause();
  const audio = new Audio(`/hello/${code}.mp3`);
  playing = audio;
  audio.onended = onEnd;
  audio.onerror = onEnd;
  audio.play().catch(onEnd);
}
