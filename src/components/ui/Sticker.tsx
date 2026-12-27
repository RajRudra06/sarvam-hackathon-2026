"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { stickerSources } from "@/lib/client/sticker";

/**
 * The story's hero as a sticker (animated where Noto has one). `mood` changes make it react:
 * "happy" hops, "thinking" tilts. Falls back to the plain emoji if no image loads.
 */
export function Sticker({ emoji, size = 140, label, mood = "idle", className = "" }: { emoji: string; size?: number; label?: string; mood?: "idle" | "happy" | "thinking"; className?: string }) {
  const sources = stickerSources(emoji);
  const [tried, setTried] = useState(0);
  // The image is only rendered after hydration: an image that fails before React attaches onError
  // would otherwise stay broken instead of falling back.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => setTried(0), [emoji]);

  const animate =
    mood === "happy" ? { y: [0, -26, 0, -10, 0], rotate: [0, -6, 6, 0, 0] } : mood === "thinking" ? { rotate: [0, -8, -8, 0], y: 0 } : { y: 0, rotate: 0 };

  return (
    // No key on the mood: changing it only changes the motion, so the image is never dropped and
    // reloaded (that made the voice buddy's face flicker as it switched between talking and listening).
    <motion.div
      animate={animate}
      transition={{ duration: mood === "idle" ? 0 : 0.8, ease: "easeOut" }}
      className={`relative grid place-items-center ${className}`}
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {/* A soft lamp glow: a gradient, not a blur, so it never shows a clipped edge on the light morning sky. */}
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-lamp)_32%,transparent),transparent)]" aria-hidden />
      <div className="breathe relative h-full w-full">
        {!mounted ? null : tried < sources.length ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={sources[tried]} alt="" width={size} height={size} className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgb(0_0_0/0.35)]" onError={() => setTried((t) => t + 1)} draggable={false} />
        ) : (
          <span className="grid h-full w-full place-items-center" style={{ fontSize: size * 0.72, lineHeight: 1 }}>{emoji}</span>
        )}
      </div>
    </motion.div>
  );
}
