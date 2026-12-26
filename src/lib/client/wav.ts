/**
 * Turns a browser recording (WebM/Opus in Chrome, MP4 in Safari) into the WAV that voice cloning
 * recommends: 16-bit mono at 22,050 Hz, at most 15 s (the API's limit for an inline clip).
 */
export const CLIP_RATE = 22_050;
export const MAX_CLIP_SECONDS = 15;

/** A 16-bit mono PCM WAV file from samples in [-1, 1]. */
export function encodeWav(samples: Float32Array, rate = CLIP_RATE): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const text = (offset: number, s: string) => [...s].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return new Blob([buffer], { type: "audio/wav" });
}

/** Seconds of audio in a WAV made by encodeWav. */
export function wavSeconds(bytes: number, rate = CLIP_RATE): number {
  return Math.max(0, bytes - 44) / (rate * 2);
}

/** Decodes recorded pieces, joins them, mixes to mono at 22,050 Hz and keeps at most 15 s. Browser only. */
export async function toWavClip(pieces: Blob[], maxSeconds = MAX_CLIP_SECONDS): Promise<{ clip: Blob; seconds: number }> {
  const context = new AudioContext();
  try {
    const decoded = await Promise.all(pieces.map(async (p) => context.decodeAudioData(await p.arrayBuffer())));
    const seconds = Math.min(maxSeconds, decoded.reduce((n, b) => n + b.duration, 0));
    const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(seconds * CLIP_RATE)), CLIP_RATE);
    let at = 0;
    for (const buffer of decoded) {
      const source = offline.createBufferSource();
      source.buffer = buffer;
      source.connect(offline.destination);
      source.start(at);
      at += buffer.duration;
    }
    const mixed = await offline.startRendering();
    return { clip: encodeWav(mixed.getChannelData(0)), seconds };
  } finally {
    void context.close();
  }
}
