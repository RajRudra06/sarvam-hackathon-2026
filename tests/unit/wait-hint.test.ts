import { describe, expect, it } from "vitest";
import { fresh, stepWait, WAIT_MS } from "@/lib/client/wait-hint";
import { micIsOpen, micOpened } from "@/lib/client/now-playing";

/** Runs the count for `ms`, in 500 ms ticks, with the same conditions throughout. */
function wait(ms: number, now: { busy: boolean; actionReady: boolean }, state = fresh()) {
  let hints = 0;
  for (let t = 0; t < ms; t += 500) {
    const step = stepWait(state, 500, now);
    state = step.state;
    if (step.hint) hints++;
  }
  return { state, hints };
}

describe("the wait hint", () => {
  it("plays once after 8 quiet seconds when the yellow button is the move to make", () => {
    expect(wait(WAIT_MS - 500, { busy: false, actionReady: true }).hints).toBe(0);
    expect(wait(WAIT_MS, { busy: false, actionReady: true }).hints).toBe(1);
    expect(wait(WAIT_MS * 4, { busy: false, actionReady: true }).hints).toBe(1); // once per wait, not every 8 s
  });

  it("doesn't count time spent listening to the hero or recording", () => {
    const listening = wait(WAIT_MS * 3, { busy: true, actionReady: true });
    expect(listening.hints).toBe(0);
    expect(listening.state.idle).toBe(0);
    // The count starts when the voice stops.
    expect(wait(WAIT_MS - 500, { busy: false, actionReady: true }, listening.state).hints).toBe(0);
  });

  it("stays quiet when the yellow button isn't the next move (a quiz not yet answered)", () => {
    expect(wait(WAIT_MS * 2, { busy: false, actionReady: false }).hints).toBe(0);
  });

  it("a tap starts the count again, so a family that keeps waiting can hear it again later", () => {
    const first = wait(WAIT_MS, { busy: false, actionReady: true });
    expect(first.state.hinted).toBe(true);
    expect(wait(WAIT_MS, { busy: false, actionReady: true }, fresh()).hints).toBe(1); // after the tap's reset
  });
});

describe("micIsOpen", () => {
  it("is true while a recording's track is live, and false once it ends", () => {
    const track = { readyState: "live" as MediaStreamTrackState };
    micOpened({ getTracks: () => [track as MediaStreamTrack] });
    expect(micIsOpen()).toBe(true);
    track.readyState = "ended";
    expect(micIsOpen()).toBe(false);
  });
});
