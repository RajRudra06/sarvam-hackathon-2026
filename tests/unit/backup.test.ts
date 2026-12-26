import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BackupError, backupFileName, makeBackup, newProfiles, parseBackup } from "@/lib/client/backup";
import type { Profile } from "@/lib/client/profiles";
import type { ShelfEntry } from "@/lib/client/shelf";

const kit = JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8"));
const asha: Profile = { id: "asha", name: "Asha", avatar: "🦊", language: "hi-IN", age: 8 };
const ravi: Profile = { id: "ravi", name: "Ravi", avatar: "🐼", language: "ta-IN", age: 6 };
const story = (id: string, profileId: string): ShelfEntry => ({ id, profileId, createdAt: 1, language: "hi-IN", bookLanguage: "en-IN", pages: ["The Thirsty Crow"], kit });

describe("backup file", () => {
  it("round-trips children and their stories", () => {
    const backup = parseBackup(JSON.stringify(makeBackup([asha, ravi], [story("s1", "asha"), story("s2", "ravi")], [], new Date("2026-12-26T10:00:00Z"))));
    expect(backup.profiles).toEqual([asha, ravi]);
    expect(backup.shelf.map((e) => e.id)).toEqual(["s1", "s2"]);
    expect(backup.savedAt).toBe("2026-12-26T10:00:00.000Z");
  });

  it("names the file by date", () => {
    expect(backupFileName(new Date("2026-12-26T10:00:00Z"))).toBe("kahani-saathi-backup-2026-12-26.json");
  });

  it("refuses files that aren't a backup, and backups from a newer app", () => {
    expect(() => parseBackup("not json")).toThrow(BackupError);
    expect(() => parseBackup(JSON.stringify({ hello: 1 }))).toThrow("isn't a Kahani Saathi backup");
    expect(() => parseBackup(JSON.stringify({ app: "kahani-saathi", version: 99 }))).toThrow("newer version");
  });

  it("drops broken children and stories, and stories whose child isn't in the file", () => {
    const raw = makeBackup([asha, { ...ravi, language: "xx" }], [story("ok", "asha"), story("orphan", "ravi"), { ...story("bad", "asha"), kit: { title: "x" } as never }]);
    const backup = parseBackup(JSON.stringify(raw));
    expect(backup.profiles.map((p) => p.id)).toEqual(["asha"]);
    expect(backup.shelf.map((e) => e.id)).toEqual(["ok"]);
  });

  it("restores only the children this phone doesn't have yet", () => {
    expect(newProfiles([asha], makeBackup([asha, ravi], []))).toEqual([ravi]);
  });

  it("keeps books and their pages, and turns a page whose book is missing into a page of its own", () => {
    const book = { id: "b1", profileId: "asha", title: "The Thirsty Crow", createdAt: 1, hero: { name: "कौआ", emoji: "🐦‍⬛" } };
    const raw = makeBackup([asha], [{ ...story("p1", "asha"), bookId: "b1", pageNumber: 3 }, { ...story("p2", "asha"), bookId: "gone", pageNumber: 4 }], [book, { ...book, id: "b2", title: "" }]);
    const backup = parseBackup(JSON.stringify(raw));
    expect(backup.books).toEqual([book]);
    expect(backup.shelf.map((e) => [e.id, e.bookId, e.pageNumber])).toEqual([["p1", "b1", 3], ["p2", undefined, undefined]]);
  });

  it("reads a backup saved before books existed", () => {
    const old = { app: "kahani-saathi", version: 1, savedAt: "x", profiles: [asha], shelf: [story("s1", "asha")] };
    expect(parseBackup(JSON.stringify(old)).books).toEqual([]);
  });
});
