import { describe, expect, it, vi } from "vitest";
import { hush, nowPlaying } from "@/lib/client/now-playing";

describe("hush", () => {
  it("stops the voice that is playing and marks lines still loading, so the microphone never records the hero", () => {
    const stop = vi.fn();
    nowPlaying.current = { audio: {} as HTMLAudioElement, stop };
    const before = nowPlaying.hushed;
    hush();
    expect(stop).toHaveBeenCalledOnce();
    expect(nowPlaying.current).toBeNull();
    expect(nowPlaying.hushed).toBe(before + 1); // a line that was loading sees this and never starts
    hush(); // nothing playing: still safe
    expect(nowPlaying.hushed).toBe(before + 2);
  });
});
