"use client";

import { useMemo } from "react";
import { sentenceAt, splitSentences } from "@/lib/client/sentences";

/** Text in a card, paragraph by paragraph; while it is read aloud, the current sentence lights up. */
export function ReadAlong({ text, lang, playing, progress, testId }: { text: string; lang?: string; playing: boolean; progress: number; testId?: string }) {
  const paragraphs = useMemo(() => text.split(/\n\s*\n/).map((p) => splitSentences(p)).filter((p) => p.length > 0), [text]);
  const reading = playing ? sentenceAt(paragraphs.flat(), progress) : -1;
  let n = 0;
  return (
    <div className="panel story-text space-y-3 p-5 text-xl sm:p-6" lang={lang} data-testid={testId}>
      {paragraphs.map((sentences, p) => (
        <p key={p}>
          {sentences.map((s) => {
            const i = n++;
            return <span key={i} className={`rounded-lg transition-colors duration-200 ${reading === i ? "bg-lamp/25 text-ink" : reading >= 0 ? "text-muted" : ""}`}>{s} </span>;
          })}
        </p>
      ))}
    </div>
  );
}
