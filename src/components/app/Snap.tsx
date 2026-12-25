"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Camera, ImagePlus, Keyboard, X } from "lucide-react";
import { BOOK_LANGUAGES } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";

const MAX_PAGES = 4;
type Photo = { file: File; url: string };

/**
 * Snap the page: a live camera with corner guides and a shutter, a gallery button, or typing the text.
 * Up to 4 pages go in one story. Without a camera (or permission), the gallery takes over.
 */
export function Snap({ bookLanguage, startTyping = false, onBookLanguage, onRead, onTyped, onBack }: {
  bookLanguage: string;
  startTyping?: boolean;
  onBookLanguage: () => void;
  onRead: (files: File[]) => void;
  onTyped: (text: string) => void;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<"camera" | "type">(startTyping ? "type" : "camera");
  const [camera, setCamera] = useState<"starting" | "live" | "off">("starting");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [typed, setTyped] = useState("");
  const [flash, setFlash] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const pick = useRef<HTMLInputElement>(null);
  const native = useRef<HTMLInputElement>(null);
  const full = photos.length >= MAX_PAGES;

  const stopCamera = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  useEffect(() => {
    if (mode !== "camera") return;
    let cancelled = false;
    setCamera("starting");
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera");
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        if (video.current) {
          video.current.srcObject = s;
          await video.current.play().catch(() => {});
        }
        setCamera("live");
      } catch {
        if (!cancelled) setCamera("off");
      }
    })();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [mode, stopCamera]);

  // Free the photo previews when leaving.
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const add = (files: File[]) => {
    const next = files.slice(0, MAX_PAGES - photos.length).map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      return { file, url };
    });
    setPhotos((p) => [...p, ...next]);
  };

  const shoot = () => {
    const v = video.current;
    if (!v || !v.videoWidth || full) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")?.drawImage(v, 0, 0);
    setFlash((n) => n + 1);
    canvas.toBlob((blob) => blob && add([new File([blob], `page-${photos.length + 1}.jpg`, { type: "image/jpeg" })]), "image/jpeg", 0.9);
  };

  const book = BOOK_LANGUAGES.find((l) => l.code === bookLanguage);

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-4 px-5 py-5 lg:min-h-0 lg:py-10">
      <header className="flex items-center gap-3">
        <button className="icon-btn" onClick={onBack} aria-label="Back"><ArrowLeft size={22} strokeWidth={2.6} /></button>
        <h1 className="flex-1 text-xl font-extrabold sm:text-2xl">{mode === "camera" ? "Snap the page" : "Type the page"}</h1>
        <button className="chip" onClick={onBookLanguage} aria-label={`The book is in ${book?.name ?? "another language"}. Change`}>
          <span className="text-muted">Book:</span> <span lang={htmlLang(bookLanguage)}>{book?.native ?? "Indian"}</span>
        </button>
      </header>

      {mode === "camera" ? (
        <>
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[1.75rem] border-2 border-line bg-night-deep">
            <video ref={video} playsInline muted className={`h-full w-full object-cover ${camera === "live" ? "" : "hidden"}`} aria-label="Camera" />
            {camera !== "live" && (
              <button onClick={() => pick.current?.click()} disabled={full} className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center text-muted">
                <ImagePlus size={56} strokeWidth={1.8} aria-hidden />
                <span className="text-xl font-bold text-ink">{camera === "starting" ? "Opening the camera…" : "Choose a photo of the page"}</span>
                {camera === "off" && <span>No camera here, or it isn&apos;t allowed. Pick a photo instead.</span>}
              </button>
            )}
            {/* Corner guides: line the page up inside them. */}
            {["left-5 top-5 border-l-4 border-t-4 rounded-tl-2xl", "right-5 top-5 border-r-4 border-t-4 rounded-tr-2xl", "bottom-5 left-5 border-b-4 border-l-4 rounded-bl-2xl", "bottom-5 right-5 border-b-4 border-r-4 rounded-br-2xl"].map((c) => (
              <span key={c} className={`pointer-events-none absolute h-10 w-10 border-lamp ${c}`} aria-hidden />
            ))}
            <AnimatePresence>
              {flash > 0 && <motion.span key={flash} className="pointer-events-none absolute inset-0 bg-white" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.35 }} aria-hidden />}
            </AnimatePresence>
          </div>

          <div className="grid grid-cols-3 items-center">
            <button className="flex flex-col items-center gap-1 font-bold text-muted" onClick={() => pick.current?.click()} disabled={full}>
              <span className="icon-btn h-14 w-14 rounded-2xl"><ImagePlus size={26} aria-hidden /></span> Gallery
            </button>
            <button
              onClick={() => (camera === "live" ? shoot() : native.current?.click())}
              disabled={full}
              aria-label="Take a photo"
              className="mx-auto grid h-20 w-20 place-items-center rounded-full border-4 border-lamp transition-transform active:scale-90 disabled:opacity-40"
            >
              <span className="grid h-[3.9rem] w-[3.9rem] place-items-center rounded-full bg-lamp text-night"><Camera size={28} strokeWidth={2.6} aria-hidden /></span>
            </button>
            <button className="flex flex-col items-center gap-1 font-bold text-muted" onClick={() => { stopCamera(); setMode("type"); }}>
              <span className="icon-btn h-14 w-14 rounded-2xl"><Keyboard size={26} aria-hidden /></span> Type it
            </button>
          </div>
          <input ref={pick} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => { add(Array.from(e.target.files ?? [])); e.target.value = ""; }} data-testid="photo-input" />
          <input ref={native} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { add(Array.from(e.target.files ?? [])); e.target.value = ""; }} data-testid="camera-input" />

          {photos.length > 0 && (
            <div className="space-y-3">
              <ul className="flex gap-3" aria-label="Pages">
                {photos.map((p, i) => (
                  <li key={p.url} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.file.type === "application/pdf" ? <span className="grid h-24 w-[4.5rem] place-items-center rounded-xl bg-surface-2 font-bold">PDF</span> : <img src={p.url} alt={`Page ${i + 1}`} className="h-24 w-[4.5rem] rounded-xl object-cover ring-2 ring-line" />}
                    <button className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-rose text-night" onClick={() => setPhotos(photos.filter((_, j) => j !== i))} aria-label={`Remove page ${i + 1}`}><X size={16} strokeWidth={3} /></button>
                  </li>
                ))}
              </ul>
              <button className="btn btn-wide" onClick={() => { stopCamera(); onRead(photos.map((p) => p.file)); }}>
                Read {photos.length === 1 ? "this page" : `these ${photos.length} pages`}
              </button>
              <p className="text-center text-sm text-faint">{full ? "That's the most for one story." : `Add up to ${MAX_PAGES - photos.length} more pages, or read it now.`}</p>
            </div>
          )}
          <p className="mt-auto text-center text-sm text-faint">Photos go to Sarvam AI to be read, and nowhere else.</p>
        </>
      ) : (
        <div className="flex flex-1 flex-col gap-4">
          <textarea value={typed} onChange={(e) => setTyped(e.target.value)} rows={10} placeholder="Type or paste the page here…" className="input min-h-[16rem] flex-1" aria-label="Page text" lang={htmlLang(bookLanguage)} />
          <button className="btn btn-wide" disabled={typed.trim().length < 20} onClick={() => onTyped(typed.trim())}>Use this text</button>
          <button className="link self-center" onClick={() => setMode("camera")}>Use the camera instead</button>
        </div>
      )}
    </main>
  );
}
