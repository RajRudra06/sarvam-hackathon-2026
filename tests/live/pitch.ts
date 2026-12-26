/**
 * Median voice pitch of a WAV (YIN, Cheveigné & Kawahara 2002), to check that a "female" Bulbul voice
 * really sounds female and a "male" one male. Plain autocorrelation doubled some male voices to ~200 Hz
 * (an octave error); YIN's cumulative-mean normalised difference doesn't.
 */
export function medianPitch(wav: Buffer): number {
  const rate = wav.readUInt32LE(24);
  let offset = 12;
  while (offset < wav.length - 8 && wav.toString("ascii", offset, offset + 4) !== "data") offset += 8 + wav.readUInt32LE(offset + 4);
  const start = offset + 8;
  const x = new Float64Array(Math.floor((wav.length - start) / 2));
  for (let i = 0; i < x.length; i++) x[i] = wav.readInt16LE(start + i * 2) / 32768;

  const W = Math.round(0.03 * rate), hop = Math.round(0.01 * rate), tMin = Math.round(rate / 450), tMax = Math.round(rate / 65);
  const rms = (a: number, b: number) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
  const overall = rms(0, x.length);
  const pitches: number[] = [];
  const d = new Float64Array(tMax);
  for (let i = 0; i + W + tMax < x.length; i += hop) {
    if (rms(i, i + W) < 0.6 * overall) continue; // quiet: a pause between words
    for (let t = 1; t < tMax; t++) { let s = 0; for (let j = 0; j < W; j++) { const v = x[i + j] - x[i + j + t]; s += v * v; } d[t] = s; }
    let sum = 0, t = -1;
    const c = new Float64Array(tMax);
    for (let k = 1; k < tMax; k++) { sum += d[k]; c[k] = sum > 0 ? (d[k] * k) / sum : 1; }
    for (let k = tMin; k < tMax; k++) if (c[k] < 0.12) { t = k; break; }
    if (t < 0) continue;
    while (t + 1 < tMax && c[t + 1] < c[t]) t++;
    pitches.push(rate / t);
  }
  pitches.sort((a, b) => a - b);
  return pitches.length ? pitches[Math.floor(pitches.length / 2)] : 0;
}
