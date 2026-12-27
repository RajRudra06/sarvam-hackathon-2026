import { describe, expect, it, vi } from "vitest";
import { startOver } from "@/lib/client/reset";

function storage(entries: Record<string, string>): Storage {
  const m = new Map(Object.entries(entries));
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
}

describe("start over", () => {
  it("deletes the app's own data on the phone, keeps the buddy's daily count and phone id, and leaves other sites' data alone", async () => {
    const store = storage({
      "kahani-saathi:profiles": "[]",
      "kahani-saathi:active-profile": "asha",
      "kahani-saathi:settings": "{}",
      "kahani-saathi:device": "d-1",
      "kahani-saathi:buddy-chats": '{"day":"2026-12-27","count":5}',
      "someone-else": "keep",
    });
    const clearDb = vi.fn(async () => undefined);
    expect(await startOver(store, clearDb)).toBe(3);
    expect(clearDb).toHaveBeenCalledOnce();
    expect(store.getItem("kahani-saathi:profiles")).toBeNull();
    expect(store.getItem("kahani-saathi:settings")).toBeNull();
    expect(store.getItem("kahani-saathi:device")).toBe("d-1");
    expect(store.getItem("kahani-saathi:buddy-chats")).toContain('"count":5');
    expect(store.getItem("someone-else")).toBe("keep");
  });

  it("still clears the rest when IndexedDB is blocked", async () => {
    const store = storage({ "kahani-saathi:profiles": "[]" });
    await expect(startOver(store, async () => Promise.reject(new Error("blocked")))).resolves.toBe(1);
    expect(store.length).toBe(0);
  });
});
