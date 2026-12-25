import { describe, expect, it } from "vitest";
import { AVATARS, newProfile, parseProfiles } from "@/lib/client/profiles";
import { notoCode, stickerSources } from "@/lib/client/sticker";
import { htmlLang } from "@/lib/client/settings";
import { upsertInList, type ShelfEntry } from "@/lib/client/shelf";

const good = { id: "a", name: "Aarav", avatar: "🦊", language: "mr-IN", age: 8 };

describe("profiles", () => {
  it("keeps valid profiles and drops malformed ones", () => {
    const raw = JSON.stringify([good, { ...good, id: "b", language: "xx-IN" }, { ...good, id: "c", age: 40 }, { ...good, id: "d", name: "  " }, null]);
    expect(parseProfiles(raw)).toEqual([good]);
  });

  it("survives empty or broken storage", () => {
    expect(parseProfiles(null)).toEqual([]);
    expect(parseProfiles("{not json")).toEqual([]);
    expect(parseProfiles(JSON.stringify({ id: "a" }))).toEqual([]);
  });

  it("trims the name and gives a new profile an id", () => {
    const p = newProfile({ name: "  Meera ", avatar: "🐼", language: "ta-IN", age: 6 });
    expect(p.name).toBe("Meera");
    expect(p.id.length).toBeGreaterThan(0);
  });

  it("offers only single emoji as avatars", () => {
    for (const a of AVATARS) expect(Array.from(a)).toHaveLength(1);
  });
});

describe("stickers", () => {
  it("turns an emoji into Noto's file name, dropping variation selectors", () => {
    expect(notoCode("🐦‍⬛")).toBe("1f426_200d_2b1b");
    expect(notoCode("☀️")).toBe("2600");
    expect(notoCode(" 🦊 ")).toBe("1f98a");
  });

  it("tries the animated sticker first, then the static one", () => {
    expect(stickerSources("🐇")).toEqual([
      "https://fonts.gstatic.com/s/e/notoemoji/latest/1f407/512.webp",
      "https://fonts.gstatic.com/s/e/notoemoji/latest/1f407/emoji.svg",
    ]);
    expect(stickerSources("")).toEqual([]);
  });
});

describe("html lang", () => {
  it("uses the HTML code for each language, including Odia", () => {
    expect(htmlLang("mr-IN")).toBe("mr");
    expect(htmlLang("od-IN")).toBe("or");
    expect(htmlLang("en-IN")).toBe("en");
  });
});

describe("shelf", () => {
  it("replaces an entry with the same id and keeps newest first", () => {
    const entry = (id: string, createdAt: number) => ({ id, createdAt }) as ShelfEntry;
    const list = [entry("b", 2), entry("a", 1)];
    expect(upsertInList(list, entry("a", 3)).map((e) => e.id)).toEqual(["a", "b"]);
    expect(upsertInList(list, entry("c", 0)).map((e) => e.id)).toEqual(["b", "a", "c"]);
  });
});
