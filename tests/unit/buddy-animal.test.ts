import { describe, expect, it } from "vitest";
import { MOVES, nextMove, type Move } from "@/components/buddy/BuddyAnimal";

/**
 * The buddy's own moves: what makes it look alive instead of playing one loop. It must never do the
 * same move twice in a row, and over a while it should use every move it has.
 */
describe("the buddy's moves", () => {
  it("never repeats the last move, and uses every move over time", () => {
    let last: Move | null = null;
    const used = new Set<Move>();
    for (let i = 0; i < 400; i++) {
      const move = nextMove(last);
      expect(move).not.toBe(last);
      expect(MOVES[move]).toBeDefined();
      used.add(move);
      last = move;
    }
    expect(used.size).toBe(Object.keys(MOVES).length);
  });

  it("stays in range even when the random number is at its edge", () => {
    expect(MOVES[nextMove("hop", () => 0)]).toBeDefined();
    expect(MOVES[nextMove("hop", () => 0.999999)]).toBeDefined();
    expect(nextMove("hop", () => 0)).not.toBe("hop");
  });
});
