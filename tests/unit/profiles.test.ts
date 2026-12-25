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

import { sentenceAt, splitSentences } from "@/lib/client/sentences";

describe("sentence highlighting", () => {
  it("splits English, Hindi and Marathi sentences", () => {
    expect(splitSentences("I was thirsty. I found a pot! Was it full?")).toEqual(["I was thirsty.", "I found a pot!", "Was it full?"]);
    expect(splitSentences("मुझे प्यास लगी। मैंने घड़ा देखा।")).toEqual(["मुझे प्यास लगी।", "मैंने घड़ा देखा।"]);
    expect(splitSentences("No full stop at the end")).toEqual(["No full stop at the end"]);
  });

  it("follows the audio by character count", () => {
    const s = ["aaaa", "bbbb", "cc"]; // 4 + 4 + 2 = 10 characters
    expect(sentenceAt(s, 0)).toBe(-1);
    expect(sentenceAt(s, 0.2)).toBe(0);
    expect(sentenceAt(s, 0.5)).toBe(1);
    expect(sentenceAt(s, 0.95)).toBe(2);
    expect(sentenceAt(s, 1)).toBe(2);
    expect(sentenceAt([], 0.5)).toBe(-1);
  });
});
