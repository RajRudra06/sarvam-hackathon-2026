import { describe, expect, it } from "vitest";
import { isOlderReader, OLDER_READER_AGE } from "@/lib/age";

describe("older readers", () => {
  it("are 9 and up; younger children and unknown ages keep the full flow", () => {
    expect(OLDER_READER_AGE).toBe(9);
    expect([4, 8, 9, 12].map(isOlderReader)).toEqual([false, false, true, true]);
    expect(isOlderReader(undefined)).toBe(false);
  });
});
