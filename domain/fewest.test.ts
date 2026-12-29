import { describe, expect, it } from "vitest";
import { evenGroups } from "./even-groups.ts";

/** The fewest payments for some balances: everyone not even, minus one for each group that settles alone. */
const payments = (balances: number[]) => evenGroups(balances).flat().length - evenGroups(balances).length;

/** Brute force over every way of splitting into groups: the answer to check against. */
function mostGroups(balances: number[]): number {
  const groups: number[][] = [];
  let best = 0;
  const place = (i: number) => {
    if (i === balances.length) {
      if (groups.every((g) => g.reduce((a, b) => a + b, 0) === 0)) best = Math.max(best, groups.length);
      return;
    }
    for (const group of groups) {
      group.push(balances[i]!);
      place(i + 1);
      group.pop();
    }
    groups.push([balances[i]!]);
    place(i + 1);
    groups.pop();
  };
  place(0);
  return best;
}

describe("evenGroups", () => {
  it("finds the groups that settle among themselves", () => {
    expect(evenGroups([500, 400, -400, -300, -200])).toEqual([[0, 3, 4], [1, 2]]);
    expect(payments([500, 400, -400, -300, -200])).toBe(3);
  });

  it("leaves out whoever is already even", () => {
    expect(evenGroups([0, 100, 0, -100])).toEqual([[1, 3]]);
    expect(evenGroups([0, 0])).toEqual([]);
  });

  it("treats balances that do not add up to zero as one group, rather than failing", () => {
    expect(evenGroups([8000, -1000, -1000])).toEqual([[0, 1, 2]]);
  });

  it("matches brute force on many small trips", () => {
    let seed = 7;
    const random = () => (seed = (seed * 48271) % 2147483647);
    for (let run = 0; run < 400; run++) {
      const some = Array.from({ length: 1 + (random() % 6) }, () => (random() % 9) - 4);
      const balances = [...some, -some.reduce((a, b) => a + b, 0)].filter((b) => b !== 0);
      expect(evenGroups(balances)).toHaveLength(mostGroups(balances));
    }
  });

  it("stays quick at its limit, and treats a larger trip as one group", () => {
    const pairs = Array.from({ length: 10 }, (_, i) => [1000 + i, -1000 - i]).flat();
    expect(evenGroups(pairs)).toHaveLength(10);
    expect(evenGroups([...pairs, 1, -1])).toHaveLength(1);
  });
});
