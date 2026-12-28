/**
 * Whether this phone has seen the story map (src/components/story/StoryMap.tsx), the card that shows a
 * new family the five steps before their first story. "Start over" clears it with the rest of the app's
 * keys, so a fresh start shows it again.
 */
const KEY = "kahani-saathi:story-map-seen";

export function storyMapSeen(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true; // no storage: never block the story on it
  }
}

export function markStoryMapSeen() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* private mode: it shows again next time, which is harmless */
  }
}
