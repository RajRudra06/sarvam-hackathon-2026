import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buddyLines, knownStories } from "@/components/buddy/BuddyCard";
import { translator } from "@/lib/i18n";
import type { PageKit } from "@/lib/pagekit/schema";
import type { ShelfEntry } from "@/lib/client/shelf";
import type { Book } from "@/lib/client/books";

/**
 * The buddy card on home: what the buddy says in its bubble and which stories it lists must come from
 * the child's real shelf, so a family sees at a glance that it knows their books (a fixed "Talk with
 * me!" didn't show that). These would catch a line about a story that isn't there, or a book listed
 * once per page.
 */
const crow: PageKit = JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8"));
const t = translator({});
const entry = (id: string, title: string, at: number, more: Partial<ShelfEntry> = {}): ShelfEntry =>
  ({ id, profileId: "aarav", createdAt: at, language: "hi-IN", bookLanguage: "en-IN", pages: [""], kit: { ...crow, title }, ...more });

describe("the buddy card", () => {
  it("with an empty shelf, says to read a page first, and knows no stories", () => {
    expect(buddyLines([], [], t)).toEqual([t("home.buddyEmpty")]);
    expect(knownStories([], [])).toEqual([]);
  });

  it("talks about the real stories: how many, a quiz on the newest, a word to spell, reading the one before", () => {
    const shelf = [entry("a", "The Thirsty Crow", 1), entry("b", "The Brave Little Rabbit", 3), entry("c", "Meena and the Lost Pearl", 2)];
    const lines = buddyLines(shelf, [], t);
    expect(lines[0]).toBe("I remember all 3 of your stories!");
    expect(lines).toContain("Shall I quiz you on The Brave Little Rabbit?");
    expect(lines).toContain(`Can you spell "${crow.hardWords[0].word}"? Let's play!`);
    expect(lines).toContain("I can read Meena and the Lost Pearl to you again!");
    expect(lines.at(-1)).toBe("Ask me anything about your stories!");
    expect(lines.some((l) => l.includes("so far"))).toBe(false); // no book, no "story so far"
  });

  it("lists a book once, by its title and hero, newest first, and talks about its story so far", () => {
    const book: Book = { id: "book1", profileId: "aarav", title: "Panchatantra", createdAt: 0, hero: { name: "Monkey", emoji: "🐒" } };
    const shelf = [entry("p1", "Page one", 1, { bookId: "book1" }), entry("p2", "Page two", 5, { bookId: "book1" }), entry("x", "The Thirsty Crow", 3)];
    expect(knownStories(shelf, [book]).map((k) => [k.title, k.emoji])).toEqual([["Panchatantra", "🐒"], ["The Thirsty Crow", "🐦‍⬛"]]);
    const lines = buddyLines(shelf, [book], t);
    expect(lines[0]).toBe("I remember all 2 of your stories!");
    expect(lines).toContain("Ask me what happened so far in Panchatantra!");
  });

  it("says 'our story' with its title when there is just one", () => {
    expect(buddyLines([entry("a", "The Thirsty Crow", 1)], [], t)[0]).toBe("I remember our story, The Thirsty Crow!");
  });
});
