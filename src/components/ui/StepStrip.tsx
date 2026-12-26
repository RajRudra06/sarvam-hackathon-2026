"use client";

import { useT } from "@/lib/i18n";

/**
 * Where the child is in the story session: one pill per step, the current one in lamp yellow. Each step
 * reached so far is a button, so the child can go back to any of them (and forward again, up to the
 * furthest step reached).
 */
export function StepStrip({ steps, current, furthest = current, onPick }: { steps: string[]; current: number; furthest?: number; onPick?: (i: number) => void }) {
  const t = useT();
  return (
    <ol className="flex flex-1 items-center gap-1.5" aria-label={t("story.stepOf", { n: current + 1, total: steps.length, step: steps[current] })}>
      {steps.map((step, i) => {
        const pill = `block h-2.5 w-full rounded-full transition-colors duration-300 ${i < current ? "bg-lamp/60" : i === current ? "bg-lamp" : i <= furthest ? "bg-lamp/30" : "bg-line"}`;
        const reachable = onPick && i <= furthest && i !== current;
        return (
          <li key={step} className="flex-1" aria-current={i === current ? "step" : undefined}>
            {reachable ? (
              // A tall, invisible tap area around the thin pill, so small fingers can hit it.
              <button type="button" className="group block w-full py-3" onClick={() => onPick(i)} aria-label={t("story.goTo", { step })} title={step}>
                <span className={`${pill} group-hover:bg-lamp/80`} />
              </button>
            ) : (
              <span className="block py-3" title={step}><span className={pill} /></span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
