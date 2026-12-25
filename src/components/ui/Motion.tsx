"use client";

import { MotionConfig } from "motion/react";

/** Animations respect the device's "reduce motion" setting: movement is dropped, fades stay. */
export function Motion({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
