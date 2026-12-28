/**
 * Places you are inside of (a home, a cave) and places with no ground (up in the sky, out in space).
 * Inside, the sky is only seen through an opening (the window, the cave's mouth), and the weather is
 * clipped to that opening too (see OPENINGS and Scene.tsx), so it never rains in the kitchen.
 */
import { H, HORIZON, W, mix, r2 } from "@/lib/scene/paint";
import type { Place } from "@/lib/scene/spec";
import { hills, painter } from "./shapes";
import type { LandProps } from "./nature";

/** The opening of an inside place, through which the sky and weather show. */
export const OPENINGS: Partial<Record<Place, string>> = {
  home: "M 236 34 h 118 v 84 h -118 Z",
  cave: `M 112 ${H} L 112 168 Q 118 70 200 64 Q 286 70 292 168 L 292 ${H} Z`,
};

export function Home({ rand, lit }: LandProps) {
  const { near } = painter(lit);
  const dark = lit.light < 0.72;
  // At night a lamp lights the room warmly, so the walls don't go as dark as the land outside.
  const warm = (c: string) => (dark ? mix(near(c), "#ffcf8a", 0.22) : near(c));
  const wall = warm(["#f1d9b5", "#e9cfd8", "#d6e4d0"][Math.floor(rand() * 3)]);
  const curtain = warm(["#e8607a", "#f2a23a", "#5f8fe0"][Math.floor(rand() * 3)]);
  return (
    <g>
      {/* A glimpse of the land outside, then the wall with the window cut out of it. */}
      <path d={hills(rand, 100, 10, 3)} fill={near("#7cc46a")} />
      <path d={`M 0 0 H ${W} V ${H} H 0 Z ${OPENINGS.home}`} fillRule="evenodd" fill={wall} />
      <path d={OPENINGS.home} fill="none" stroke={warm("#8a5a32")} strokeWidth="6" />
      <path d="M 295 34 v 84 M 236 76 h 118" stroke={warm("#8a5a32")} strokeWidth="3" />
      <path className="sc-curtain" d="M 226 28 q 14 40 2 96 l 18 0 q 8 -50 -2 -96 Z" fill={curtain} style={{ transformOrigin: "236px 28px" }} />
      <path className="sc-curtain" d="M 364 28 q -14 40 -2 96 l -18 0 q -8 -50 2 -96 Z" fill={curtain} style={{ transformOrigin: "354px 28px", animationDelay: "-1.5s" }} />
      <line x1="220" y1="28" x2="370" y2="28" stroke={warm("#6e4a2c")} strokeWidth="4" strokeLinecap="round" />
      {/* A shelf with pots, on the left wall. */}
      <line x1="30" y1="86" x2="140" y2="86" stroke={warm("#8a5a32")} strokeWidth="5" />
      <path d="M 44 86 q -6 -16 6 -22 h 6 q 12 6 6 22 Z" fill={warm("#c4703c")} />
      <path d="M 80 86 v -18 h 18 v 18 Z" fill={warm("#3f8fd0")} />
      <rect x="110" y="64" width="6" height="22" fill={warm("#e8455a")} /><rect x="117" y="68" width="6" height="18" fill={warm("#3fa36a")} /><rect x="124" y="62" width="6" height="24" fill={warm("#f2b234")} />
      {/* The floor, and a rug on it. */}
      <rect x="0" y={HORIZON + 30} width={W} height={H} fill={warm("#b98455")} />
      {[0, 1, 2, 3].map((i) => <line key={i} x1="0" y1={HORIZON + 42 + i * 14} x2={W} y2={HORIZON + 42 + i * 14} stroke={warm("#a3713f")} strokeWidth="1.2" />)}
      <ellipse cx={r2(170 + rand() * 60)} cy={H - 26} rx="110" ry="18" fill={warm("#d9534f")} />
      <ellipse cx={r2(170 + rand() * 60)} cy={H - 26} rx="90" ry="12" fill="none" stroke={warm("#f2c94c")} strokeWidth="2" strokeDasharray="6 4" />
      {/* A hanging lamp, glowing once it's dark. */}
      <line x1="150" y1="0" x2="150" y2="26" stroke={warm("#5a3a22")} strokeWidth="1.5" />
      {dark && <circle className="sc-glow" cx="150" cy="36" r="40" fill="#ffd36b" />}
      <path d="M 138 26 h 24 l -4 14 h -16 Z" fill={dark ? "#ffd36b" : warm("#c9a46a")} />
    </g>
  );
}

export function Cave({ rand, lit }: LandProps) {
  const { near } = painter(lit);
  const rock = mix(near("#5c5048"), "#1c1622", 0.35);
  const drips = Array.from({ length: 9 }, () => ({ x: r2(rand() * W), h: r2(10 + rand() * 22) }));
  const crystals = Array.from({ length: 3 }, () => ({ x: r2(20 + rand() * 80 + (rand() > 0.5 ? 280 : 0)), c: rand() > 0.5 ? "#8fd3ff" : "#c58bff" }));
  return (
    <g>
      {/* Outside, seen through the mouth: green land. */}
      <path d={hills(rand, HORIZON + 10, 12, 2)} fill={near("#7cc46a")} />
      <path d={`M 0 0 H ${W} V ${H} H 0 Z ${OPENINGS.cave}`} fillRule="evenodd" fill={rock} />
      <path d={OPENINGS.cave} fill="none" stroke={mix(rock, "#000000", 0.35)} strokeWidth="8" />
      {drips.map((d, i) => <path key={i} d={`M ${d.x - 6} 0 L ${d.x} ${d.h} L ${d.x + 6} 0 Z`} fill={mix(rock, "#000000", 0.2)} />)}
      <rect x="0" y={H - 30} width={W} height="30" fill={mix(rock, "#3a2c22", 0.5)} />
      {crystals.map((c, i) => (
        <g key={i} className="sc-twinkle" style={{ animationDelay: `-${i}s` }}>
          <path d={`M ${c.x} ${H - 30} l -6 -16 l 6 -10 l 6 10 Z`} fill={c.c} />
          <path d={`M ${c.x + 10} ${H - 30} l -4 -10 l 4 -7 l 4 7 Z`} fill={c.c} />
        </g>
      ))}
    </g>
  );
}

export function SkyHigh({ rand, lit }: LandProps) {
  const { near } = painter(lit);
  const puff = near("#ffffff");
  const shadow = near("#dfe7f3");
  const row = (y: number, n: number, r: number, color: string, cls: string) => (
    <g className={cls}>
      {Array.from({ length: n }, (_, i) => <circle key={i} cx={r2(-30 + i * ((W + 60) / (n - 1)) + rand() * 10)} cy={r2(y + rand() * 8)} r={r2(r * (0.8 + rand() * 0.4))} fill={color} />)}
    </g>
  );
  return (
    <g>
      {/* A floor of clouds far below, drifting slowly. */}
      {row(HORIZON + 30, 9, 30, shadow, "sc-float-slow")}
      {row(HORIZON + 54, 8, 34, puff, "sc-float-slow sc-delay")}
      <rect x="0" y={H - 26} width={W} height="26" fill={puff} />
    </g>
  );
}

export function Space({ rand, lit }: LandProps) {
  const { near } = painter(lit);
  const px = r2(50 + rand() * 60);
  const craters = Array.from({ length: 6 }, () => ({ x: r2(rand() * W), y: r2(H - 22 + rand() * 16), r: r2(4 + rand() * 9) }));
  return (
    <g>
      {/* A ringed planet, a small blue one, and a shooting star now and then. */}
      <g transform={`translate(${px} 70)`}>
        <circle r="26" fill="#f2a65a" />
        <path d="M -24 -6 Q 0 4 24 -6" stroke="#e08a3e" strokeWidth="4" fill="none" />
        <ellipse rx="44" ry="9" fill="none" stroke="#ffd9a8" strokeWidth="3" transform="rotate(-16)" />
      </g>
      <circle cx={r2(300 + rand() * 50)} cy={r2(40 + rand() * 30)} r="10" fill="#6fb6ff" />
      <line className="sc-shoot" x1="260" y1="20" x2="300" y2="8" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      <path d={hills(rand, H - 26, 8, 3)} fill={near("#a6a2b8")} />
      {craters.map((c, i) => <ellipse key={i} cx={c.x} cy={c.y} rx={c.r} ry={r2(c.r / 3)} fill={near("#8a86a0")} />)}
    </g>
  );
}
