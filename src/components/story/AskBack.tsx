import type { StoryEvent } from "@/lib/pagekit/schema";

/**
 * A question for the parent: in the home language first (most parents we build for don't read English),
 * with the English under it for a parent who does. Kits saved before 26 Dec only have the English.
 */
export function AskBack({ event, language, lang, testId }: { event: StoryEvent; language: string; lang: string; testId?: string }) {
  const home = !language.startsWith("en") && event.askBackHome;
  return (
    <li data-testid={testId}>
      {home ? (
        <>
          <span className="story-text" lang={lang}>{event.askBackHome}</span>
          <span className="block text-sm text-faint" lang="en">{event.askBack}</span>
        </>
      ) : (
        event.askBack
      )}
    </li>
  );
}
