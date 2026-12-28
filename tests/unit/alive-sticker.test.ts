import { describe, expect, it } from "vitest";
import { MOVES, movesFor, nextMove, type Move } from "@/components/ui/AliveSticker";

/**
 * An animal's own moves: what makes the foxes on home look alive instead of playing one loop together.
 * It must never do the same move twice in a row, should use every move over a while, and a small animal
 * must move less far (a 40 px fox hopping 16 px would leap out of its row).
 */
describe("an animal's moves", () => {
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

  it("moves a small animal less far, turns it just as much, and never moves a big one further", () => {
    expect(movesFor("hop", 104).y).toEqual([0, -16, 0, -6, 0]);
    expect(movesFor("hop", 40).y).toEqual([0, -6.2, 0, -2.3, 0]);
    expect(movesFor("tiltLeft", 40).rotate).toEqual([0, -13, -13, 0]);
    expect(movesFor("peek", 300).x).toEqual([...MOVES.peek.keyframes.x]);
  });
});
