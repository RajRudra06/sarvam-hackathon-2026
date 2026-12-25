"use client";

import { useRef, useState } from "react";
import { SAMPLE_PAGES, type SamplePage } from "@/lib/client/samples";

const MAX_PAGES = 4;

export interface PageInputProps {
  onPhotos: (files: File[]) => void;
  onSample: (sample: SamplePage) => void;
  onTyped: (text: string) => void;
}

export function PageInput({ onPhotos, onSample, onTyped }: PageInputProps) {
  const [mode, setMode] = useState<"photo" | "type">("photo");
  const [files, setFiles] = useState<File[]>([]);
  const [typed, setTyped] = useState("");
  const cameraRef = useRef<HTMLInputElement>(null);
  const pickRef = useRef<HTMLInputElement>(null);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    setFiles((current) => [...current, ...Array.from(list)].slice(0, MAX_PAGES));
  };

  return (
    <section className="card space-y-4" aria-label="Add a page">
      <h2 className="text-xl font-bold">Which page did you read today?</h2>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={mode === "photo"} onClick={() => setMode("photo")}>📷 Photo</button>
        <button role="tab" aria-selected={mode === "type"} onClick={() => setMode("type")}>⌨️ Type it</button>
      </div>

      {mode === "photo" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => cameraRef.current?.click()} disabled={files.length >= MAX_PAGES}>Take a photo</button>
            <button className="btn btn-quiet" onClick={() => pickRef.current?.click()} disabled={files.length >= MAX_PAGES}>Choose photos</button>
          </div>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => addFiles(e.target.files)} data-testid="camera-input" />
          <input ref={pickRef} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => addFiles(e.target.files)} data-testid="photo-input" />
          {files.length > 0 && (
            <>
              <ul className="space-y-1 text-sm">
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded-lg bg-white/70 px-3 py-2">
                    <span>Page {i + 1}: {f.name}</span>
                    <button className="link" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove page ${i + 1}`}>Remove</button>
                  </li>
                ))}
              </ul>
              <p className="text-sm opacity-70">{files.length < MAX_PAGES ? `You can add up to ${MAX_PAGES - files.length} more.` : "That's the most for one go."}</p>
              <button className="btn btn-big" onClick={() => onPhotos(files)}>Read {files.length === 1 ? "this page" : `these ${files.length} pages`}</button>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <textarea value={typed} onChange={(e) => setTyped(e.target.value)} rows={7} placeholder="Type or paste the page here…" className="input" aria-label="Page text" />
          <button className="btn btn-big" disabled={typed.trim().length < 20} onClick={() => onTyped(typed.trim())}>Use this text</button>
        </div>
      )}

      <div className="border-t border-black/10 pt-4">
        <p className="mb-2 text-sm font-semibold">No book nearby? Try a sample page:</p>
        <div className="grid grid-cols-2 gap-2">
          {SAMPLE_PAGES.map((s) => (
            <button key={s.id} className="sample" onClick={() => onSample(s)}>
              <span className="text-3xl" aria-hidden>{s.emoji}</span>
              <span className="font-semibold">{s.title}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
