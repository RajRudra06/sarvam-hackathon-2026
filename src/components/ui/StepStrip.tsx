/** Where the child is in the story session: one pill per step, the current one in lamp yellow. */
export function StepStrip({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex flex-1 items-center gap-1.5" aria-label={`Step ${current + 1} of ${steps.length}: ${steps[current]}`}>
      {steps.map((step, i) => (
        <li
          key={step}
          title={step}
          aria-current={i === current ? "step" : undefined}
          className={`h-2.5 flex-1 rounded-full transition-colors duration-300 ${i < current ? "bg-lamp/60" : i === current ? "bg-lamp" : "bg-line"}`}
        />
      ))}
    </ol>
  );
}
