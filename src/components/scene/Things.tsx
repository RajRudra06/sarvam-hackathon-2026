"use client";

import { useEffect, useState } from "react";
import { isEmoji, type Place, type Scene } from "@/lib/scene/spec";
import { stickerSources } from "@/lib/client/sticker";
import { H, W, r2, rng } from "@/lib/scene/paint";

/**
 * Who is in the scene and what it is about, as stickers (Noto Emoji, animated where Google has an
 * animation), standing on the place's ground, each moving the way the story says: the crow flies, the
 * fox sleeps with a 💤, pebbles drop one after another into the pot. Positions are fractions of the
 * scene, so it scales with the card.
 */

/** Where feet touch the ground in each place (0 = top, 1 = bottom). */
const GROUND: Partial<Record<Place, number>> = {
  sky: 0.8, sea: 0.8, underwater: 0.74, home: 0.92, cave: 0.93, space: 0.93, beach: 0.9, pond: 0.9, river: 0.9,
};
const X = { left: 0.22, center: 0.5, right: 0.78 } as const;
const PROP_SIZE = { small: 0.09, medium: 0.14, big: 0.2 } as const;

/** A sticker that falls back to the plain emoji if the image won't load. Shown after hydration only. */
function Sticker({ emoji, flip, w }: { emoji: string; flip?: boolean; w: number }) {
  const sources = stickerSources(emoji);
  const [tried, setTried] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const style = flip ? { transform: "scaleX(-1)" } : undefined;
  if (!mounted || tried >= sources.length) {
    return <span className="block text-center leading-none" style={{ fontSize: `${r2(w * 82)}cqw`, ...style }}>{mounted ? emoji : null}</span>;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={sources[tried]} alt="" className="block h-auto w-full select-none" style={style} draggable={false} onError={() => setTried((t) => t + 1)} />;
}

/** One placed thing: `x`, `y` (its feet) and `w` are fractions of the scene. */
function Placed({ x, y, w, cls, delay, children, testId, shadow }: { x: number; y: number; w: number; cls: string; delay?: number; children: React.ReactNode; testId?: string; shadow?: boolean }) {
  return (
    <div className="absolute" style={{ left: `${r2(x * 100)}%`, top: `${r2(y * 100)}%`, width: `${r2(w * 100)}%`, transform: "translate(-50%, -100%)" }} data-testid={testId}>
      {shadow && <div className="absolute -bottom-[4%] left-1/2 h-[14%] w-[70%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(0_0_0/0.28),transparent)]" />}
      <div className={`relative ${cls}`} style={delay ? { animationDelay: `-${r2(delay)}s` } : undefined}>{children}</div>
    </div>
  );
}

const BUBBLE: Partial<Record<string, string>> = { sleep: "💤", think: "💭", talk: "💬", happy: "✨" };

export function Things({ scene, seed, characters, castSize = 0.26 }: { scene: Scene; seed: string; characters: { name: string; emoji: string }[]; castSize?: number }) {
  const rand = rng(`${seed}|things`);
  const ground = GROUND[scene.place] ?? 0.88;
  const flying = scene.place === "sky" || scene.place === "space";
  const items: React.JSX.Element[] = [];

  // Things first, so the characters stand in front of them.
  scene.props.forEach((p, i) => {
    const sky = p.at === "sky";
    const farAway = p.at === "far";
    const baseX = sky ? 0.2 + rand() * 0.6 : farAway ? 0.3 + rand() * 0.4 : X[p.at as keyof typeof X];
    // A thing in the same spot as a character moves aside a little, so both can be seen.
    const shared = !sky && !farAway && scene.cast.some((c) => c.at === p.at) ? (p.at === "right" ? -0.12 : 0.12) : 0;
    const w = PROP_SIZE[p.size] * (farAway ? 0.55 : 1);
    const y = sky ? 0.32 : farAway ? ground - 0.22 : ground - (p.motion === "fly" || p.motion === "float" ? 0.25 : 0);
    for (let k = 0; k < p.count; k++) {
      const spread = p.count > 1 ? (k - (p.count - 1) / 2) * w * 0.7 : 0;
      items.push(
        <Placed key={`p${i}-${k}`} testId="scene-prop" x={baseX + shared + spread} y={y - (p.count > 1 ? rand() * 0.03 : 0)} w={w * (p.count > 1 ? 0.85 : 1)}
          cls={`sc-m-${p.motion}`} delay={p.motion === "drop" ? k * 0.8 : rand() * 2} shadow={!sky && !farAway && p.motion !== "fly"}>
          <Sticker emoji={p.emoji} w={w} />
        </Placed>,
      );
    }
  });

  scene.cast.forEach((a, i) => {
    const who = characters.find((c) => c.name === a.name);
    // A kit saved before realEmoji (repair.ts) may hold letters where the sticker should be: leave them out.
    if (!who || !isEmoji(who.emoji)) return;
    const x = X[a.at] + (scene.cast.slice(0, i).some((b) => b.at === a.at) ? 0.16 : 0);
    const up = a.action === "fly" || flying ? 0.18 : a.action === "swim" && scene.place !== "underwater" ? -0.02 : 0;
    const bubble = BUBBLE[a.action];
    // Feet low enough that the whole character (and a flight upward) stays inside the scene.
    const feet = Math.max(ground - up, castSize * (W / H) + (a.action === "fly" || flying ? 0.12 : 0.04));
    items.push(
      <Placed key={`c${i}`} testId="scene-actor" x={x} y={feet} w={castSize} cls={`sc-a-${a.action}`} delay={rand() * 2} shadow={!flying && a.action !== "fly" && scene.place !== "underwater"}>
        <Sticker emoji={who.emoji} flip={a.at === "left"} w={castSize} />
        {bubble && (
          <div className="sc-bubble absolute -top-[18%] right-[-14%] w-[42%]"><Sticker emoji={bubble} w={0.11} /></div>
        )}
      </Placed>,
    );
  });

  return <div className="absolute inset-0" data-testid="scene-things">{items}</div>;
}
