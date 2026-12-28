/** Places with water: a river, a pond, a village well, the sea, a beach, and under the sea. */
import { H, HORIZON, W, r2 } from "@/lib/scene/paint";
import { Grass, Tree, TreeRow, hills, painter } from "./shapes";
import type { LandProps } from "./nature";

/** Light lines moving along the water, faster in wind and storms. */
function Shimmer({ lines, color, windy }: { lines: { x: number; y: number; w: number }[]; color: string; windy: boolean }) {
  return (
    <g stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.7">
      {lines.map((l, i) => (
        <line key={i} className="sc-particle sc-shimmer" x1={l.x} y1={l.y} x2={l.x + l.w} y2={l.y} style={{ animationDuration: `${windy ? 1.6 : 3.2 + (i % 3)}s`, animationDelay: `-${i * 0.7}s` }} />
      ))}
    </g>
  );
}

export function River({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const water = near("#4aa3df");
  const bend = r2(60 + rand() * 120);
  const lines = Array.from({ length: 10 }, (_, i) => ({ x: r2(bend + 30 + rand() * 120 + i * 6), y: r2(HORIZON + 8 + i * 8), w: r2(10 + i * 2) }));
  return (
    <g>
      <path d={hills(rand, HORIZON - 10, 20, 3)} fill={far("#86c07a", 0.5)} />
      {TreeRow({ rand, y: HORIZON - 2, count: 9, s: 0.55, kind: "round", leaf: far("#4f8f55", 0.3), trunk: far("#6b4a30", 0.3), sway: windy })}
      <rect x="-10" y={HORIZON} width={W + 20} height={H - HORIZON} fill={near("#76bf62")} />
      {/* The river widens as it comes towards us. */}
      <path d={`M ${bend + 60} ${HORIZON} C ${bend + 20} ${HORIZON + 40} ${bend + 160} ${HORIZON + 50} ${bend - 40} ${H} L ${bend + 170} ${H} C ${bend + 240} ${HORIZON + 50} ${bend + 90} ${HORIZON + 40} ${bend + 100} ${HORIZON} Z`} fill={water} />
      <Shimmer lines={lines} color={near("#d8f1ff")} windy={windy} />
      {Grass({ rand, count: 22, top: HORIZON + 10, color: near("#4f8f45") })}
      <g className={windy ? "sc-tree" : undefined} stroke={near("#5f8a3a")} strokeWidth="2" strokeLinecap="round">
        {Array.from({ length: 7 }, (_, i) => <line key={i} x1={r2(bend - 50 + i * 5)} y1={H - 6} x2={r2(bend - 54 + i * 6)} y2={r2(H - 30 - (i % 3) * 8)} />)}
      </g>
    </g>
  );
}

export function Pond({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const cx = r2(150 + rand() * 100);
  const pads = Array.from({ length: 6 }, () => ({ x: r2(cx - 90 + rand() * 180), y: r2(HORIZON + 40 + rand() * 30) }));
  return (
    <g>
      <path d={hills(rand, HORIZON - 8, 18, 3)} fill={far("#86c07a", 0.5)} />
      {TreeRow({ rand, y: HORIZON - 2, count: 7, s: 0.6, kind: "round", leaf: far("#4f8f55", 0.3), trunk: far("#6b4a30", 0.3), sway: windy })}
      <rect x="-10" y={HORIZON} width={W + 20} height={H - HORIZON} fill={near("#7cc46a")} />
      <ellipse cx={cx} cy={HORIZON + 52} rx="130" ry="34" fill={near("#3f95cf")} />
      <ellipse cx={cx} cy={HORIZON + 48} rx="118" ry="26" fill={near("#57aee3")} />
      {[0, 1, 2].map((i) => (
        <ellipse key={i} className="sc-particle sc-ripple" cx={r2(cx - 40 + i * 40)} cy={r2(HORIZON + 50 + (i % 2) * 8)} rx="14" ry="4" fill="none" stroke={near("#e3f5ff")} strokeWidth="1.2"
          style={{ animationDelay: `-${i * 1.1}s`, transformOrigin: `${r2(cx - 40 + i * 40)}px ${r2(HORIZON + 50 + (i % 2) * 8)}px` }} />
      ))}
      {pads.map((p, i) => (
        <g key={i}>
          <path d={`M ${p.x} ${p.y} m -9 0 a 9 4 0 1 0 18 0 l -9 0 z`} fill={near("#3e9a4a")} />
          {i % 2 === 0 && <circle cx={r2(p.x + 2)} cy={r2(p.y - 3)} r="3.2" fill={near("#ff8fb8")} />}
        </g>
      ))}
      {Grass({ rand, count: 18, top: HORIZON + 70, color: near("#4f8f45") })}
    </g>
  );
}

export function Well({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const x = r2(150 + rand() * 90);
  const y = HORIZON + 46;
  return (
    <g>
      <path d={hills(rand, HORIZON - 8, 18, 3)} fill={far("#93c483", 0.5)} />
      {TreeRow({ rand, y: HORIZON, count: 6, s: 0.6, kind: "round", leaf: far("#4f8f55", 0.3), trunk: far("#6b4a30", 0.3), sway: windy })}
      <rect x="-10" y={HORIZON} width={W + 20} height={H - HORIZON} fill={near("#c9a46a")} />
      <path d={hills(rand, H - 18, 10, 3)} fill={near("#7cbf65")} />
      {/* The well: a round stone wall, the dark water inside, a frame with a rope and bucket. */}
      <g transform={`translate(${x} ${y})`}>
        <rect x="-30" y="-22" width="60" height="30" fill={near("#a9a39a")} />
        {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}-${c}`} x={-30 + c * 15 + (r % 2) * 7} y={-22 + r * 10} width="14" height="9" rx="1.5" fill={near(r % 2 ? "#b8b1a6" : "#9c968c")} />))}
        <ellipse cx="0" cy="-22" rx="30" ry="8" fill={near("#8c867c")} />
        <ellipse cx="0" cy="-22" rx="24" ry="5.5" fill={near("#1e3a55")} />
        <line x1="-26" y1="-22" x2="-26" y2="-62" stroke={near("#7a5232")} strokeWidth="4" />
        <line x1="26" y1="-22" x2="26" y2="-62" stroke={near("#7a5232")} strokeWidth="4" />
        <line x1="-32" y1="-62" x2="32" y2="-62" stroke={near("#6a4428")} strokeWidth="5" strokeLinecap="round" />
        <circle cx="0" cy="-62" r="5" fill={near("#5a3a22")} />
        <g className="sc-bucket" style={{ transformOrigin: "0px -62px" }}>
          <line x1="0" y1="-62" x2="0" y2="-36" stroke={near("#e8d8b0")} strokeWidth="1.2" />
          <path d="M -6 -36 L 6 -36 L 4.5 -27 L -4.5 -27 Z" fill={near("#8a5a32")} />
        </g>
      </g>
      <Tree x={W - 40} y={H - 10} s={1.4} kind="round" leaf={near("#3f8a4a")} trunk={near("#6e4a2c")} sway={windy} />
    </g>
  );
}

export function Sea({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const top = HORIZON - 22;
  const waves = Array.from({ length: 7 }, (_, i) => ({ y: r2(top + 12 + i * 14 + rand() * 4), d: r2(rand() * 4) }));
  const boat = r2(rand() * 260 + 40);
  return (
    <g>
      <rect x="-10" y={top} width={W + 20} height={H - top} fill={near("#2f7fc4")} />
      <rect x="-10" y={top} width={W + 20} height="16" fill={far("#5aa6e0", 0.35)} />
      {/* A small sailing boat far away. */}
      <g className="sc-boat" transform={`translate(${boat} ${top + 6})`}>
        <path d="M -12 0 L 12 0 L 8 5 L -8 5 Z" fill={far("#7a4a2a", 0.3)} />
        <path d="M 0 0 L 0 -18 L 11 -2 Z" fill={far("#ffffff", 0.3)} />
      </g>
      {waves.map((w, i) => (
        <path key={i} className={windy ? "sc-wave sc-wave-fast" : "sc-wave"} d={`M -40 ${w.y} q 15 -6 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0`}
          fill="none" stroke={near(i % 2 ? "#8cc8f2" : "#d6efff")} strokeWidth={r2(1.4 + i * 0.25)} strokeLinecap="round" strokeOpacity="0.8" style={{ animationDelay: `-${w.d}s` }} />
      ))}
    </g>
  );
}

export function Beach({ rand, lit, windy }: LandProps) {
  const { near, far } = painter(lit);
  const top = HORIZON - 24;
  const shore = HORIZON + 22;
  const shells = Array.from({ length: 6 }, () => ({ x: r2(rand() * W), y: r2(shore + 30 + rand() * 40) }));
  return (
    <g>
      <rect x="-10" y={top} width={W + 20} height={H - top} fill={near("#3a8fd2")} />
      <rect x="-10" y={top} width={W + 20} height="12" fill={far("#6ab3e6", 0.35)} />
      {[0, 1, 2].map((i) => (
        <path key={i} className="sc-wave" d={`M -40 ${top + 14 + i * 12} q 15 -5 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0`}
          fill="none" stroke={near("#d6efff")} strokeWidth="1.6" strokeOpacity="0.8" style={{ animationDelay: `-${i * 1.3}s` }} />
      ))}
      <path d={`M -10 ${shore} Q 100 ${shore - 10} 200 ${shore} T 410 ${shore - 4} L 410 ${H} L -10 ${H} Z`} fill={near("#f0d49c")} />
      {/* Foam washing up and back. */}
      <path className="sc-foam" d={`M -10 ${shore} Q 100 ${shore - 10} 200 ${shore} T 410 ${shore - 4}`} fill="none" stroke={near("#ffffff")} strokeWidth="4" strokeLinecap="round" strokeOpacity="0.85" />
      {shells.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r="2" fill={near(i % 2 ? "#ffc1c8" : "#fff2e0")} />)}
      <Tree x={W - 46} y={H - 6} s={1.5} kind="palm" leaf={near("#2f8a4e")} trunk={near("#9a6a3e")} sway={windy} />
    </g>
  );
}

export function Underwater({ rand, lit }: LandProps) {
  const { near } = painter(lit);
  const rays = Array.from({ length: 5 }, (_, i) => ({ x: r2(30 + i * 80 + rand() * 30), w: r2(20 + rand() * 24) }));
  const weeds = Array.from({ length: 9 }, () => ({ x: r2(rand() * W), h: r2(30 + rand() * 40), c: rand() > 0.5 ? "#2f9a6a" : "#3fae72" }));
  const corals = Array.from({ length: 4 }, () => ({ x: r2(rand() * W), c: ["#ff8a7a", "#ffb35c", "#ff7ab0", "#c58bff"][Math.floor(rand() * 4)] }));
  return (
    <g>
      {rays.map((r, i) => (
        <path key={i} className="sc-ray" d={`M ${r.x} -5 L ${r.x + r.w} -5 L ${r.x + r.w * 2.4} ${H} L ${r.x + r.w * 1.2} ${H} Z`} fill="#bfe9ff" style={{ animationDelay: `-${i * 1.4}s` }} />
      ))}
      <path d={hills(rand, H - 30, 10, 4)} fill={near("#d9c08a")} />
      {corals.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${H - 26})`}>
          <circle cx="0" cy="-8" r="7" fill={near(c.c)} /><circle cx="-7" cy="-2" r="5" fill={near(c.c)} /><circle cx="7" cy="-3" r="5.5" fill={near(c.c)} />
        </g>
      ))}
      {weeds.map((w, i) => (
        <path key={i} className="sc-weed" d={`M ${w.x} ${H} q -8 ${-w.h / 3} 0 ${-w.h * 0.66} t 0 ${-w.h * 0.34}`} stroke={near(w.c)} strokeWidth="4" fill="none" strokeLinecap="round"
          style={{ transformOrigin: `${w.x}px ${H}px`, animationDelay: `-${i * 0.6}s` }} />
      ))}
    </g>
  );
}
