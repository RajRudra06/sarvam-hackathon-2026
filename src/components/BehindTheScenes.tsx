"use client";

import type { TraceEntry } from "@/lib/sarvam/client";

/** Every Sarvam call this session made: which product, how long, whether it was retried. */
export function BehindTheScenes({ trace }: { trace: TraceEntry[] }) {
  if (trace.length === 0) return null;
  const total = trace.reduce((sum, t) => sum + t.ms, 0);
  return (
    <details className="card text-sm" data-testid="behind-the-scenes">
      <summary className="cursor-pointer font-semibold">Behind the scenes: {trace.length} Sarvam call{trace.length === 1 ? "" : "s"}, {(total / 1000).toFixed(1)} s</summary>
      <table className="mt-3 w-full text-left">
        <thead className="opacity-60">
          <tr><th>Product</th><th>Call</th><th>Status</th><th className="text-right">Time</th></tr>
        </thead>
        <tbody>
          {trace.map((t, i) => (
            <tr key={i} className="border-t border-black/5">
              <td>{t.product}</td>
              <td className="font-mono text-xs">{t.endpoint.replace(/\/[0-9a-f-]{20,}/i, "/…")}{t.attempt > 1 ? ` (retry ${t.attempt - 1})` : ""}</td>
              <td>{t.status ?? "—"}</td>
              <td className="text-right">{(t.ms / 1000).toFixed(1)} s</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
