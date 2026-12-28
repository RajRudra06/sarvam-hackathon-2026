/** Places people built: a village, a city, a market, a road, a school, a temple and a palace. */
import { H, HORIZON, W, r2 } from "@/lib/scene/paint";
import { Grass, Tree, TreeRow, hills, painter } from "./shapes";
import type { LandProps } from "./nature";

/** Windows glow once the light goes. */
const lamp = (light: number) => (light < 0.72 ? "#ffd36b" : undefined);

/** A waving pennant on a pole whose foot is at (x, y). */
function Flag({ x, y, h, color, pole }: { x: number; y: number; h: number; color: string; pole: string }) {
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y - h} stroke={pole} strokeWidth="2" />
      <path className="sc-flag" d={`M ${x} ${y - h} l 18 5 l -18 5 Z`} fill={color} />
    </g>
  );
}

function Hut({ x, y, s, wall, near, glow }: { x: number; y: number; s: number; wall: string; near: (c: string) => string; glow?: string }) {
  return (
    <g transform={`translate(${r2(x)} ${r2(y)}) scale(${r2(s)})`}>
      <rect x="-22" y="-26" width="44" height="26" fill={near(wall)} />
      <path d="M -28 -24 L 0 -46 L 28 -24 Z" fill={near("#b8863f")} />
      <path d="M -20 -30 L 0 -44 M -8 -28 L 4 -42 M 6 -28 L 12 -38" stroke={near("#8f6428")} strokeWidth="1.2" />
      <rect x="-6" y="-16" width="12" height="16" rx="5" fill={near("#5a3a22")} />
      <rect x="10" y="-20" width="8" height="7" fill={glow ?? near("#3a2a1a")} />
    </g>
  );
}

export function Village({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const glow = lamp(lit.light);
  const huts = Array.from({ length: 4 }, (_, i) => ({ x: 40 + i * 95 + rand() * 30, y: HORIZON + 20 + (i % 2) * 14 + rand() * 6, s: 0.8 + rand() * 0.35, wall: ["#d9a066", "#e0b07a", "#cf9358"][Math.floor(rand() * 3)] }));
  return (
    <g>
      <path d={hills(rand, HORIZON - 10, 22, 3)} fill={far("#8fc47f", 0.5)} />
      {TreeRow({ rand, y: HORIZON - 2, count: 8, s: 0.6, kind: "round", leaf: far("#4f8f55", 0.3), trunk: far("#6b4a30", 0.3), sway: windy })}
      <rect x="-10" y={HORIZON} width={W + 20} height={H - HORIZON} fill={near("#86c46c")} />
      <path d={`M ${W / 2 - 10} ${HORIZON} Q ${W / 2 - 60} ${HORIZON + 50} ${W / 2 - 30} ${H} L ${W / 2 + 50} ${H} Q ${W / 2 + 10} ${HORIZON + 50} ${W / 2 + 10} ${HORIZON} Z`} fill={near("#d2ad74")} />
      {huts.map((h, i) => <Hut key={i} {...h} near={near} glow={glow} />)}
      {Grass({ rand, count: 18, top: HORIZON + 40, color: near("#5f9f50") })}
      <Tree x={W - 26} y={H - 2} s={1.5} kind="round" leaf={near("#3f8a4a")} trunk={near("#6e4a2c")} sway={windy} />
    </g>
  );
}

export function City({ rand, lit }: LandProps) {
  const { near, far } = painter(lit);
  const glow = lamp(lit.light);
  const block = (x: number, w: number, h: number, base: number, color: string, lit2: boolean) => (
    <g key={`${x}-${base}`}>
      <rect x={r2(x)} y={r2(base - h)} width={r2(w)} height={r2(h)} fill={color} />
      {Array.from({ length: Math.floor(h / 14) }, (_, r) => Array.from({ length: Math.floor(w / 11) }, (_, c) => (
        <rect key={`${r}-${c}`} x={r2(x + 4 + c * 11)} y={r2(base - h + 6 + r * 14)} width="5" height="7" fill={lit2 && glow && rand() > 0.35 ? glow : mix2(color)} />
      )))}
    </g>
  );
  const mix2 = (c: string) => far(c, 0.25);
  let x = -10;
  const back: React.JSX.Element[] = [];
  while (x < W) { const w = 24 + rand() * 30; back.push(block(x, w, 40 + rand() * 60, HORIZON + 4, far("#8d9bb8", 0.4), false)); x += w + 2; }
  x = -6;
  const front: React.JSX.Element[] = [];
  while (x < W) { const w = 30 + rand() * 36; front.push(block(x, w, 30 + rand() * 50, HORIZON + 24, near("#6c7a96"), true)); x += w + 6 + rand() * 10; }
  return (
    <g>
      {back}
      {front}
      <rect x="-10" y={HORIZON + 24} width={W + 20} height={H} fill={near("#8a8f9a")} />
      <rect x="-10" y={HORIZON + 46} width={W + 20} height="34" fill={near("#5c616d")} />
      <line className="sc-road" x1="-10" y1={HORIZON + 63} x2={W + 10} y2={HORIZON + 63} stroke={near("#f0e6c8")} strokeWidth="2.5" strokeDasharray="16 12" />
      {[60, 220, 360].map((px) => (
        <g key={px}>
          <line x1={px} y1={HORIZON + 46} x2={px} y2={HORIZON + 14} stroke={near("#3f4552")} strokeWidth="2" />
          <circle cx={px} cy={HORIZON + 13} r="3.5" fill={glow ?? near("#c8ccd6")} />
        </g>
      ))}
    </g>
  );
}

export function Market({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const stripes = [["#e85d5d", "#fff3e0"], ["#f2b234", "#3fa36a"], ["#4f8fe0", "#fff3e0"]];
  const goods = ["#ff6b4a", "#ffd23f", "#7fd35a", "#ff9a3c", "#c058d8"];
  return (
    <g>
      <path d={hills(rand, HORIZON - 12, 16, 3)} fill={far("#a9c98f", 0.5)} />
      {TreeRow({ rand, y: HORIZON - 4, count: 6, s: 0.6, kind: "round", leaf: far("#4f8f55", 0.3), trunk: far("#6b4a30", 0.3), sway: windy })}
      <rect x="-10" y={HORIZON} width={W + 20} height={H - HORIZON} fill={near("#d8b98a")} />
      {[0, 1, 2].map((i) => {
        const x = 30 + i * 128 + rand() * 16;
        const [a, b] = stripes[i % 3];
        return (
          <g key={i} transform={`translate(${r2(x)} ${HORIZON + 40})`}>
            <line x1="0" y1="0" x2="0" y2="-44" stroke={near("#6e4a2c")} strokeWidth="3" />
            <line x1="90" y1="0" x2="90" y2="-44" stroke={near("#6e4a2c")} strokeWidth="3" />
            {Array.from({ length: 6 }, (_, k) => <path key={k} d={`M ${k * 16} -44 l 16 0 l 0 12 q -8 6 -16 0 Z`} fill={near(k % 2 ? a : b)} />)}
            <rect x="-4" y="-14" width="98" height="14" fill={near("#8a5a32")} />
            {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={4 + k * 10} cy="-17" r="4" fill={near(goods[(k + i) % goods.length])} />)}
          </g>
        );
      })}
      {/* Bunting strung across the top. */}
      <path d={`M -10 8 Q ${W / 2} 40 ${W + 10} 8`} fill="none" stroke={near("#6e4a2c")} strokeWidth="1" />
      {Array.from({ length: 14 }, (_, k) => {
        const t = (k + 0.5) / 14;
        const bx = r2(-10 + t * (W + 20));
        const by = r2(8 + 4 * t * (1 - t) * 32);
        return <path key={k} className={windy ? "sc-flag" : undefined} d={`M ${bx - 6} ${by} l 12 0 l -6 11 Z`} fill={near(goods[k % goods.length])} />;
      })}
    </g>
  );
}

export function Road({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const trees = Array.from({ length: 6 }, (_, i) => ({ t: 0.15 + i * 0.16 }));
  return (
    <g>
      <path d={hills(rand, HORIZON - 8, 20, 3)} fill={far("#8fc47f", 0.5)} />
      <rect x="-10" y={HORIZON} width={W + 20} height={H - HORIZON} fill={near("#7cbf65")} />
      <path d={`M ${W / 2 - 8} ${HORIZON} L ${W / 2 + 8} ${HORIZON} L ${W / 2 + 120} ${H} L ${W / 2 - 120} ${H} Z`} fill={near("#6b6f7a")} />
      <path className="sc-lane" d={`M ${W / 2} ${HORIZON} L ${W / 2} ${H}`} stroke={near("#f4ecd0")} strokeWidth="3" strokeDasharray="10 12" />
      {trees.map((t, i) => {
        const y = HORIZON + t.t * (H - HORIZON);
        const off = 14 + t.t * 150;
        return (
          <g key={i}>
            <Tree x={W / 2 - off - 10} y={y} s={0.4 + t.t * 1.2} kind="round" leaf={near("#3f8a4a")} trunk={near("#6e4a2c")} sway={windy} />
            <Tree x={W / 2 + off + 10} y={y} s={0.4 + t.t * 1.2} kind="round" leaf={near("#47944f")} trunk={near("#6e4a2c")} sway={windy} />
          </g>
        );
      })}
    </g>
  );
}

export function School({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const glow = lamp(lit.light);
  const x = 120 + rand() * 60;
  return (
    <g>
      <path d={hills(rand, HORIZON - 10, 18, 3)} fill={far("#8fc47f", 0.5)} />
      <rect x="-10" y={HORIZON} width={W + 20} height={H - HORIZON} fill={near("#d9bd8a")} />
      <g transform={`translate(${r2(x)} ${HORIZON + 22})`}>
        <rect x="0" y="-52" width="150" height="52" fill={near("#f1e6cf")} />
        <path d="M -8 -50 L 75 -80 L 158 -50 Z" fill={near("#c4483c")} />
        {[0, 1, 2, 3, 4].map((c) => c !== 2 && <rect key={c} x={10 + c * 28} y="-40" width="18" height="16" fill={glow ?? near("#7fb3d8")} stroke={near("#ffffff")} strokeWidth="1.5" />)}
        <rect x="64" y="-30" width="22" height="30" fill={near("#7a4a2a")} />
        <circle cx="75" cy="-62" r="7" fill={near("#ffffff")} stroke={near("#7a4a2a")} />
        <path d="M 75 -62 L 75 -66 M 75 -62 L 78 -62" stroke={near("#7a4a2a")} strokeWidth="1.2" />
      </g>
      <Flag x={r2(x - 30)} y={HORIZON + 22} h={58} color={near("#ffc94a")} pole={near("#8a8f9a")} />
      <Tree x={W - 34} y={H - 6} s={1.5} kind="round" leaf={near("#3f8a4a")} trunk={near("#6e4a2c")} sway={windy} />
    </g>
  );
}

export function Temple({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const glow = lamp(lit.light);
  const x = r2(170 + rand() * 60);
  return (
    <g>
      <path d={hills(rand, HORIZON - 10, 18, 3)} fill={far("#8fc47f", 0.5)} />
      {TreeRow({ rand, y: HORIZON, count: 7, s: 0.65, kind: "round", leaf: far("#4f8f55", 0.25), trunk: far("#6b4a30", 0.25), sway: windy })}
      <rect x="-10" y={HORIZON} width={W + 20} height={H - HORIZON} fill={near("#d8c4a0")} />
      <g transform={`translate(${x} ${HORIZON + 34})`}>
        {[0, 1, 2].map((s) => <rect key={s} x={-60 + s * 8} y={-8 - s * 8} width={120 - s * 16} height="8" fill={near(s % 2 ? "#cdb38a" : "#bfa47a")} />)}
        <rect x="-34" y="-58" width="68" height="34" fill={near("#e9d3a8")} />
        <path d="M -30 -58 C -30 -100 -10 -124 0 -130 C 10 -124 30 -100 30 -58 Z" fill={near("#e3c08a")} />
        {[0, 1, 2, 3].map((b) => <path key={b} d={`M ${-24 + b * 2} ${-68 - b * 14} Q 0 ${-74 - b * 14} ${24 - b * 2} ${-68 - b * 14}`} stroke={near("#c9a46a")} strokeWidth="2" fill="none" />)}
        <circle cx="0" cy="-134" r="4" fill={near("#f2b234")} />
        <path d="M -12 -24 L -12 -42 Q 0 -54 12 -42 L 12 -24 Z" fill={glow ?? near("#6a4428")} />
      </g>
      <Flag x={x} y={HORIZON - 96} h={22} color={near("#ff8a2a")} pole={near("#8a6440")} />
    </g>
  );
}

export function Palace({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const glow = lamp(lit.light);
  const x = r2(110 + rand() * 40);
  const dome = (cx: number, cy: number, r: number, c: string) => (
    <g key={`${cx}-${cy}`}>
      <path d={`M ${cx - r} ${cy} C ${cx - r} ${cy - r * 1.3} ${cx - 2} ${cy - r * 1.4} ${cx} ${cy - r * 2} C ${cx + 2} ${cy - r * 1.4} ${cx + r} ${cy - r * 1.3} ${cx + r} ${cy} Z`} fill={c} />
      <line x1={cx} y1={cy - r * 2} x2={cx} y2={cy - r * 2 - 6} stroke={near("#f2b234")} strokeWidth="2" />
    </g>
  );
  return (
    <g>
      <path d={hills(rand, HORIZON - 12, 16, 3)} fill={far("#8fc47f", 0.5)} />
      <rect x="-10" y={HORIZON} width={W + 20} height={H - HORIZON} fill={near("#8cc77a")} />
      <g transform={`translate(${x} ${HORIZON + 26})`}>
        <rect x="0" y="-60" width="180" height="60" fill={near("#f3e4cc")} />
        <rect x="-14" y="-80" width="28" height="80" fill={near("#efdcc0")} />
        <rect x="166" y="-80" width="28" height="80" fill={near("#efdcc0")} />
        {dome(90, -60, 30, near("#f6ecdc"))}
        {dome(0, -80, 14, near("#f6ecdc"))}
        {dome(180, -80, 14, near("#f6ecdc"))}
        {[0, 1, 2, 3, 4].map((a) => <path key={a} d={`M ${14 + a * 34} 0 L ${14 + a * 34} -26 Q ${26 + a * 34} -42 ${38 + a * 34} -26 L ${38 + a * 34} 0 Z`} fill={glow ?? near("#b88a5a")} />)}
      </g>
      <Flag x={x + 90} y={HORIZON - 94} h={20} color={near("#e8455a")} pole={near("#8a6440")} />
      <Tree x={24} y={H - 4} s={1.3} kind="round" leaf={near("#3f8a4a")} trunk={near("#6e4a2c")} sway={windy} />
      <Tree x={W - 22} y={H - 2} s={1.2} kind="round" leaf={near("#47944f")} trunk={near("#6e4a2c")} sway={windy} />
    </g>
  );
}
