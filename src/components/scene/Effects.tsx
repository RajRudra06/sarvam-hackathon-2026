/**
 * Small moving touches the story asks for (scene.effects): sparkles for magic, leaves or petals on the
 * wind, birds crossing the sky, fireflies at dusk, bubbles under water, dust where someone runs, a splash,
 * a rainbow after rain, butterflies in a garden. Drawn over the characters, under the weather.
 */
import type { Effect } from "@/lib/scene/spec";
import { H, HORIZON, W, r2, rng } from "@/lib/scene/paint";

type Rand = () => number;
const css = (vars: Record<string, string | number>) => vars as React.CSSProperties;

function Sparkles({ rand }: { rand: Rand }) {
  return (
    <g>
      {Array.from({ length: 14 }, (_, i) => {
        const x = r2(20 + rand() * (W - 40));
        const y = r2(20 + rand() * (H - 50));
        const s = r2(0.9 + rand() * 1.1);
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <path className="sc-sparkle" d="M 0 -8 Q 1 -1 8 0 Q 1 1 0 8 Q -1 1 -8 0 Q -1 -1 0 -8 Z" fill={i % 3 ? "#fff3a6" : "#efd9ff"}
              stroke={i % 3 ? "#ffc93c" : "#b98cff"} strokeWidth="0.8" style={{ animationDelay: `-${r2(rand() * 2.4)}s` }} />
          </g>
        );
      })}
    </g>
  );
}

/** Leaves or petals carried across and down by the wind. */
function Fall({ rand, colors, petal }: { rand: Rand; colors: string[]; petal?: boolean }) {
  return (
    <g>
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} transform={`translate(${r2(rand() * W - 40)} -12)`}>
          <path className="sc-particle sc-leaf" d={petal ? "M 0 -4 Q 4 0 0 5 Q -4 0 0 -4 Z" : "M -5 0 Q 0 -6 6 0 Q 0 6 -5 0 Z"} fill={colors[i % colors.length]}
            style={css({ "--dx": `${r2(40 + rand() * 80)}px`, animationDuration: `${r2(5 + rand() * 4)}s`, animationDelay: `-${r2(rand() * 8)}s` })} />
        </g>
      ))}
    </g>
  );
}

function Birds({ rand }: { rand: Rand }) {
  return (
    <g fill="none" stroke="#2b2f3a" strokeWidth="1.8" strokeLinecap="round">
      {Array.from({ length: 4 }, (_, i) => {
        const y = r2(26 + rand() * 50);
        const s = r2(0.7 + rand() * 0.6);
        return (
          <g key={i} className="sc-bird" style={{ animationDuration: `${r2(14 + rand() * 8)}s`, animationDelay: `-${r2(rand() * 14)}s` }}>
            <g transform={`translate(0 ${y}) scale(${s})`}>
              <path className="sc-flap" d="M -8 0 Q -4 -5 0 0 Q 4 -5 8 0" style={{ animationDelay: `-${r2(rand())}s` }} />
            </g>
          </g>
        );
      })}
    </g>
  );
}

function Fireflies({ rand }: { rand: Rand }) {
  return (
    <g>
      {Array.from({ length: 16 }, (_, i) => (
        <g key={i} transform={`translate(${r2(rand() * W)} ${r2(HORIZON - 40 + rand() * 90)})`}>
          <g className="sc-firefly" style={{ animationDuration: `${r2(5 + rand() * 5)}s`, animationDelay: `-${r2(rand() * 6)}s` }}>
            <circle r="5" fill="#fff59a" opacity="0.25" />
            <circle r="1.8" fill="#fffbd0" />
          </g>
        </g>
      ))}
    </g>
  );
}

function Bubbles({ rand }: { rand: Rand }) {
  return (
    <g fill="none" stroke="#e8f8ff" strokeWidth="1.2">
      {Array.from({ length: 14 }, (_, i) => (
        <g key={i} transform={`translate(${r2(rand() * W)} ${H + 6})`}>
          <circle className="sc-particle sc-bubble-rise" r={r2(2 + rand() * 5)} fill="rgba(232,248,255,0.15)"
            style={{ animationDuration: `${r2(4 + rand() * 4)}s`, animationDelay: `-${r2(rand() * 7)}s` }} />
        </g>
      ))}
    </g>
  );
}

function Dust({ rand }: { rand: Rand }) {
  const x = r2(140 + rand() * 120);
  return (
    <g>
      {Array.from({ length: 6 }, (_, i) => (
        <circle key={i} className="sc-dust" cx={r2(x + (i - 2.5) * 14)} cy={r2(H - 14 - rand() * 8)} r={r2(8 + rand() * 6)} fill="#d8c3a0"
          style={{ animationDelay: `-${r2(i * 0.35)}s`, transformOrigin: `${r2(x + (i - 2.5) * 14)}px ${H - 14}px` }} />
      ))}
    </g>
  );
}

function Splash({ rand }: { rand: Rand }) {
  const x = r2(160 + rand() * 80);
  const y = H - 30;
  return (
    <g fill="#bfe6ff">
      {Array.from({ length: 9 }, (_, i) => {
        const dx = r2((i - 4) * 9);
        return <circle key={i} className="sc-particle sc-drop" cx={x} cy={y} r={r2(3 + rand() * 2.5)} style={css({ "--dx": `${dx}px`, "--dy": `${r2(-30 - rand() * 26)}px`, animationDelay: `-${r2(rand() * 0.4)}s` })} />;
      })}
      <ellipse className="sc-splash" cx={x} cy={y + 4} rx="22" ry="5" fill="none" stroke="#e6f6ff" strokeWidth="2" style={{ transformOrigin: `${x}px ${y + 4}px` }} />
    </g>
  );
}

function Rainbow({ rand }: { rand: Rand }) {
  const cx = r2(140 + rand() * 120);
  const colors = ["#ff5f5f", "#ffa24a", "#ffe066", "#7fd36b", "#5fb4ff", "#8f7bff"];
  return (
    <g className="sc-rainbow" fill="none" strokeWidth="5">
      {colors.map((c, i) => <path key={c} d={`M ${cx - 150 + i * 5} ${HORIZON} A ${150 - i * 5} ${130 - i * 5} 0 0 1 ${cx + 150 - i * 5} ${HORIZON}`} stroke={c} />)}
    </g>
  );
}

function Butterflies({ rand }: { rand: Rand }) {
  const wings = ["#ff8fc7", "#ffc94a", "#8fd3ff"];
  return (
    <g>
      {Array.from({ length: 3 }, (_, i) => (
        <g key={i} transform={`translate(${r2(60 + rand() * 280)} ${r2(HORIZON - 10 + rand() * 50)}) scale(1.8)`}>
          <g className="sc-butterfly" style={{ animationDuration: `${r2(7 + rand() * 4)}s`, animationDelay: `-${r2(rand() * 6)}s` }}>
            <g className="sc-wings" style={{ animationDelay: `-${r2(rand() * 0.3)}s` }}>
              <ellipse cx="-4" cy="-3" rx="4.5" ry="5.5" fill={wings[i % 3]} />
              <ellipse cx="4" cy="-3" rx="4.5" ry="5.5" fill={wings[i % 3]} />
              <ellipse cx="-3" cy="3" rx="3" ry="3.5" fill={wings[(i + 1) % 3]} />
              <ellipse cx="3" cy="3" rx="3" ry="3.5" fill={wings[(i + 1) % 3]} />
            </g>
            <rect x="-0.8" y="-5" width="1.6" height="10" rx="0.8" fill="#3a2a22" />
          </g>
        </g>
      ))}
    </g>
  );
}

const DRAW: Record<Effect, (rand: Rand) => React.JSX.Element> = {
  sparkles: (rand) => Sparkles({ rand }),
  leaves: (rand) => Fall({ rand, colors: ["#d98a2b", "#e9b43a", "#8fae3a", "#c4602b"] }),
  petals: (rand) => Fall({ rand, colors: ["#ffc1d9", "#ff9ec4", "#fff0f6"], petal: true }),
  birds: (rand) => Birds({ rand }),
  fireflies: (rand) => Fireflies({ rand }),
  bubbles: (rand) => Bubbles({ rand }),
  dust: (rand) => Dust({ rand }),
  splash: (rand) => Splash({ rand }),
  rainbow: (rand) => Rainbow({ rand }),
  butterflies: (rand) => Butterflies({ rand }),
};

/** A rainbow sits behind the land and everyone; every other effect is in front of them. */
const BEHIND = new Set<Effect>(["rainbow"]);

export function Effects({ effects, seed, layer }: { effects: Effect[]; seed: string; layer: "back" | "front" }) {
  const shown = effects.filter((e) => BEHIND.has(e) === (layer === "back"));
  if (!shown.length) return null;
  return (
    <g data-testid={layer === "front" ? "effects" : undefined} data-effects={effects.join(" ")}>
      {shown.map((e) => <g key={e}>{DRAW[e](rng(`${seed}|${e}`))}</g>)}
    </g>
  );
}
