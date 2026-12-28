/** The open-air places: forest, jungle, field, farm, garden, mountain, desert and snowland. */
import { H, HORIZON, W, r2, type Lighting } from "@/lib/scene/paint";
import { Grass, Tree, TreeRow, hills, painter, peaks, type Rand } from "./shapes";

export interface LandProps {
  rand: Rand;
  lit: Lighting;
  /** Trees and grass move in wind and storms. */
  windy: boolean;
  hot: boolean;
  id: string;
}

export function Forest({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  return (
    <g>
      <path d={hills(rand, HORIZON - 18, 26, 4)} fill={far("#7fb978", 0.5)} />
      {TreeRow({ rand: rand, y: HORIZON - 2, count: 14, s: 0.55, kind: "round", leaf: far("#4f8f55", 0.35), trunk: far("#6b4a30", 0.35) })}
      {TreeRow({ rand: rand, y: HORIZON + 4, count: 9, s: 0.75, kind: "pine", leaf: far("#3e7d4c", 0.2), trunk: far("#6b4a30", 0.2), sway: windy })}
      <path d={hills(rand, HORIZON + 14, 8, 3)} fill={near("#6fb35f")} />
      {Grass({ rand: rand, count: 26, top: HORIZON + 20, color: near("#4f8f45") })}
      <Tree x={18 + rand() * 20} y={H - 8} s={1.6} kind="round" leaf={near("#3f8a4a")} trunk={near("#6e4a2c")} sway={windy} />
      <Tree x={W - 30 - rand() * 20} y={H - 4} s={1.8} kind="pine" leaf={near("#2f7342")} trunk={near("#6e4a2c")} sway={windy} />
    </g>
  );
}

export function Jungle({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const vines = Array.from({ length: 6 }, () => ({ x: r2(rand() * W), len: r2(30 + rand() * 50) }));
  const fronds = (x: number, flip: number) => [0, 1, 2, 3].map((i) => (
    <ellipse key={`${x}-${i}`} cx={r2(x + flip * (8 + i * 9))} cy={r2(H - 20 - i * 16)} rx="26" ry="9" transform={`rotate(${flip * (-25 - i * 12)} ${r2(x + flip * (8 + i * 9))} ${r2(H - 20 - i * 16)})`} fill={near(i % 2 ? "#2f8a4c" : "#3b9a55")} />
  ));
  return (
    <g>
      {TreeRow({ rand: rand, y: HORIZON, count: 11, s: 0.95, kind: "round", leaf: far("#2f7d4a", 0.3), trunk: far("#4a3524", 0.3), spread: 10 })}
      {TreeRow({ rand: rand, y: HORIZON + 10, count: 6, s: 0.9, kind: "palm", leaf: far("#2e8a4e", 0.15), trunk: far("#7a5a3a", 0.15), sway: windy })}
      <path d={hills(rand, HORIZON + 16, 6, 3)} fill={near("#4f9a4c")} />
      {Grass({ rand: rand, count: 30, top: HORIZON + 22, color: near("#2f7a3a") })}
      <g className={windy ? "sc-tree" : undefined}>{fronds(-6, 1)}{fronds(W + 6, -1)}</g>
      {vines.map((v, i) => (
        <path key={i} className="sc-vine" d={`M ${v.x} -4 q 6 ${v.len / 2} 0 ${v.len}`} stroke={near("#2b6e3a")} strokeWidth="2.2" fill="none" style={{ transformOrigin: `${v.x}px 0px` }} />
      ))}
    </g>
  );
}

export function Field({ rand, lit, windy, hot }: LandProps) {
  const { near, far } = painter(lit);
  const crop = hot ? "#d9b85a" : "#8cc96b";
  const rows = Array.from({ length: 9 }, (_, i) => i);
  return (
    <g>
      <path d={hills(rand, HORIZON - 8, 22, 3)} fill={far("#8fc47f", 0.5)} />
      {TreeRow({ rand: rand, y: HORIZON - 4, count: 5, s: 0.5, kind: "round", leaf: far("#5a9a58", 0.35), trunk: far("#6b4a30", 0.35), sway: windy })}
      <path d={`M -10 ${HORIZON} L ${W + 10} ${HORIZON} L ${W + 10} ${H} L -10 ${H} Z`} fill={near(crop)} />
      {/* Crop rows running towards the hills. */}
      {rows.map((i) => (
        <line key={i} x1={r2(W / 2 + (i - 4) * 18)} y1={HORIZON} x2={r2(W / 2 + (i - 4) * 110)} y2={H} stroke={near(hot ? "#b8953e" : "#6aa955")} strokeWidth="2" />
      ))}
      {/* A wooden fence across the front. */}
      <g stroke={near("#8a6440")} strokeWidth="3" strokeLinecap="round">
        <line x1="-5" y1={HORIZON + 34} x2={W + 5} y2={HORIZON + 30} />
        <line x1="-5" y1={HORIZON + 44} x2={W + 5} y2={HORIZON + 40} />
        {Array.from({ length: 9 }, (_, i) => <line key={i} x1={r2(8 + i * 48)} y1={r2(HORIZON + 26 - i * 0.4)} x2={r2(8 + i * 48)} y2={r2(HORIZON + 50 - i * 0.4)} />)}
      </g>
    </g>
  );
}

export function Farm(props: LandProps) {
  const { near } = painter(props.lit);
  const x = 250 + props.rand() * 60;
  return (
    <g>
      {Field(props)}
      {/* A red barn and a haystack. */}
      <g transform={`translate(${r2(x)} ${HORIZON + 4})`}>
        <path d="M 0 0 L 0 -30 L 22 -46 L 44 -30 L 44 0 Z" fill={near("#c4483c")} />
        <path d="M -4 -29 L 22 -50 L 48 -29" fill="none" stroke={near("#f4ead8")} strokeWidth="3" />
        <rect x="15" y="-18" width="14" height="18" fill={near("#7a2a22")} />
        <path d="M 15 -18 L 29 0 M 29 -18 L 15 0" stroke={near("#f4ead8")} strokeWidth="1.5" />
      </g>
      <ellipse cx={r2(x - 40)} cy={HORIZON + 6} rx="16" ry="12" fill={near("#e2c15e")} />
    </g>
  );
}

export function Garden({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const flowers = ["#ff7aa2", "#ffd84a", "#ffffff", "#c58bff", "#ff9a4a"];
  const beds = Array.from({ length: 7 }, (_, i) => ({ x: r2(-10 + i * 64 + rand() * 20), y: r2(HORIZON + 30 + rand() * 50) }));
  return (
    <g>
      <path d={hills(rand, HORIZON - 4, 14, 3)} fill={far("#86c07a", 0.45)} />
      {/* A clipped hedge along the back. */}
      <rect x="-10" y={HORIZON - 14} width={W + 20} height="20" rx="10" fill={far("#4f9a52", 0.15)} />
      {TreeRow({ rand: rand, y: HORIZON - 6, count: 4, s: 0.9, kind: "round", leaf: far("#5aa356", 0.2), trunk: far("#6b4a30", 0.2), sway: windy })}
      <rect x="-10" y={HORIZON + 4} width={W + 20} height={H} fill={near("#7cc46a")} />
      {/* A path winding through. */}
      <path d={`M ${W / 2 - 14} ${HORIZON + 4} Q ${W / 2 + 40} ${HORIZON + 50} ${W / 2 - 20} ${H} L ${W / 2 + 60} ${H} Q ${W / 2 + 90} ${HORIZON + 50} ${W / 2 + 14} ${HORIZON + 4} Z`} fill={near("#e6cf9e")} />
      {beds.map((b, i) => (
        <g key={i} className={windy ? "sc-tree" : undefined}>
          <Tree x={b.x} y={b.y} s={0.9} kind="bush" leaf={near("#4f9a4c")} trunk={near("#4f9a4c")} />
          {[0, 1, 2, 3].map((f) => <circle key={f} cx={r2(b.x - 8 + f * 7)} cy={r2(b.y - 10 - (f % 2) * 5)} r="2.6" fill={near(flowers[(i + f) % flowers.length])} />)}
        </g>
      ))}
    </g>
  );
}

export function Mountain({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const back = peaks(rand, HORIZON + 4, 100, 4);
  const front = peaks(rand, HORIZON + 22, 60, 3);
  return (
    <g>
      <path d={back.body} fill={far("#8a94ad", 0.4)} />
      {back.caps.map((c, i) => <path key={i} d={c} fill={far("#f5f8ff", 0.25)} />)}
      <path d={front.body} fill={far("#6f7d92", 0.15)} />
      {front.caps.map((c, i) => <path key={i} d={c} fill={far("#eef3fb", 0.1)} />)}
      <path d={hills(rand, HORIZON + 40, 10, 3)} fill={near("#7aa86a")} />
      {TreeRow({ rand: rand, y: HORIZON + 44, count: 6, s: 0.8, kind: "pine", leaf: near("#2f6f45"), trunk: near("#5a3d28"), sway: windy, spread: 8 })}
      {Array.from({ length: 5 }, (_, i) => <ellipse key={i} cx={r2(rand() * W)} cy={r2(H - 14 + rand() * 10)} rx={r2(8 + rand() * 10)} ry="5" fill={near("#9298a6")} />)}
    </g>
  );
}

export function Desert({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  return (
    <g>
      <path d={hills(rand, HORIZON - 6, 16, 3)} fill={far("#e9c88a", 0.45)} />
      <path d={hills(rand, HORIZON + 14, 18, 2)} fill={near("#e8bf78")} />
      <path d={hills(rand, HORIZON + 44, 14, 2)} fill={near("#f0cf8c")} />
      {/* Ripples in the sand. */}
      {Array.from({ length: 6 }, (_, i) => {
        const y = r2(HORIZON + 56 + i * 7 + rand() * 4);
        const x = r2(rand() * W * 0.7);
        return <path key={i} d={`M ${x} ${y} q 30 -4 60 0`} stroke={near("#d9a960")} strokeWidth="1.4" fill="none" />;
      })}
      <g className={windy ? "sc-tree" : undefined}>
        <Tree x={40 + rand() * 30} y={H - 10} s={0.9} kind="bush" leaf={near("#8c9a52")} trunk={near("#8c9a52")} />
        <Tree x={W - 60 - rand() * 40} y={HORIZON + 30} s={0.6} kind="bush" leaf={near("#97a35a")} trunk={near("#97a35a")} />
      </g>
    </g>
  );
}

export function Snowland({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  return (
    <g>
      <path d={peaks(rand, HORIZON, 70, 4).body} fill={far("#c9d6ea", 0.35)} />
      <path d={hills(rand, HORIZON + 6, 16, 3)} fill={far("#eef3fb", 0.2)} />
      {TreeRow({ rand: rand, y: HORIZON + 12, count: 7, s: 0.75, kind: "snowpine", leaf: far("#2f6a50", 0.15), trunk: far("#5a3d28", 0.15), sway: windy, spread: 6 })}
      <path d={hills(rand, HORIZON + 34, 10, 3)} fill={near("#f6f9ff")} />
      <Tree x={24} y={H - 2} s={1.5} kind="snowpine" leaf={near("#285e47")} trunk={near("#5a3d28")} sway={windy} />
      {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={r2(rand() * W)} cy={r2(HORIZON + 50 + rand() * 40)} rx={r2(10 + rand() * 16)} ry="2" fill={near("#dbe5f3")} />)}
    </g>
  );
}

/** Ground used until a place has its own drawing. */
export function Plain({ rand, lit }: LandProps) {
  const { near, far } = painter(lit);
  return (
    <g>
      <path d={hills(rand, HORIZON - 6, 18, 3)} fill={far("#8fc47f", 0.5)} />
      <rect x="-10" y={HORIZON} width={W + 20} height={H - HORIZON} fill={near("#7cc46a")} />
      {Grass({ rand: rand, count: 24, top: HORIZON + 8, color: near("#5fa457") })}
    </g>
  );
}
