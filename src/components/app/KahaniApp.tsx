"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { TraceEntry } from "@/lib/sarvam/client";
import { ApiError, buildKit, describePagePicture, scanPages, shrinkImage, type ScanProgress } from "@/lib/client/api";
import { loadSettings, saveSettings, htmlLang } from "@/lib/client/settings";
import { loadActiveId, loadProfiles, newProfile, saveActiveId, saveProfiles, type Profile } from "@/lib/client/profiles";
import { addEntries, allEntries, deleteEntries, deleteProfileEntries, listShelf, saveEntry, upsertInList, type ShelfEntry } from "@/lib/client/shelf";
import { addBooks, allBooks, bookContext, bookPages, deleteBooks, listBooks, nextPageNumber, saveBook, suggestTitle, type Book } from "@/lib/client/books";
import { BackupError, backupFileName, makeBackup, newProfiles, parseBackup } from "@/lib/client/backup";
import { Onboarding } from "./Onboarding";
import { WhoIsReading } from "./WhoIsReading";
import { ParentArea } from "./ParentArea";
import { Home } from "./Home";
import { Shell } from "./Shell";
import { LanguageSheet } from "./LanguageSheet";
import { BuddySheet } from "@/components/buddy/BuddySheet";
import type { BuddyStart } from "@/lib/assistant/buddy-variables";
import { AboutSheet } from "./AboutSheet";
import { Snap } from "./Snap";
import { Working } from "./Working";
import { CheckPage } from "./CheckPage";
import { BookPicker, type BookChoice } from "./BookPicker";
import { BookView } from "./BookView";
import { StoryFlow } from "../story/StoryFlow";
import { Switching } from "../story/Switching";
import type { PageKit } from "@/lib/pagekit/schema";
import { useSky } from "@/components/ui/SkySwitch";
import { startOver } from "@/lib/client/reset";
import { I18nProvider, loadMessages, translator, type Messages, type Translate } from "@/lib/i18n";
import { CallsSheet } from "./CallsSheet";
import { DEMO_BOOK_ID, DEMO_CHILD, sampleFile, seedDemoShelf, type SamplePage } from "@/lib/demo/demo";
import { markTried, type TourId } from "@/lib/demo/tour";

type Screen =
  | { name: "start" }
  | { name: "onboard" }
  | { name: "who" }
  | { name: "parent" }
  | { name: "edit"; profile: Profile }
  | { name: "home" }
  | { name: "snap"; typing?: boolean }
  | { name: "scanning"; progress: ScanProgress; photos: string[] }
  | { name: "check"; pages: string[]; bookLanguage: string; photos: string[]; picture?: string | null }
  | { name: "which-book"; pages: string[]; bookLanguage: string; picture?: string }
  | { name: "book"; bookId: string }
  | { name: "building"; pages: string[]; bookLanguage: string; entryId?: string }
  | { name: "story"; entry: ShelfEntry; step?: number };

/** An error as the family should read it, in the app language where it is one the app knows. */
function errorText(err: unknown, t: Translate): string {
  if (err instanceof ApiError) {
    if (err.status === 402) return t("error.credits");
    if (err.status === 429) return t("error.busy");
    if (err.status === 500) return t("common.somethingWrong");
    if (/found no text/i.test(err.message)) return t("error.noText");
    return err.message;
  }
  return err instanceof Error && err.message ? err.message : t("common.somethingWrong");
}

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()));

/** The whole reading app on one client page: who is reading, their shelf, snapping a page, and the story. */
export function KahaniApp() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>({ name: "start" });
  const [shelf, setShelf] = useState<ShelfEntry[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  // Set when the next page snapped belongs to a book already (its "Read the next page"): no need to ask.
  const [nextBook, setNextBook] = useState<{ bookId: string; pageNumber?: number } | null>(null);
  const [bookLanguage, setBookLanguage] = useState("en-IN");
  const [error, setError] = useState<string | null>(null);
  /** The language a story is switching to, while its new kit is made. */
  const [switching, setSwitching] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "language" | "book" | "app" | "about" | "buddy" | "calls">(null);
  // What the child tapped on the buddy card ("Quiz me"…): the buddy starts it straight away.
  const [buddyStart, setBuddyStart] = useState<BuddyStart | undefined>(undefined);
  // The sidebar's shelf button: home, scrolled to the shelf (it did nothing while home was already open).
  const showShelf = () => {
    setError(null);
    setScreen({ name: "home" });
    let tries = 0;
    const bring = () => {
      const shelfEl = document.getElementById("shelf");
      if (!shelfEl) return void (tries++ < 20 && setTimeout(bring, 50));
      const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      shelfEl.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
      shelfEl.querySelector("h2")?.focus({ preventScroll: true });
    };
    setTimeout(bring, 0);
  };
  const [seconds, setSeconds] = useState(0);
  // The grown-ups' gate is opened once per visit.
  const [parentUnlocked, setParentUnlocked] = useState(false);
  // The grown-ups' lock closes again whenever they leave (changing a child counts as staying in).
  useEffect(() => {
    if (screen.name !== "parent" && screen.name !== "edit") setParentUnlocked(false);
  }, [screen.name]);
  const [storyCounts, setStoryCounts] = useState<Record<string, number>>({});
  // The app's own words: English until a grown-up picks another app language.
  const [appLanguage, setAppLanguage] = useState("en-IN");
  const [messages, setMessages] = useState<Messages>({});
  const t = useMemo(() => translator(messages), [messages]);
  // Morning or night sky: by the clock unless a grown-up fixed one (src/components/ui/SkySwitch.tsx).
  const sky = useSky();

  // Every Sarvam call of this visit, kept for the "How it works" page.
  const trace = useRef<TraceEntry[]>([]);
  const addTrace = useCallback((t: TraceEntry[]) => void trace.current.push(...t), []);

  const profile = profiles.find((p) => p.id === activeId) ?? null;

  // Saved data is read after the first render, so the server and the browser render the same page.
  // The app language's words are loaded before the first screen, so it never flashes in English.
  // "Try a sample story" (/read?try): the made-up demo child, with her shelf, skipping setup.
  useEffect(() => {
    let list = loadProfiles();
    const trying = new URLSearchParams(window.location.search).has("try");
    if (trying) {
      if (!list.some((p) => p.id === DEMO_CHILD.id)) {
        list = [...list.slice(0, 7), DEMO_CHILD];
        saveProfiles(list);
      }
      saveActiveId(DEMO_CHILD.id);
    }
    const active = list.find((p) => p.id === loadActiveId()) ?? (list.length === 1 ? list[0] : null);
    const settings = loadSettings();
    const code = settings.appLanguage ?? "en-IN";
    void Promise.all([loadMessages(code), trying ? seedDemoShelf(Date.now()) : null]).then(([m]) => {
      // The link is cleaned only once her shelf is saved, so a second run of this effect waits for it too.
      if (trying) window.history.replaceState(null, "", "/read");
      setAppLanguage(code);
      setMessages(m);
      setProfiles(list);
      setActiveId(active?.id ?? null);
      setBookLanguage(settings.bookLanguage);
      setScreen(list.length === 0 ? { name: "onboard" } : active ? { name: "home" } : { name: "who" });
    });
  }, []);

  const chooseAppLanguage = async (code: string) => {
    saveSettings({ ...loadSettings(), appLanguage: code });
    const m = await loadMessages(code);
    setAppLanguage(code);
    setMessages(m);
  };

  // The book's language is remembered between visits.
  const chooseBookLanguage = (code: string) => {
    setBookLanguage(code);
    saveSettings({ ...loadSettings(), bookLanguage: code });
  };

  useEffect(() => {
    if (!profile) return;
    listShelf(profile.id).then(setShelf);
    listBooks(profile.id).then(setBooks);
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

  const openParent = async () => {
    const counts: Record<string, number> = {};
    for (const e of await allEntries()) counts[e.profileId] = (counts[e.profileId] ?? 0) + 1;
    setStoryCounts(counts);
    setScreen({ name: "parent" });
  };

  const removeProfile = async (p: Profile) => {
    await deleteProfileEntries(p.id);
    await deleteBooks({ profileId: p.id });
    const next = profiles.filter((q) => q.id !== p.id);
    setProfiles(next);
    saveProfiles(next);
    setStoryCounts(({ [p.id]: _gone, ...rest }) => rest);
    if (p.id === activeId) {
      const other = next[0] ?? null;
      setActiveId(other?.id ?? null);
      if (other) saveActiveId(other.id);
      else window.localStorage.removeItem("kahani-saathi:active-profile");
    }
    if (next.length === 0) setScreen({ name: "onboard" });
  };

  const saveBackup = async () => {
    const backup = makeBackup(profiles, await allEntries(), await allBooks());
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFileName();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const restoreBackup = async (file: File): Promise<string> => {
    try {
      const backup = parseBackup(await file.text());
      const added = newProfiles(profiles, backup);
      const next = [...profiles, ...added].slice(0, 8);
      setProfiles(next);
      saveProfiles(next);
      const stories = await addEntries(backup.shelf);
      await addBooks(backup.books);
      if (profile) {
        listShelf(profile.id).then(setShelf);
        listBooks(profile.id).then(setBooks);
      }
      await openParent();
      return t("parent.restored", { children: t.n("parent.children", added.length), stories: t.n("parent.stories", stories) });
    } catch (err) {
      if (err instanceof BackupError) return t(err.kind === "newer" ? "parent.newerBackup" : "parent.notBackup");
      return t("parent.cantRead");
    }
  };

  const fail = (err: unknown, back: Screen) => {
    if (err instanceof ApiError) addTrace(err.trace);
    setError(errorText(err, t));
    setScreen(back);
  };

  const scan = async (files: File[], language = bookLanguage) => {
    setError(null);
    // Previews of the photos for the reading animation and the check screen.
    const photos = files.map((f) => (f.type.startsWith("image/") ? URL.createObjectURL(f) : ""));
    setScreen({ name: "scanning", progress: { stage: "uploading" }, photos });
    try {
      const shrunk = await Promise.all(files.map(async (f, i) => ({ name: f.name || `page-${i + 1}.jpg`, data: await shrinkImage(f) })));
      // Token Factory looks at the picture while Document AI reads the words; neither waits for the other.
      const looking = describePagePicture(shrunk);
      const result = await scanPages(shrunk, language, { onProgress: (progress) => setScreen({ name: "scanning", progress, photos }) });
      addTrace(result.trace);
      const pages = result.pages.map((p) => p.text);
      setScreen({ name: "check", pages, bookLanguage: language, photos, picture: null });
      // The picture card fills in when it arrives, if the grown-up is still on this check screen.
      void looking.then(({ picture, trace }) => {
        addTrace(trace);
        if (picture) setScreen((s) => (s.name === "check" && s.pages === pages ? { ...s, picture } : s));
      });
    } catch (err) {
      fail(err, { name: "snap" });
    }
  };

  /** A sample page from the photo screen: its real photo goes through the same live reading. */
  const readSample = async (sample: SamplePage) => {
    setError(null);
    try {
      await scan([await sampleFile(sample)], sample.language);
    } catch (err) {
      fail(err, { name: "snap" });
    }
  };

  /**
   * Writes the story kit in the child's language. With `entryId`, retells an existing shelf story. With
   * `place`, the page goes into that book, and 105B hears the story so far. `picture`: what the page's
   * picture shows, if Token Factory saw one.
   */
  const build = async (pages: string[], pageLanguage: string, language: string, entryId?: string, place?: { book: Book; pageNumber?: number }, picture?: string) => {
    if (!profile) return;
    setError(null);
    setScreen({ name: "building", pages, bookLanguage: pageLanguage, entryId });
    const old = shelf.find((e) => e.id === entryId);
    const book = place?.book ?? books.find((b) => b.id === old?.bookId);
    const pageNumber = place ? place.pageNumber : old?.pageNumber;
    try {
      const context = book ? bookContext(book, shelf, { entryId, pageNumber }) : undefined;
      const result = await buildKit({ pages, childLanguage: language, childAge: profile.age, bookLanguage: pageLanguage, ...(context ? { book: context } : {}), ...(picture ? { picture } : {}) });
      addTrace(result.trace);
      const entry: ShelfEntry = old
        ? { ...old, language, kit: result.kit, taught: undefined, quiz: undefined }
        : { id: newId(), profileId: profile.id, createdAt: Date.now(), language, bookLanguage: pageLanguage, pages, kit: result.kit, ...(book ? { bookId: book.id, pageNumber } : {}), ...(picture ? { picture } : {}) };
      setNextBook(null);
      setShelf((list) => upsertInList(list, entry));
      void saveEntry(entry);
      if (!old) markTried("snap");
      if (!old && book) markTried("book");
      setScreen({ name: "story", entry });
    } catch (err) {
      fail(err, entryId ? { name: "home" } : { name: "check", pages, bookLanguage: pageLanguage, photos: [], picture });
    }
  };

  /** After "Is this the page?": straight on for a book's next page, else ask whether it is from a book. */
  const confirmPage = (pages: string[], pageLanguage: string, picture?: string) => {
    if (!profile) return;
    const book = nextBook && books.find((b) => b.id === nextBook.bookId);
    if (book) return void build(pages, pageLanguage, profile.language, undefined, { book, pageNumber: nextBook!.pageNumber }, picture);
    setScreen({ name: "which-book", pages, bookLanguage: pageLanguage, picture });
  };

  const chooseBook = async (choice: BookChoice | null, pages: string[], pageLanguage: string, picture?: string) => {
    if (!profile) return;
    if (!choice) return void build(pages, pageLanguage, profile.language, undefined, undefined, picture);
    let book = books.find((b) => b.id === choice.bookId);
    if (!book && choice.newTitle) {
      book = { id: newId(), profileId: profile.id, title: choice.newTitle, createdAt: Date.now() };
      setBooks((list) => [book!, ...list]);
      await saveBook(book);
    }
    if (book) void build(pages, pageLanguage, profile.language, undefined, { book, pageNumber: choice.pageNumber }, picture);
  };

  const updateBook = (book: Book) => {
    setBooks((list) => list.map((b) => (b.id === book.id ? book : b)));
    void saveBook(book);
  };

  const removeBook = async (book: Book) => {
    const ids = shelf.filter((e) => e.bookId === book.id).map((e) => e.id);
    await deleteEntries(ids);
    await deleteBooks({ ids: [book.id] });
    setShelf((list) => list.filter((e) => !ids.includes(e.id)));
    setBooks((list) => list.filter((b) => b.id !== book.id));
    setScreen({ name: "home" });
  };

  /** Snap the next page of a book: it goes straight into that book, numbered after the last. */
  const snapForBook = (bookId: string, pageNumber?: number) => {
    setError(null);
    setNextBook({ bookId, pageNumber: pageNumber ?? nextPageNumber(bookId, shelf) });
    setScreen({ name: "snap" });
  };
  const snapNew = (typing?: boolean) => {
    setError(null);
    setNextBook(null);
    setScreen({ name: "snap", typing });
  };
  const bookFor = (bookId?: string) => books.find((b) => b.id === bookId);

  /**
   * In the middle of a story, the hero retells it in another language on the same step: from the page's
   * saved kit for that language if it has been told in it before, else from one new kit (the story stays
   * on screen meanwhile, under a small "switching" note). If that fails, the story stays as it was.
   */
  const retell = async (entry: ShelfEntry, language: string) => {
    if (!profile) return;
    const kits = { ...entry.kits, [entry.language]: entry.kit };
    const show = (kit: PageKit) => {
      const next: ShelfEntry = { ...entry, language, kit, kits: { ...kits, [language]: kit }, taught: undefined, quiz: undefined };
      setShelf((list) => upsertInList(list, next));
      void saveEntry(next);
      markTried("language");
      setScreen({ name: "story", entry: next });
    };
    setError(null);
    if (kits[language]) return show(kits[language]);
    setSwitching(language);
    try {
      const book = books.find((b) => b.id === entry.bookId);
      const context = book ? bookContext(book, shelf, { entryId: entry.id, pageNumber: entry.pageNumber }) : undefined;
      const result = await buildKit({ pages: entry.pages, childLanguage: language, childAge: profile.age, bookLanguage: entry.bookLanguage, ...(context ? { book: context } : {}), ...(entry.picture ? { picture: entry.picture } : {}) });
      addTrace(result.trace);
      show(result.kit);
    } catch (err) {
      if (err instanceof ApiError) addTrace(err.trace);
      setError(errorText(err, t));
    } finally {
      setSwitching(null);
    }
  };

  const changeLanguage = (code: string) => {
    setSheet(null);
    if (!profile || code === profile.language) return;
    updateProfile({ ...profile, language: code });
    if (screen.name === "story") void retell(screen.entry, code);
  };

  const openBuddy = (start?: BuddyStart) => {
    setBuddyStart(start);
    setSheet("buddy");
    markTried("buddy");
  };
  const openCalls = () => {
    setSheet("calls");
    markTried("calls");
  };

  /**
   * The checklist's "Try it": takes the judge to the feature. Story features open the newest story the
   * judge made (else the demo's finished one) on the right step.
   */
  const tryFeature = (id: TourId) => {
    setError(null);
    const story = shelf.find((e) => !e.id.startsWith("demo-")) ?? shelf.find((e) => !e.bookId) ?? shelf[0];
    const at: Partial<Record<TourId, number>> = { hear: 1, voice: 1, language: 1, mixup: 2, quiz: 3, teach: 4 };
    if (id === "buddy") return openBuddy();
    if (id === "calls") return openCalls();
    // The checklist sits low on home: the screen it opens starts at its top.
    window.scrollTo({ top: 0 });
    if (id === "snap") return snapNew();
    if (id === "book") return books.some((b) => b.id === DEMO_BOOK_ID) ? setScreen({ name: "book", bookId: DEMO_BOOK_ID }) : snapNew();
    if (!story) return snapNew();
    setScreen({ name: "story", entry: story, step: at[id] });
    if (id === "language") setSheet("language");
  };

  const wrap = (node: ReactNode) => (
    <I18nProvider code={appLanguage} messages={messages}>
      <div lang={htmlLang(appLanguage)} className="contents">{node}</div>
    </I18nProvider>
  );

  if (screen.name === "start") return <main className="min-h-dvh" />;
  if (screen.name === "parent")
    return wrap(
      <div data-ready>
        <ParentArea
          profiles={profiles}
          storyCounts={storyCounts}
          unlocked={parentUnlocked}
          onUnlock={() => setParentUnlocked(true)}
          onClose={() => setScreen(profile ? { name: "home" } : profiles.length ? { name: "who" } : { name: "onboard" })}
          onAdd={() => setScreen({ name: "onboard" })}
          onEdit={(p) => setScreen({ name: "edit", profile: p })}
          onDelete={removeProfile}
          onBackup={saveBackup}
          onStartOver={async () => {
            await startOver();
            window.location.assign("/read");
          }}
          onRestore={restoreBackup}
          appLanguage={appLanguage}
          onAppLanguage={() => setSheet("app")}
          sky={sky}
          onAbout={() => setSheet("about")}
        />
        {sheet === "about" && <AboutSheet onClose={() => setSheet(null)} />}
        {sheet === "app" && (
          <LanguageSheet title={t("sheet.appLanguage")} value={appLanguage} onChoose={(code) => { setSheet(null); void chooseAppLanguage(code); }} onClose={() => setSheet(null)} />
        )}
      </div>
    );
  if (screen.name === "edit")
    return wrap(
      <div data-ready>
        <Onboarding
          initial={{ name: screen.profile.name, avatar: screen.profile.avatar, language: screen.profile.language, age: screen.profile.age }}
          onDone={(draft) => { updateProfile({ ...screen.profile, ...draft }); void openParent(); }}
          onCancel={() => void openParent()}
        />
      </div>
    );
  if (screen.name === "onboard" || !profile)
    return wrap(
      <div data-ready>
        {screen.name === "who" && profiles.length > 0 ? (
          <WhoIsReading profiles={profiles} onPick={pick} onAdd={() => setScreen({ name: "onboard" })} onGrownUps={openParent} />
        ) : (
          <Onboarding onDone={addProfile} onCancel={profiles.length ? () => setScreen(profile ? { name: "home" } : { name: "who" }) : undefined} onAppLanguage={profiles.length === 0 ? (code) => void chooseAppLanguage(code) : undefined} />
        )}
      </div>
    );
  if (screen.name === "who") return wrap(<div data-ready><WhoIsReading profiles={profiles} onPick={pick} onAdd={() => setScreen({ name: "onboard" })} onGrownUps={openParent} /></div>);

  return wrap(
    <div data-ready>
      <Shell
        profile={profile}
        profiles={profiles}
        mode={screen.name === "home" ? "app" : "focus"}
        onNew={() => snapNew()}
        onHome={showShelf}
        onPick={pick}
        onAdd={() => setScreen({ name: "onboard" })}
        onWho={() => setScreen({ name: "who" })}
        onLanguage={() => setSheet("language")}
        onGrownUps={openParent}
        books={books
          .filter((b) => b.profileId === profile.id)
          .map((book) => {
            const pages = bookPages(book.id, shelf);
            const latest = pages.at(-1)?.kit;
            // The book's chosen hero, else the newest page's host (as on the shelf).
            const emoji = book.hero?.emoji ?? (latest && (latest.characters.find((c) => c.name === latest.host) ?? latest.characters[0])?.emoji);
            return { book, pages: pages.length, emoji };
          })
          .filter(({ pages }) => pages > 0)}
        onBook={(book) => { setError(null); setScreen({ name: "book", bookId: book.id }); }}
        current={screen.name === "home" ? "shelf" : screen.name === "book" ? screen.bookId : undefined}
        sky={sky}
        onAbout={() => setSheet("about")}
      >
        {error && <p className="alert mx-5 mt-5" role="alert">{error}</p>}

        {screen.name === "home" && (
          <Home profile={profile} shelf={shelf} books={books} onNew={() => snapNew()} onType={() => snapNew(true)} onOpen={(entry) => setScreen({ name: "story", entry })} onOpenBook={(book) => setScreen({ name: "book", bookId: book.id })} onBuddy={openBuddy} onTry={tryFeature} onNoteSeen={(entry) => {
            const seen = { ...entry, taught: { ...entry.taught!, seen: true } };
            setShelf((list) => upsertInList(list, seen));
            void saveEntry(seen);
          }} />
        )}

        {screen.name === "book" && bookFor(screen.bookId) && (
          <BookView
            book={bookFor(screen.bookId)!}
            pages={bookPages(screen.bookId, shelf)}
            onOpen={(entry) => setScreen({ name: "story", entry })}
            onNextPage={() => snapForBook(screen.bookId)}
            onHero={(hero) => updateBook({ ...bookFor(screen.bookId)!, hero })}
            onRemove={() => void removeBook(bookFor(screen.bookId)!)}
            onBack={() => setScreen({ name: "home" })}
          />
        )}

        {screen.name === "snap" && nextBook && bookFor(nextBook.bookId) && (
          <p className="mx-5 mt-5 text-center text-muted" data-testid="next-book-page">
            {t.rich(nextBook.pageNumber ? "snap.pageOfBook" : "snap.nextOfBook", { n: nextBook.pageNumber ?? "", title: <b className="text-ink">{bookFor(nextBook.bookId)!.title}</b> })}
          </p>
        )}
        {screen.name === "snap" && (
          <Snap
            bookLanguage={bookLanguage}
            startTyping={screen.typing}
            onBookLanguage={() => setSheet("book")}
            onRead={(files) => void scan(files)}
            onSample={(sample) => void readSample(sample)}
            samplesFirst={profile.demo}
            onTyped={(text) => setScreen({ name: "check", pages: [text], bookLanguage, photos: [] })}
            onBack={() => setScreen({ name: "home" })}
          />
        )}

        {screen.name === "scanning" && <Working stage="read" photo={screen.photos[0]} seconds={seconds} />}

        {screen.name === "check" && (
          <CheckPage pages={screen.pages} photos={screen.photos} picture={screen.picture} lang={htmlLang(screen.bookLanguage)} childName={profile.name} onConfirm={(pages, picture) => confirmPage(pages, screen.bookLanguage, picture)} onBack={() => setScreen({ name: "snap" })} />
        )}

        {screen.name === "which-book" && (
          <BookPicker
            books={books}
            pageCounts={Object.fromEntries(books.map((b) => [b.id, shelf.filter((e) => e.bookId === b.id).length]))}
            suggestedTitle={suggestTitle(screen.pages)}
            nextPage={(id) => nextPageNumber(id, shelf)}
            childName={profile.name}
            onChoose={(choice) => void chooseBook(choice, screen.pages, screen.bookLanguage, screen.picture)}
            onBack={() => setScreen({ name: "check", pages: screen.pages, bookLanguage: screen.bookLanguage, photos: [], picture: screen.picture })}
          />
        )}

        {screen.name === "building" && <Working stage="write" seconds={seconds} />}

        {screen.name === "story" && switching && <Switching entry={screen.entry} language={switching} />}
        {screen.name === "story" && (
          <StoryFlow
            key={screen.entry.id}
            entry={screen.entry}
            startAt={screen.step}
            childName={profile.name}
            childAge={profile.age}
            onTrace={addTrace}
            onUpdate={(entry) => {
              setShelf((list) => upsertInList(list, entry));
              setScreen({ name: "story", entry });
              void saveEntry(entry);
            }}
            onExit={() => setScreen({ name: "home" })}
            onNextPage={() => (screen.entry.bookId && bookFor(screen.entry.bookId) ? snapForBook(screen.entry.bookId, screen.entry.pageNumber ? screen.entry.pageNumber + 1 : undefined) : snapNew())}
            onLanguage={() => setSheet("language")}
          />
        )}
      </Shell>

      {sheet === "calls" && <CallsSheet calls={trace.current} onClose={() => setSheet(null)} />}
      {sheet === "buddy" && profile && <BuddySheet profile={profile} shelf={shelf} books={books} start={buddyStart} onClose={() => setSheet(null)} />}
      {sheet === "book" && (
        <LanguageSheet kind="book" title={t("sheet.bookIn")} note={t("sheet.bookNote")} value={bookLanguage} onChoose={(code) => { chooseBookLanguage(code); setSheet(null); }} onClose={() => setSheet(null)} />
      )}
      {sheet === "about" && <AboutSheet onClose={() => setSheet(null)} />}
      {sheet === "language" && (
        <LanguageSheet title={t("sheet.heroSpeaks")} note={t("sheet.heroNote", { name: profile.name })} value={profile.language} onChoose={changeLanguage} onClose={() => setSheet(null)} />
      )}
    </div>
  );
}
