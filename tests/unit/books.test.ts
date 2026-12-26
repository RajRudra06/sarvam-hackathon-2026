import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bookContext, bookPages, MAX_STORY_SO_FAR, nextPageNumber, suggestTitle, type Book } from "@/lib/client/books";
import type { ShelfEntry } from "@/lib/client/shelf";
import type { PageKit } from "@/lib/pagekit/schema";

const kit: PageKit = JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8"));
const book: Book = { id: "b1", profileId: "asha", title: "Panchatantra", createdAt: 1 };
const page = (id: string, createdAt: number, pageNumber?: number, events = ["x happened"]): ShelfEntry => ({
  id, profileId: "asha", createdAt, language: "hi-IN", bookLanguage: "en-IN", pages: ["p"], bookId: "b1", pageNumber,
  kit: { ...kit, events: events.map((text, i) => ({ ...kit.events[0], id: `e${i + 1}`, text })) },
});

describe("books", () => {
  it("orders pages by page number where given, else by when they were read", () => {
    const shelf = [page("c", 3, 7), page("a", 1, 5), page("b", 2), { ...page("other", 0), bookId: "b2" }];
    expect(bookPages("b1", shelf).map((e) => e.id)).toEqual(["a", "b", "c"]);
    expect(nextPageNumber("b1", shelf)).toBe(8);
    expect(nextPageNumber("b1", [page("b", 2)])).toBeUndefined();
  });

  it("tells 105B the story so far from the earlier pages' events, with the locked hero", () => {
    const shelf = [page("p1", 1, 1, ["The crow was thirsty."]), page("p2", 2, 2, ["The crow found a pitcher."])];
    expect(bookContext({ ...book, hero: { name: "कौआ", emoji: "🐦‍⬛" } }, shelf)).toEqual({
      title: "Panchatantra",
      storySoFar: ["The crow was thirsty.", "The crow found a pitcher."],
      characters: [kit.characters[0].name],
      hero: "कौआ",
    });
  });

  it("for a page being retold, uses only the pages before it; for a numbered new page, only lower numbers", () => {
    const shelf = [page("p1", 1, 1, ["one"]), page("p2", 2, 2, ["two"]), page("p3", 3, 3, ["three"])];
    expect(bookContext(book, shelf, { entryId: "p2" }).storySoFar).toEqual(["one"]);
    expect(bookContext(book, shelf, { pageNumber: 3 }).storySoFar).toEqual(["one", "two"]);
    expect(bookContext(book, [], {}).storySoFar).toEqual([]);
  });

  it("keeps only the most recent lines of a long book", () => {
    const shelf = Array.from({ length: 10 }, (_, i) => page(`p${i}`, i, i + 1, [`a${i}`, `b${i}`, `c${i}`]));
    const story = bookContext(book, shelf).storySoFar;
    expect(story).toHaveLength(MAX_STORY_SO_FAR);
    expect(story.at(-1)).toBe("c9");
  });

  it("suggests the page's first line as a new book's title only when it looks like one", () => {
    expect(suggestTitle(["The Thirsty Crow\n\nIt was a hot day."])).toBe("The Thirsty Crow");
    expect(suggestTitle(["It was a hot summer day. A crow was thirsty."])).toBe("");
    expect(suggestTitle(["# प्यासा कौआ\nएक दिन…"])).toBe("प्यासा कौआ");
  });
});
