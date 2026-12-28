/**
 * Small drawing pieces the places are built from: rolling hills, trees of a few kinds, grass. Every one is
 * placed by a seeded generator, so each card gets its own hills and trees, and every number is rounded
 * so the server and the browser draw the same thing.
 */
import { H, W, mix, r2, type Lighting } from "@/lib/scene/paint";

export type Rand = () => number;

/** The land's colours in this light, and the hazier, paler version for things far away. */
export function painter(lit: Lighting) {
  const near = (c: string) => lit.shade(c);
  const far = (c: string, haze = 0.42) => mix(lit.shade(c), lit.sky[1], haze);
  return { near, far };
}

/** A line of soft hills across the scene, filled down to the bottom. */
export function hills(rand: Rand, base: number, amp: number, bumps: number): string {
  const step = (W + 40) / bumps;
  let d = `M -20 ${H} L -20 ${r2(base - rand() * amp)}`;
  for (let i = 0; i < bumps; i++) {
    const x0 = -20 + i * step;
    const peak = base - amp * (0.4 + rand() * 0.6);
    d += ` Q ${r2(x0 + step / 2)} ${r2(peak - amp * 0.5)} ${r2(x0 + step)} ${r2(base - rand() * amp * 0.5)}`;
  }
  return `${d} L ${W + 20} ${H} Z`;
}

/** Jagged peaks for mountains, with the top third of each as a snow cap shape. */
export function peaks(rand: Rand, base: number, height: number, count: number): { body: string; caps: string[] } {
  const step = (W + 60) / count;
  let d = `M -30 ${H} L -30 ${base}`;
  const caps: string[] = [];
  for (let i = 0; i < count; i++) {
    const x0 = -30 + i * step;
    const px = x0 + step * (0.35 + rand() * 0.3);
    const py = base - height * (0.6 + rand() * 0.4);
    const x1 = x0 + step;
    d += ` L ${r2(px)} ${r2(py)} L ${r2(x1)} ${r2(base - rand() * 10)}`;
    const capY = py + (base - py) * 0.3;
    const lx = px - (px - x0) * 0.3;
    const rx = px + (x1 - px) * 0.3;
    caps.push(`M ${r2(px)} ${r2(py)} L ${r2(rx)} ${r2(capY)} L ${r2(px + 4)} ${r2(capY - 5)} L ${r2(px - 3)} ${r2(capY + 2)} L ${r2(lx)} ${r2(capY)} Z`);
  }
  return { body: `${d} L ${W + 30} ${H} Z`, caps };
}

export type TreeKind = "round" | "pine" | "palm" | "bush" | "snowpine";

/** One tree standing on (x, y), `s` times its normal size. `sway` makes it move in the wind. */
export function Tree({ x, y, s, kind, leaf, trunk, sway }: { x: number; y: number; s: number; kind: TreeKind; leaf: string; trunk: string; sway?: boolean }) {
  const t = `translate(${r2(x)} ${r2(y)}) scale(${r2(s)})`;
  const cls = sway ? "sc-tree" : undefined;
  if (kind === "pine" || kind === "snowpine") {
    return (
      <g transform={t}><g className={cls}>
        <rect x="-2.5" y="-10" width="5" height="10" fill={trunk} />
        {[0, 1, 2].map((i) => <path key={i} d={`M 0 ${-46 + i * 12} L ${14 + i * 4} ${-22 + i * 12} L ${-14 - i * 4} ${-22 + i * 12} Z`} fill={leaf} />)}
        {kind === "snowpine" && [0, 1, 2].map((i) => <path key={i} d={`M 0 ${-46 + i * 12} L ${6 + i * 2} ${-37 + i * 12} L ${-6 - i * 2} ${-37 + i * 12} Z`} fill="#f6f9ff" />)}
      </g></g>
    );
  }
  if (kind === "palm") {
    return (
      <g transform={t}><g className={cls}>
        <path d="M 0 0 Q -4 -26 6 -50" stroke={trunk} strokeWidth="5" fill="none" strokeLinecap="round" />
        {[-150, -110, -70, -30, 10].map((a) => (
          <path key={a} d="M 0 0 q 14 -10 30 2" transform={`translate(6 -50) rotate(${a})`} stroke={leaf} strokeWidth="6" fill="none" strokeLinecap="round" />
        ))}
      </g></g>
    );
  }
  if (kind === "bush") {
    return (
      <g transform={t}><g className={cls}>
        <circle cx="-8" cy="-7" r="9" fill={leaf} /><circle cx="6" cy="-9" r="11" fill={leaf} /><circle cx="15" cy="-5" r="7" fill={leaf} />
      </g></g>
    );
  }
  return (
    <g transform={t}><g className={cls}>
      <rect x="-3" y="-18" width="6" height="18" rx="2" fill={trunk} />
      <circle cx="0" cy="-30" r="15" fill={leaf} />
      <circle cx="-11" cy="-22" r="10" fill={leaf} />
      <circle cx="11" cy="-23" r="11" fill={leaf} />
    </g></g>
  );
}

/** A row of trees along a line, smaller and hazier the further back it is. */
export function TreeRow({ rand, y, count, s, kind, leaf, trunk, sway, spread = 0 }: { rand: Rand; y: number; count: number; s: number; kind: TreeKind; leaf: string; trunk: string; sway?: boolean; spread?: number }) {
  const step = (W + 40) / count;
  const trees = Array.from({ length: count }, (_, i) => ({ x: -20 + i * step + rand() * step * 0.8, y: y + (rand() - 0.5) * spread, s: s * (0.75 + rand() * 0.5) }));
  return <g>{trees.map((t, i) => <Tree key={i} x={t.x} y={t.y} s={t.s} kind={kind} leaf={leaf} trunk={trunk} sway={sway} />)}</g>;
}

/** Little tufts of grass scattered over the ground. */
export function Grass({ rand, count, top, color }: { rand: Rand; count: number; top: number; color: string }) {
  const tufts = Array.from({ length: count }, () => ({ x: r2(rand() * W), y: r2(top + rand() * (H - top - 4)) }));
  return (
    <g stroke={color} strokeWidth="1.4" strokeLinecap="round" fill="none">
      {tufts.map((t, i) => <path key={i} d={`M ${t.x} ${t.y} l -2 -5 M ${t.x} ${t.y} l 0 -6 M ${t.x} ${t.y} l 2 -5`} />)}
    </g>
  );
}
