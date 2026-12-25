"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TraceEntry } from "@/lib/sarvam/client";
import { ApiError, buildKit, scanPages, shrinkImage, type ScanProgress } from "@/lib/client/api";
import { loadSettings, saveSettings, htmlLang } from "@/lib/client/settings";
import { loadActiveId, loadProfiles, newProfile, saveActiveId, saveProfiles, type Profile } from "@/lib/client/profiles";
import { listShelf, saveEntry, upsertInList, type ShelfEntry } from "@/lib/client/shelf";
import { Onboarding } from "./Onboarding";
import { WhoIsReading } from "./WhoIsReading";
import { Home } from "./Home";
import { Shell } from "./Shell";
import { LanguageSheet } from "./LanguageSheet";
import { Snap } from "./Snap";
import { Working } from "./Working";
import { CheckPage } from "./CheckPage";
import { StoryFlow } from "../story/StoryFlow";

type Screen =
  | { name: "start" }
  | { name: "onboard" }
  | { name: "who" }
  | { name: "home" }
  | { name: "snap"; typing?: boolean }
  | { name: "scanning"; progress: ScanProgress; photos: string[] }
  | { name: "check"; pages: string[]; bookLanguage: string; photos: string[] }
  | { name: "building"; pages: string[]; bookLanguage: string; entryId?: string }
  | { name: "story"; entry: ShelfEntry };

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()));

/** The whole reading app on one client page: who is reading, their shelf, snapping a page, and the story. */
export function KahaniApp() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>({ name: "start" });
  const [shelf, setShelf] = useState<ShelfEntry[]>([]);
  const [bookLanguage, setBookLanguage] = useState("en-IN");
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "language" | "book">(null);
  const [seconds, setSeconds] = useState(0);
  // Every Sarvam call of this visit, kept for the "How it works" page.
  const trace = useRef<TraceEntry[]>([]);
  const addTrace = useCallback((t: TraceEntry[]) => void trace.current.push(...t), []);

  const profile = profiles.find((p) => p.id === activeId) ?? null;

  // Saved data is read after the first render, so the server and the browser render the same page.
  useEffect(() => {
    const list = loadProfiles();
    const active = list.find((p) => p.id === loadActiveId()) ?? (list.length === 1 ? list[0] : null);
    setProfiles(list);
    setActiveId(active?.id ?? null);
    setBookLanguage(loadSettings().bookLanguage);
    setScreen(list.length === 0 ? { name: "onboard" } : active ? { name: "home" } : { name: "who" });
  }, []);

  // The book's language is remembered between visits.
  const chooseBookLanguage = (code: string) => {
    setBookLanguage(code);
    saveSettings({ ...loadSettings(), bookLanguage: code });
  };

  useEffect(() => {
    if (profile) listShelf(profile.id).then(setShelf);
  }, [profile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const busy = screen.name === "scanning" || screen.name === "building";
  useEffect(() => {
    if (!busy) return;
    setSeconds(0);
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [busy, screen.name]);

  const pick = (p: Profile) => {
    setActiveId(p.id);
    saveActiveId(p.id);
    setScreen({ name: "home" });
  };

  const addProfile = (draft: Omit<Profile, "id">) => {
    const p = newProfile(draft);
    const next = [...profiles, p];
    setProfiles(next);
    saveProfiles(next);
    pick(p);
  };

  const updateProfile = (p: Profile) => {
    const next = profiles.map((q) => (q.id === p.id ? p : q));
    setProfiles(next);
    saveProfiles(next);
  };

  const fail = (err: unknown, back: Screen) => {
    if (err instanceof ApiError) addTrace(err.trace);
    setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    setScreen(back);
  };

  const scan = async (files: File[]) => {
    setError(null);
    // Previews of the photos for the reading animation and the check screen.
    const photos = files.map((f) => (f.type.startsWith("image/") ? URL.createObjectURL(f) : ""));
    setScreen({ name: "scanning", progress: { stage: "uploading" }, photos });
    try {
      const shrunk = await Promise.all(files.map(async (f, i) => ({ name: f.name || `page-${i + 1}.jpg`, data: await shrinkImage(f) })));
      const result = await scanPages(shrunk, bookLanguage, { onProgress: (progress) => setScreen({ name: "scanning", progress, photos }) });
      addTrace(result.trace);
      setScreen({ name: "check", pages: result.pages.map((p) => p.text), bookLanguage, photos });
    } catch (err) {
      fail(err, { name: "snap" });
    }
  };

  /** Writes the story kit in the child's language. With `entryId`, retells an existing shelf story. */
  const build = async (pages: string[], pageLanguage: string, language: string, entryId?: string) => {
    if (!profile) return;
    setError(null);
    setScreen({ name: "building", pages, bookLanguage: pageLanguage, entryId });
    try {
      const result = await buildKit({ pages, childLanguage: language, childAge: profile.age, bookLanguage: pageLanguage });
      addTrace(result.trace);
      const old = shelf.find((e) => e.id === entryId);
      const entry: ShelfEntry = old
        ? { ...old, language, kit: result.kit, taught: undefined, quiz: undefined }
        : { id: newId(), profileId: profile.id, createdAt: Date.now(), language, bookLanguage: pageLanguage, pages, kit: result.kit };
      setShelf((list) => upsertInList(list, entry));
      void saveEntry(entry);
      setScreen({ name: "story", entry });
    } catch (err) {
      fail(err, entryId ? { name: "home" } : { name: "check", pages, bookLanguage: pageLanguage, photos: [] });
    }
  };

  const changeLanguage = (code: string) => {
    setSheet(null);
    if (!profile || code === profile.language) return;
    updateProfile({ ...profile, language: code });
    // In the middle of a story, the hero retells it in the new language.
    if (screen.name === "story") void build(screen.entry.pages, screen.entry.bookLanguage, code, screen.entry.id);
  };

  if (screen.name === "start") return <main className="min-h-dvh" />;
  if (screen.name === "onboard" || !profile)
    return (
      <div data-ready>
        {screen.name === "who" && profiles.length > 0 ? (
          <WhoIsReading profiles={profiles} onPick={pick} onAdd={() => setScreen({ name: "onboard" })} />
        ) : (
          <Onboarding onDone={addProfile} onCancel={profiles.length ? () => setScreen(profile ? { name: "home" } : { name: "who" }) : undefined} />
        )}
      </div>
    );
  if (screen.name === "who") return <div data-ready><WhoIsReading profiles={profiles} onPick={pick} onAdd={() => setScreen({ name: "onboard" })} /></div>;

  return (
    <div data-ready>
      <Shell
        profile={profile}
        profiles={profiles}
        mode={screen.name === "home" ? "app" : "focus"}
        onNew={() => { setError(null); setScreen({ name: "snap" }); }}
        onHome={() => { setError(null); setScreen({ name: "home" }); }}
        onPick={pick}
        onAdd={() => setScreen({ name: "onboard" })}
        onWho={() => setScreen({ name: "who" })}
        onLanguage={() => setSheet("language")}
      >
        {error && <p className="alert mx-5 mt-5" role="alert">{error}</p>}

        {screen.name === "home" && (
          <Home profile={profile} shelf={shelf} onNew={() => setScreen({ name: "snap" })} onType={() => setScreen({ name: "snap", typing: true })} onOpen={(entry) => setScreen({ name: "story", entry })} />
        )}

        {screen.name === "snap" && (
          <Snap
            bookLanguage={bookLanguage}
            startTyping={screen.typing}
            onBookLanguage={() => setSheet("book")}
            onRead={scan}
            onTyped={(text) => setScreen({ name: "check", pages: [text], bookLanguage, photos: [] })}
            onBack={() => setScreen({ name: "home" })}
          />
        )}

        {screen.name === "scanning" && <Working stage="read" photo={screen.photos[0]} seconds={seconds} />}

        {screen.name === "check" && (
          <CheckPage pages={screen.pages} photos={screen.photos} lang={htmlLang(screen.bookLanguage)} childName={profile.name} onConfirm={(pages) => build(pages, screen.bookLanguage, profile.language)} onBack={() => setScreen({ name: "snap" })} />
        )}

        {screen.name === "building" && <Working stage="write" seconds={seconds} />}

        {screen.name === "story" && (
          <StoryFlow
            key={`${screen.entry.id}-${screen.entry.language}`}
            entry={screen.entry}
            childName={profile.name}
            onTrace={addTrace}
            onUpdate={(entry) => {
              setShelf((list) => upsertInList(list, entry));
              setScreen({ name: "story", entry });
              void saveEntry(entry);
            }}
            onExit={() => setScreen({ name: "home" })}
            onNextPage={() => setScreen({ name: "snap" })}
            onLanguage={() => setSheet("language")}
          />
        )}
      </Shell>

      {sheet === "book" && (
        <LanguageSheet kind="book" title="The book is in…" note="So the page is read in the right script." value={bookLanguage} onChoose={(code) => { chooseBookLanguage(code); setSheet(null); }} onClose={() => setSheet(null)} />
      )}
      {sheet === "language" && (
        <LanguageSheet title="The hero speaks…" note={`Pick the language ${profile.name} hears at home.`} value={profile.language} onChoose={changeLanguage} onClose={() => setSheet(null)} />
      )}
    </div>
  );
}
