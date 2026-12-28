import type { Lighting } from "@/lib/scene/paint";
import { H, W, r2, rng } from "@/lib/scene/paint";

/**
 * The sky behind a scene: its gradient, the sun (with rays on a hot day) or the moon, twinkling stars
 * and drifting clouds. `seed` (from the card) puts its stars and clouds in their own places. The
 * generator is made here, on every render, never passed in: React may render a component twice, and a
 * shared generator would then hand the second render different numbers than the server used.
 */
export function Sky({ id, lit, seed }: { id: string; lit: Lighting; seed: string }) {
  const rand = rng(`${seed}|sky`);
  const stars = Array.from({ length: lit.stars }, () => ({ x: r2(rand() * W), y: r2(rand() * 140), r: r2(0.5 + rand() * 1.3), d: r2(rand() * 4) }));
  const clouds = Array.from({ length: lit.clouds.count }, (_, i) => ({
    y: r2(12 + rand() * 70 + (i % 3) * 8),
    s: r2(0.6 + rand() * 0.8),
    start: rand(),
    period: r2((70 + rand() * 60) / lit.clouds.speed),
    puffs: 3 + Math.floor(rand() * 3),
  }));
  const { sun, moon } = lit;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={lit.sky[0]} />
          <stop offset="1" stopColor={lit.sky[1]} />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />

      {stars.map((s, i) => (
        <circle key={i} className="sc-twinkle" cx={s.x} cy={s.y} r={s.r} fill="#fffbe8" style={{ animationDelay: `-${s.d}s` }} />
      ))}

      {sun && (
        <g opacity={sun.opacity}>
          <circle cx={sun.x} cy={sun.y} r={sun.r * 3.2} fill={`url(#${id}-glow)`} />
          {lit.light >= 1 && sun.r > 20 && (
            <g className="sc-spin-slow" style={{ transformOrigin: `${sun.x}px ${sun.y}px` }}>
              {Array.from({ length: 12 }, (_, i) => {
                const a = (i / 12) * Math.PI * 2;
                return <line key={i} x1={r2(sun.x + Math.cos(a) * (sun.r + 6))} y1={r2(sun.y + Math.sin(a) * (sun.r + 6))} x2={r2(sun.x + Math.cos(a) * (sun.r + 16))} y2={r2(sun.y + Math.sin(a) * (sun.r + 16))} stroke={sun.color} strokeWidth="3" strokeLinecap="round" />;
              })}
            </g>
          )}
          <circle cx={sun.x} cy={sun.y} r={sun.r} fill={sun.color} />
        </g>
      )}

      {moon && (
        <g opacity={moon.opacity}>
          <circle cx={moon.x} cy={moon.y} r={moon.r * 3} fill={`url(#${id}-glow)`} opacity="0.6" />
          <mask id={`${id}-crescent`}>
            <rect width={W} height={H} fill="#fff" />
            <circle cx={moon.x + moon.r * 0.55} cy={moon.y - moon.r * 0.25} r={moon.r * 0.92} fill="#000" />
          </mask>
          <circle cx={moon.x} cy={moon.y} r={moon.r} fill={moon.color} mask={`url(#${id}-crescent)`} />
        </g>
      )}

      {clouds.map((c, i) => (
        <g key={i} className="sc-drift" style={{ animationDuration: `${c.period}s`, animationDelay: `-${r2(c.start * c.period)}s` }}>
          <g transform={`translate(0 ${c.y}) scale(${c.s})`}>
            {Array.from({ length: c.puffs }, (_, p) => (
              <ellipse key={p} cx={p * 22} cy={p % 2 ? -8 : 0} rx={22 + (p % 2) * 6} ry={14 + (p % 2) * 5} fill={lit.clouds.color} />
            ))}
          </g>
        </g>
      ))}
    </g>
  );
}
