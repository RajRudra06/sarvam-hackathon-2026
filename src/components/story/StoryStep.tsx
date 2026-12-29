"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BookOpen, BookText, ChevronLeft, ChevronRight, Heart, Lightbulb, Loader2, Mic, Sparkles } from "lucide-react";
import { Sticker } from "@/components/ui/Sticker";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { ListenButton } from "@/components/ui/ListenButton";
import { useSpeech } from "@/lib/client/useSpeech";
import { translatePage } from "@/lib/client/api";
import { loadGrownUpVoice, sampleVoice, type GrownUpVoice } from "@/lib/client/grown-up-voice";
import { GrownUpVoiceSection } from "@/components/app/GrownUpVoiceSection";
import { htmlLang } from "@/lib/client/settings";
import { bookLines } from "@/lib/client/booklines";
import { splitSentences } from "@/lib/client/sentences";
import { repeatSentences } from "@/lib/repeat/match";
import { guessLanguage } from "@/lib/pagekit/language-check";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { cardLine } from "@/lib/pagekit/schema";
import { storyScenes } from "@/lib/scene/story";
import { Scene } from "@/components/scene/Scene";
/** Bulbul says at most this much in one request (MAX_TTS_CHARACTERS in src/lib/sarvam/tts.ts). */
const MAX_TTS_CHARACTERS = 2500;
import { ReadAlong } from "./ReadAlong";
import { RepeatAfterMe } from "./RepeatAfterMe";
import type { StepProps } from "./types";
import { useT } from "@/lib/i18n";

export type HearMode = "tells" | "explains" | "exact" | "repeat" | "voice";

/**
 * The story, in two short parts: the page, heard one of five ways, then the new words. Each way tells the
 * story once; none of them leads into a second retelling.
 * - tells: the hero tells it as a story. A young reader gets it one picture card at a time, each read
 *   aloud as it comes up; an older reader gets the whole telling at once, each sentence lighting up;
 * - explains: the hero says what it means and why things happen, and answers a curious child's questions;
 * - exact: the book's own words, translated word for word (Sarvam Translate) and read aloud;
 * - repeat: the book's sentences in the book's language; the hero reads one, the child says it back;
 * - voice: the same word-for-word page, read in a grown-up's own voice (voice cloning). With none saved
 *   on this phone, a grown-up records one right here (then the page is read in it), or tries the
 *   labelled sample voice for this page only.
 */
export function StoryStep({ kit, host, language, lang, voice, older, pages, bookLanguage, onTrace, onNext }: StepProps) {
  const t = useT();
  const [part, setPart] = useState<"tell" | "words">("tell");
  const [card, setCard] = useState(0);
  const [english, setEnglish] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [asked, setAsked] = useState<number | null>(null);
  const telling = useSpeech(language, onTrace, voice);
  const explaining = useSpeech(language, onTrace, voice);
  const answer = useSpeech(language, onTrace, voice);
  const line = useSpeech(language, onTrace, voice);
  const wordVoice = useSpeech(language, onTrace, voice);
  const event = kit.events[card];
  // Each card's moment, drawn: from the scene 105B wrote, or read from the card's own sentence.
  const scenes = useMemo(() => storyScenes(kit), [kit]);

  const [mode, setMode] = useState<HearMode>(older ? "explains" : "tells");
  const [exact, setExact] = useState<{ state: "idle" | "loading" | "error"; text?: string }>({ state: "idle" });
  const [showBook, setShowBook] = useState(false);
  const exactVoice = useSpeech(language, onTrace, voice);
  // undefined while loading from this phone; null when no grown-up has recorded a voice.
  const [grownUp, setGrownUp] = useState<GrownUpVoice | null | undefined>(undefined);
  const grownUpVoice = useSpeech(language, onTrace, voice, grownUp);
  // The recorder, open inside the story; and a voice just recorded, to read the page in straight away.
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  useEffect(() => {
    if (!justSaved || !grownUp || grownUp.sample || exact.text === undefined) return;
    setJustSaved(false);
    void grownUpVoice.play(exact.text);
  }, [justSaved, grownUp, exact.text]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    void loadGrownUpVoice().then(setGrownUp);
  }, []);
  // A young reader's telling, one card at a time: each card reads itself out once when it comes up (the
  // speaker plays it again).
  useEffect(() => {
    if (part === "tell" && mode === "tells" && !older && event) void line.play(cardLine(event));
  }, [part, card, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  // The new words are said once when they come up; tapping one says it with its meaning.
  useEffect(() => {
    if (part === "words" && kit.hardWords.length) void wordVoice.play(kit.hardWords.map((w) => w.word).join(", "));
  }, [part]); // eslint-disable-line react-hooks/exhaustive-deps
  const pageText = pages.join("\n\n");
  const samePage = bookLanguage === language;
  const native = SPOKEN_LANGUAGES.find((l) => l.code === language)?.native ?? language;
  // The book's own language, for "repeat after me" (a page scanned as "indic" is worked out from its letters).
  const bookSpoken = bookLanguage === "indic" ? guessLanguage(pageText, language) : bookLanguage;
  const sentences = useMemo(() => repeatSentences(pages, splitSentences), [pages]);
  const lines = useMemo(() => bookLines(kit.events, pages), [kit.events, pages]);
  const meaning = kit.meaning ?? kit.explanation;

  const loadExact = async () => {
    if (samePage) return setExact({ state: "idle", text: pageText });
    setExact({ state: "loading" });
    try {
      setExact({ state: "idle", text: await translatePage(pageText, bookLanguage, language, onTrace) });
    } catch {
      setExact({ state: "error" });
    }
  };
  const quiet = () => {
    line.stop();
    telling.stop();
    explaining.stop();
    answer.stop();
    exactVoice.stop();
    grownUpVoice.stop();
  };
  const pick = (next: HearMode) => {
    quiet();
    setMode(next);
    if ((next === "exact" || next === "voice") && exact.text === undefined && exact.state !== "loading") void loadExact();
  };
  const trySample = async () => {
    setGrownUp(await sampleVoice(t("voice.sampleName")));
  };
  const reader = mode === "tells" ? telling : mode === "explains" ? explaining : mode === "voice" ? grownUpVoice : exactVoice;
  // The hero starts as soon as the step opens: the first card for a young reader (above), the explanation
  // for an older one, each sentence lighting up as it goes. Once the page has been heard to the end, the
  // button that goes on glows.
  useEffect(() => {
    if (older && meaning.length <= MAX_TTS_CHARACTERS) void explaining.play(meaning);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    if (reader.state === "idle" && reader.progress >= 1) setHeard(true);
  }, [reader.state, reader.progress]);
  const cardsMode = mode === "tells" && !older;
  // An older reader hears it all at once; the picture above moves on through the story's moments as the
  // hero's voice moves through the telling.
  const followed = older && (mode === "tells" || mode === "explains") ? (mode === "tells" ? telling : explaining) : null;
  const moment = followed ? Math.min(kit.events.length - 1, Math.floor(followed.progress * kit.events.length)) : 0;
  const lastCard = card === kit.events.length - 1;
  const nudge = cardsMode ? lastCard && line.state === "idle" && line.progress >= 1 : heard;
  const spoken = cardsMode ? undefined : mode === "tells" ? kit.explanation : mode === "explains" ? meaning : mode === "exact" || (mode === "voice" && grownUp) ? exact.text : undefined;
  // The word-for-word page, read by the hero's voice or by the grown-up's.
  const pageReader = mode === "voice" ? grownUpVoice : exactVoice;
  const modes: { value: HearMode; icon: typeof BookOpen; label: React.ReactNode; name: string }[] = [
    { value: "tells", icon: BookOpen, name: t("hear.tells", { name: host.name }), label: t.rich("hear.tells", { name: <span lang={lang}>{host.name}</span> }) },
    { value: "explains", icon: Lightbulb, name: t("hear.explains", { name: host.name }), label: t.rich("hear.explains", { name: <span lang={lang}>{host.name}</span> }) },
    { value: "exact", icon: BookText, name: t("hear.exact"), label: t("hear.exact") },
    ...(sentences.length ? [{ value: "repeat" as const, icon: Mic, name: t("hear.repeat"), label: t("hear.repeat") }] : []),
    { value: "voice", icon: Heart, name: grownUp ? t("hear.readsIt", { name: grownUp.name }) : t("hear.grownUpReads"), label: grownUp ? t("hear.readsIt", { name: grownUp.name }) : t("hear.grownUpReads") },
  ];

  const goOn = () => {
    quiet();
    if (kit.hardWords.length) setPart("words");
    else onNext();
  };
  const listenLabel = mode === "exact" ? t("hear.listenPage") : t("common.listenTo", { name: mode === "voice" && grownUp ? grownUp.name : host.name });

  return (
    <div className="flex flex-1 flex-col gap-5">
      <AnimatePresence mode="wait">
        {part === "tell" && (
          <motion.section key="tell" className="flex flex-1 flex-col gap-4" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} aria-label={t("story.label")}>
            <div className="flex items-center gap-3">
              <Sticker emoji={host.emoji} size={60} mood={reader.state === "playing" || answer.state === "playing" ? "happy" : "idle"} label={host.name} />
              <h1 className="flex-1 text-2xl font-extrabold" lang={lang}>{host.name}</h1>
              {cardsMode && event && <button className="link shrink-0 text-sm" onClick={() => setEnglish(!english)}>{english ? t("events.hideEnglish") : t("events.showEnglish")}</button>}
            </div>
            {/* Small chips: as big boxes they took ~190px and pushed the card's words below the fold. On a phone
                they are one row that scrolls sideways (wrapped, the long labels took four rows); wider, they wrap. */}
            <div role="radiogroup" aria-label={t("hear.label")} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {modes.map(({ value, icon: Icon, label, name }) => (
                <button key={value} role="radio" aria-checked={mode === value} aria-label={name} onClick={() => pick(value)}
                  className={`flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-3 py-1.5 text-left text-sm font-bold leading-tight transition-colors ${mode === value ? "border-lamp bg-lamp text-on-lamp" : "border-line bg-night-deep/60 text-muted hover:text-ink"}`}>
                  <Icon size={18} className="shrink-0" aria-hidden />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {spoken && spoken.length <= MAX_TTS_CHARACTERS && (
              <ListenButton state={reader.state} onClick={() => { answer.stop(); reader.toggle(spoken); }} label={listenLabel} />
            )}

            {cardsMode && event && (
              <div className="flex flex-col gap-3" data-testid="story-cards">
                <AnimatePresence mode="wait">
                  <motion.div key={card} className="panel flex flex-col overflow-hidden text-center lg:flex-row lg:items-center" data-testid="story-card" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>
                    <Scene scene={scenes[card]} seed={`${kit.title}|${event.id}`} characters={kit.characters} className="w-full shrink-0 border-b border-line lg:w-3/5 lg:self-start lg:border-b-0 lg:border-r" />
                    {/* Laptops: the words beside the picture, so both show above the yellow button. */}
                    <div className="flex flex-col items-center gap-3 p-5 lg:flex-1">
                    <p className="story-text text-2xl font-bold" lang={lang} data-testid="card-text">{cardLine(event)}</p>
                    {english && (
                      <div className="max-w-prose space-y-2 text-base text-muted">
                        <p>{event.text}</p>
                        {lines[event.id] && (
                          <p data-testid="book-line">
                            <span className="block text-xs font-bold uppercase tracking-wide text-faint">{t("events.inBook")}</span>
                            <span lang={bookLanguage === "indic" ? undefined : htmlLang(bookLanguage)}>{lines[event.id]}</span>
                          </p>
                        )}
                      </div>
                    )}
                    <SpeakButton state={line.state} onClick={() => line.toggle(cardLine(event))} label={t("common.listen")} size="small" />
                    </div>
                  </motion.div>
                </AnimatePresence>
                <div className="flex items-center justify-between gap-3">
                  <button className="icon-btn" onClick={() => { line.stop(); setCard(card - 1); }} disabled={card === 0} aria-label={t("events.previous")}><ChevronLeft size={24} /></button>
                  <ol className="flex gap-1.5" aria-label={t("events.cardOf", { n: card + 1, total: kit.events.length })}>
                    {kit.events.map((e, i) => <li key={e.id} className={`h-2.5 rounded-full transition-all ${i === card ? "w-6 bg-lamp" : "w-2.5 bg-line"}`} />)}
                  </ol>
                  <button className="icon-btn" onClick={() => { line.stop(); setCard(card + 1); }} disabled={lastCard} aria-label={t("events.nextCard")}><ChevronRight size={24} /></button>
                </div>
              </div>
            )}

            {followed && (
              <div className="panel relative mx-auto w-full overflow-hidden" style={{ maxWidth: "min(100%, max(15rem, calc((100dvh - 36rem) * 5 / 3)))" }} data-testid="story-scene" data-moment={moment}>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={moment} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                    <Scene scene={scenes[moment]} seed={`${kit.title}|${kit.events[moment].id}`} characters={kit.characters} />
                  </motion.div>
                </AnimatePresence>
              </div>
            )}

            {mode === "tells" && older && <ReadAlong text={kit.explanation} lang={lang} playing={telling.state === "playing"} progress={telling.progress} />}

            {mode === "explains" && (
              <div className="space-y-4">
                <ReadAlong text={meaning} lang={lang} playing={explaining.state === "playing"} progress={explaining.progress} testId="meaning-text" />
                {!!kit.wonder?.length && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-2 font-bold text-muted"><Sparkles size={18} className="text-lamp-text" aria-hidden /> {t.rich("hear.ask", { name: <span lang={lang}>{host.name}</span> })}</p>
                    <ul className="space-y-2">
                      {kit.wonder.map((w, i) => (
                        <li key={i}>
                          <button className={`panel w-full p-4 text-left transition-colors ${asked === i ? "border-lamp" : ""}`} aria-expanded={asked === i}
                            onClick={() => { reader.stop(); if (asked === i) { answer.stop(); setAsked(null); } else { setAsked(i); answer.play(w.a); } }}>
                            <span className="story-text block text-lg font-bold" lang={lang}>{w.q}</span>
                            {asked === i && <span className="story-text mt-2 flex items-start gap-2 text-lg text-muted" lang={lang} data-testid="wonder-answer"><span aria-hidden>{host.emoji}</span> {w.a}</span>}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {mode === "repeat" && (
              <RepeatAfterMe sentences={sentences} language={bookSpoken} lang={htmlLang(bookSpoken)} voice={voice} hostName={host.name} onTrace={onTrace}
                onDone={goOn} doneLabel={kit.hardWords.length ? t("events.newWords") : t("events.play")} />
            )}

            {mode === "voice" && recordingVoice && (
              <div className="space-y-3" data-testid="record-in-story">
                <GrownUpVoiceSection onSaved={(saved) => { setGrownUp(saved); setRecordingVoice(false); setJustSaved(true); }} />
                <button className="btn btn-small btn-ghost" onClick={() => setRecordingVoice(false)}>{t("common.back")}</button>
              </div>
            )}

            {mode === "voice" && grownUp === null && !recordingVoice && (
              <div className="panel space-y-3 p-5" data-testid="voice-intro">
                <p className="text-lg">{t("hear.voiceIntro")}</p>
                <div className="flex flex-wrap gap-3">
                  <button className="btn btn-small" onClick={() => setRecordingVoice(true)}><Mic size={20} aria-hidden /> {t("hear.recordMine")}</button>
                  <button className="btn btn-small btn-ghost" onClick={() => void trySample()}><Heart size={20} aria-hidden /> {t("voice.trySample")}</button>
                </div>
              </div>
            )}

            {(mode === "exact" || (mode === "voice" && grownUp && !recordingVoice)) && (
              <div className="space-y-3">
                {mode === "voice" && grownUp?.sample && (
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="flex-1 text-sm text-muted" data-testid="sample-note">{t("hear.sampleNote")}</p>
                    <button className="btn btn-small btn-ghost" onClick={() => { quiet(); setRecordingVoice(true); }}><Mic size={20} aria-hidden /> {t("hear.recordMine")}</button>
                  </div>
                )}
                {exact.state === "loading" && (
                  <p className="panel flex items-center gap-3 p-5 text-lg font-bold" role="status"><Loader2 className="spin" aria-hidden /> {t("hear.translating")}</p>
                )}
                {exact.state === "error" && (
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="alert flex-1" role="alert">{t("hear.translateFailed")}</p>
                    <button className="btn btn-small" onClick={() => void loadExact()}>{t("hear.tryAgain")}</button>
                  </div>
                )}
                {exact.text !== undefined && (
                  <>
                    <ReadAlong text={exact.text} lang={lang} playing={pageReader.state === "playing"} progress={pageReader.progress} testId="exact-text" />
                    <p className="flex items-start gap-2 text-sm text-muted">
                      <BookText size={18} className="mt-0.5 shrink-0" aria-hidden />
                      <span>{samePage ? t("hear.asPrinted") : t.rich("hear.wordForWord", { language: <span lang={lang}>{native}</span> })}
                        {!samePage && <> <button className="link" onClick={() => setShowBook(!showBook)} aria-expanded={showBook}>{showBook ? t("hear.hideBook") : t("hear.showBook")}</button></>}
                      </span>
                    </p>
                    {showBook && !samePage && (
                      <div className="panel story-text space-y-2 p-4 text-base text-muted" lang={bookLanguage === "indic" ? undefined : htmlLang(bookLanguage)} data-testid="book-text">
                        {pageText.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            {mode !== "repeat" && (
              <div className="action-bar">
                <button className={`btn btn-wide${nudge ? " nudge" : ""}`} data-nudge={nudge || undefined}
                  onClick={() => { if (cardsMode && !lastCard) { line.stop(); setCard(card + 1); } else goOn(); }}>
                  {cardsMode && !lastCard ? t("common.next") : kit.hardWords.length ? t("events.newWords") : t("events.play")}
                </button>
              </div>
            )}
          </motion.section>
        )}

        {part === "words" && (
          <motion.section key="words" className="flex flex-1 flex-col gap-4" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} aria-label={t("words.title")}>
            <h1 className="text-2xl font-extrabold">{t("words.title")}</h1>
            <p className="text-muted">{t("words.note")}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {kit.hardWords.map((w, i) => (
                <button key={i} onClick={() => { if (open === i) { setOpen(null); wordVoice.stop(); } else { setOpen(i); void wordVoice.play(`${w.word}. ${w.meaning}`); } }} aria-expanded={open === i} className={`panel min-h-[5rem] p-4 text-left transition-colors ${open === i ? "border-lamp" : ""}`}>
                  <span className="block text-2xl font-extrabold">{w.word}</span>
                  {open === i && <span className="story-text mt-1 block text-lg text-muted" lang={lang}>{w.meaning}</span>}
                </button>
              ))}
            </div>
            <div className="action-bar">
              <button className="btn btn-wide" onClick={() => { wordVoice.stop(); onNext(); }}>{t("events.play")}</button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
