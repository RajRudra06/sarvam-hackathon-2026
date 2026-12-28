import type { Weather as WeatherKind } from "@/lib/scene/spec";
import { H, HORIZON, W, r2, rng } from "@/lib/scene/paint";

/**
 * Weather in front of the whole scene: rain (with splashes on the ground), a storm (heavy slanted rain,
 * lightning bolts and the sky flashing white), snow drifting down, gusts of wind, banks of fog, and the
 * shimmer of a hot day. Drawn on its own layer over the characters, so the rain falls on them too.
 * `few` thins the drops and flakes for small scenes, where many are on screen at once and a full
 * storm's worth would only blur into grey.
 */
export function Weather({ id, weather, seed, night, few = false }: { id: string; weather: WeatherKind; seed: string; night: boolean; few?: boolean }) {
  const rand = rng(`${seed}|weather`);
  const n = (count: number) => Array.from({ length: few ? Math.ceil(count * 0.4) : count }, (_, i) => i);

  if (weather === "rain" || weather === "storm") {
    const heavy = weather === "storm";
    const drops = n(heavy ? 110 : 60).map(() => ({ x: r2(rand() * (W + 80)), len: r2(8 + rand() * 10), t: r2((heavy ? 0.45 : 0.7) + rand() * 0.3), d: r2(rand() * 2) }));
    const splashes = n(heavy ? 12 : 8).map(() => ({ x: r2(rand() * W), y: r2(HORIZON + 20 + rand() * (H - HORIZON - 26)), d: r2(rand() * 1.2) }));
    // Each storm strikes on its own beat, so a list of stormy scenes never flashes all together.
    const beat = r2(rand() * 6);
    const bolt = (x: number) => {
      let y = 0;
      const pts = [[x, y]];
      while (y < HORIZON + 10) {
        y += 18 + rand() * 18;
        x += (rand() - 0.5) * 34;
        pts.push([r2(x), r2(Math.min(y, HORIZON + 10))]);
      }
      return pts.map((p) => p.join(",")).join(" ");
    };
    const rainColor = night ? "#b9c6ff" : "#e8f1ff";
    return (
      <g className={heavy ? "sc-storm" : "sc-rain-layer"} data-testid="weather" data-weather={weather}>
        {heavy && (
          <>
            {/* Two bolts on their own rhythms, each with the sky flashing as it strikes. */}
            <rect className="sc-flash" width={W} height={H} fill="#f4f7ff" style={{ animationDuration: "6.5s", animationDelay: `-${beat}s` }} />
            <rect className="sc-flash" width={W} height={H} fill="#f4f7ff" style={{ animationDuration: "9.7s", animationDelay: `-${r2(beat + 3.1)}s` }} />
            <polyline className="sc-bolt" points={bolt(90 + rand() * 80)} fill="none" stroke="#fffbe0" strokeWidth="3.5" strokeLinejoin="round" style={{ animationDuration: "6.5s", animationDelay: `-${beat}s` }} />
            <polyline className="sc-bolt" points={bolt(250 + rand() * 90)} fill="none" stroke="#fffbe0" strokeWidth="2.5" strokeLinejoin="round" style={{ animationDuration: "9.7s", animationDelay: `-${r2(beat + 3.1)}s` }} />
          </>
        )}
        <g transform={heavy ? "skewX(-14)" : "skewX(-6)"}>
          {drops.map((d, i) => (
            <line key={i} className="sc-particle sc-rain" x1={d.x} y1={-20} x2={d.x} y2={-20 + d.len} stroke={rainColor} strokeOpacity={0.75} strokeWidth={heavy ? 1.4 : 1.1} strokeLinecap="round"
              style={{ animationDuration: `${d.t}s`, animationDelay: `-${d.d}s` }} />
          ))}
        </g>
        {splashes.map((s, i) => (
          <ellipse key={i} className="sc-particle sc-splash" cx={s.x} cy={s.y} rx="5" ry="1.6" fill="none" stroke={rainColor} strokeOpacity="0.8" strokeWidth="1"
            style={{ animationDelay: `-${s.d}s`, transformOrigin: `${s.x}px ${s.y}px` }} />
        ))}
      </g>
    );
  }

  if (weather === "snow") {
    const flakes = n(55).map(() => ({ x: r2(rand() * W), r: r2(1 + rand() * 2.2), t: r2(6 + rand() * 6), d: r2(rand() * 12) }));
    return (
      <g data-testid="weather" data-weather="snow">
        {flakes.map((f, i) => (
          <circle key={i} className="sc-particle sc-snow" cx={f.x} cy={-6} r={f.r} fill="#ffffff" fillOpacity="0.92" style={{ animationDuration: `${f.t}s`, animationDelay: `-${f.d}s` }} />
        ))}
      </g>
    );
  }

  if (weather === "wind") {
    const gusts = n(9).map(() => ({ y: r2(20 + rand() * (H - 40)), w: r2(40 + rand() * 60), t: r2(1.4 + rand() * 1.4), d: r2(rand() * 3) }));
    return (
      <g data-testid="weather" data-weather="wind">
        {gusts.map((g, i) => (
          <path key={i} className="sc-particle sc-gust" d={`M0 ${g.y} q ${g.w / 2} -6 ${g.w} 0`} fill="none" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round"
            style={{ animationDuration: `${g.t}s`, animationDelay: `-${g.d}s` }} />
        ))}
      </g>
    );
  }

  if (weather === "fog") {
    const banks = n(4).map((i) => ({ y: r2(HORIZON - 40 + i * 26 + rand() * 10), t: r2(18 + rand() * 14), d: r2(rand() * 18) }));
    return (
      <g data-testid="weather" data-weather="fog">
        <defs>
          <radialGradient id={`${id}-fog`}>
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {banks.map((b, i) => (
          <ellipse key={i} className="sc-fog" cx={W / 2} cy={b.y} rx={W * 0.75} ry="26" fill={`url(#${id}-fog)`} style={{ animationDuration: `${b.t}s`, animationDelay: `-${b.d}s` }} />
        ))}
      </g>
    );
  }

  if (weather === "hot") {
    return (
      <g data-testid="weather" data-weather="hot">
        <defs>
          <linearGradient id={`${id}-heat`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff2b0" stopOpacity="0" />
            <stop offset="1" stopColor="#ffcf6b" stopOpacity="0.28" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill={`url(#${id}-heat)`} />
        {n(3).map((i) => (
          <path key={i} className="sc-particle sc-haze" d={`M-20 ${HORIZON - 6 + i * 14} q 30 -5 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0`} fill="none" stroke="#fff6d8" strokeOpacity="0.45" strokeWidth="2"
            style={{ animationDelay: `-${i * 1.3}s` }} />
        ))}
      </g>
    );
  }

  return null;
}
