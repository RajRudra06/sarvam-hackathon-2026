"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Mic, MicOff, Square, X } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { buddyVariables, type BuddyStart } from "@/lib/assistant/buddy-variables";
import { BuddyError, buddyReady, CHAT_SECONDS, CHATS_PER_DAY, chatsLeft, deviceId, noteChat, startBuddyChat, type BuddyChat, type BuddyProblem, type BuddyState } from "@/lib/client/buddy-chat";
import type { Profile } from "@/lib/client/profiles";
import type { ShelfEntry } from "@/lib/client/shelf";
import type { Book } from "@/lib/client/books";
import { htmlLang } from "@/lib/client/settings";
import { languageName } from "@/lib/languages";
import { useT, type MsgKey } from "@/lib/i18n";

const CHOICES: { start: BuddyStart; emoji: string; label: MsgKey }[] = [
  { start: "chat", emoji: "💬", label: "buddy.chat" },
  { start: "quiz", emoji: "❓", label: "buddy.quiz" },
  { start: "read", emoji: "📖", label: "buddy.read" },
  { start: "spell", emoji: "🔤", label: "buddy.spell" },
  { start: "so_far", emoji: "🧵", label: "buddy.soFar" },
];

const PROBLEMS: Record<BuddyProblem, MsgKey> = {
  "not-ready": "buddy.notReady",
  limit: "buddy.limit",
  mic: "buddy.mic",
  failed: "buddy.failed",
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * The voice buddy: the child's own setup animal, to talk with out loud about their shelf (Sarvam Voice
 * Agents). Outside the story flow, from home. At most 3 minutes a chat and 5 chats a day on this phone.
 * Opened from the buddy card with a `start` ("Quiz me"), the chat begins at once, with no second choice.
 */
export function BuddySheet({ profile, shelf, books, start, onClose }: { profile: Profile; shelf: ShelfEntry[]; books: Book[]; start?: BuddyStart; onClose: () => void }) {
  const t = useT();
  const lang = htmlLang(profile.language);
  const [ready, setReady] = useState<boolean | null>(null);
  const [left, setLeft] = useState(CHATS_PER_DAY);
  const [state, setState] = useState<"idle" | BuddyState>("idle");
  // The face follows the chat, but only once a state has lasted 0.7 s: the call can flip between
  // talking and listening several times a second, and each flip would start a new bounce.
  const [mood, setMood] = useState<"idle" | "happy" | "thinking">("idle");
  useEffect(() => {
    const next = state === "speaking" ? "happy" : state === "listening" ? "thinking" : "idle";
    const timer = setTimeout(() => setMood(next), 700);
    return () => clearTimeout(timer);
  }, [state]);
  const [lines, setLines] = useState<{ who: "buddy" | "child"; text: string }[]>([]);
  const [problem, setProblem] = useState<BuddyProblem | null>(null);
  const [seconds, setSeconds] = useState(CHAT_SECONDS);
  const [muted, setMuted] = useState(false);
  const chat = useRef<BuddyChat | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const transcript = useRef<HTMLOListElement>(null);

  const stop = useCallback(async () => {
    clearInterval(timer.current);
    const current = chat.current;
    chat.current = null;
    await current?.stop();
  }, []);

  useEffect(() => {
    void buddyReady().then(setReady);
    setLeft(chatsLeft());
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      void stop();
    };
  }, [onClose, stop]);

  useEffect(() => {
    if (state === "ended") {
      clearInterval(timer.current);
      chat.current = null;
    }
  }, [state]);

  useEffect(() => {
    transcript.current?.lastElementChild?.scrollIntoView?.({ block: "end" });
  }, [lines]);

  const begin = async (start: BuddyStart) => {
    if (chatsLeft() <= 0) return setProblem("limit");
    setProblem(null);
    setLines([]);
    setMuted(false);
    setSeconds(CHAT_SECONDS);
    try {
      chat.current = await startBuddyChat({
        variables: buddyVariables(profile, shelf, books, start),
        languageName: languageName(profile.language),
        device: deviceId(),
        onTranscript: (line) => setLines((all) => [...all, line]),
        onState: setState,
      });
      noteChat();
      setLeft(chatsLeft());
      const started = Date.now();
      timer.current = setInterval(() => {
        const remaining = CHAT_SECONDS - Math.floor((Date.now() - started) / 1000);
        setSeconds(Math.max(0, remaining));
        if (remaining <= 0) void stop();
      }, 500);
    } catch (error) {
      setState("idle");
      setProblem(error instanceof BuddyError ? error.problem : "failed");
    }
  };

  // The child already chose on the card: start that as soon as the buddy is known to be set up, saying
  // "Getting ready…" meanwhile instead of offering the same choice again.
  const started = useRef(false);
  const [launching, setLaunching] = useState(!!start);
  useEffect(() => {
    if (ready === false) setLaunching(false);
    if (!start || !ready || started.current) return;
    started.current = true;
    void begin(start).finally(() => setLaunching(false));
  }, [start, ready]);

  const toggleMute = () => {
    if (muted) chat.current?.unmute();
    else chat.current?.mute();
    setMuted(!muted);
  };

  const talking = state === "connecting" || state === "listening" || state === "speaking";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-scrim/70 sm:items-center sm:p-6" onClick={onClose}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buddy-title"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 32 }}
        className="panel flex max-h-[92dvh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-b-none p-6 sm:rounded-b-[var(--radius-card)]"
        onClick={(e) => e.stopPropagation()}
        data-testid="buddy"
      >
        <div className="flex items-start gap-3">
          <Sticker emoji={profile.avatar} size={72} mood={mood} />
          <div className="min-w-0 flex-1">
            <h2 id="buddy-title" className="text-2xl font-extrabold">{t("buddy.title")}</h2>
            <p className="text-muted">{t("buddy.note")}</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t("common.close")}><X size={22} strokeWidth={2.6} /></button>
        </div>

        {ready === false && <p className="hint" role="status">{t("buddy.notReady")}</p>}

        {launching && !talking && !problem && <p className="text-lg font-bold" role="status">{t("buddy.connecting")}</p>}

        {ready && !talking && !launching && (
          <>
            {shelf.length === 0 && <p className="text-muted">{t("buddy.emptyShelf")}</p>}
            <div className="grid grid-cols-2 gap-2" role="group" aria-label={t("buddy.choose")}>
              {CHOICES.map(({ start, emoji, label }, i) => (
                <button key={start} className={`answer text-left ${i === 0 ? "col-span-2" : ""}`} disabled={left <= 0} onClick={() => void begin(start)}>
                  <span aria-hidden className="text-2xl">{emoji}</span> {t(label)}
                </button>
              ))}
            </div>
            <p className="text-sm text-muted" data-testid="chats-left">{t("buddy.left", { n: left })}</p>
          </>
        )}

        {talking && (
          <div className="flex items-center justify-between gap-3" role="status">
            <span className="text-lg font-bold">{state === "connecting" ? t("buddy.connecting") : state === "speaking" ? t("buddy.speaking") : t("buddy.listening")}</span>
            <span className="chip" aria-label={t("buddy.timeLeft", { time: clock(seconds) })}>{clock(seconds)}</span>
          </div>
        )}

        {lines.length > 0 && (
          <ol ref={transcript} className="max-h-64 space-y-2 overflow-y-auto" aria-label={t("buddy.transcript")} data-testid="buddy-transcript">
            {lines.map((line, i) => (
              <li key={i} lang={lang} className={`story-text rounded-2xl px-4 py-2 ${line.who === "buddy" ? "bg-surface-2" : "ml-8 bg-lamp/20"}`}>
                <span className="sr-only">{line.who === "buddy" ? t("buddy.buddySaid") : t("buddy.youSaid")} </span>{line.text}
              </li>
            ))}
          </ol>
        )}

        {talking && (
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-small btn-ghost" onClick={toggleMute} disabled={state === "connecting"}>
              {muted ? <Mic size={20} aria-hidden /> : <MicOff size={20} aria-hidden />} {muted ? t("buddy.unmute") : t("buddy.mute")}
            </button>
            <button className="btn btn-small" onClick={() => void stop()}><Square size={18} aria-hidden /> {t("buddy.stop")}</button>
          </div>
        )}

        {state === "ended" && <p className="told" role="status">{t("buddy.bye")}</p>}
        {problem && <p className="alert" role="alert">{t(PROBLEMS[problem])}</p>}
      </motion.div>
    </div>
  );
}
