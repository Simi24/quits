/** Past this the search (2^n) would be felt on a phone; no holiday gets there. */
const SEARCH_LIMIT = 20;

/**
 * The positions of the non-zero balances, in as many groups as possible that each sum to zero (SPEC.md §3.10).
 * A group of k settles with k-1 payments, so the most groups means the fewest payments. Deterministic.
 */
export function evenGroups(balances: number[]): number[][] {
  const open = balances.flatMap((balance, i) => (balance === 0 ? [] : [i]));
  const n = open.length;
  if (n === 0) return [];
  // Balances from the log add up to zero; data that does not must still draw a screen.
  if (n > SEARCH_LIMIT || balances.reduce((a, b) => a + b, 0) !== 0) return [open];

  const sums = new Float64Array(1 << n);
  const groups = new Uint8Array(1 << n);
  const dropped = new Uint8Array(1 << n);
  for (let mask = 1; mask < 1 << n; mask++) {
    const low = 31 - Math.clz32(mask & -mask);
    sums[mask] = sums[mask & (mask - 1)]! + balances[open[low]!]!;
    let best = -1;
    for (let i = 0; i < n; i++) {
      if (!(mask & (1 << i))) continue;
      const without = groups[mask ^ (1 << i)]!;
      if (without > best) {
        best = without;
        dropped[mask] = i;
      }
    }
    groups[mask] = best + (sums[mask] === 0 ? 1 : 0);
  }

  // Walk the best choices back: every time what is left sums to zero, a group has just ended.
  const result: number[][] = [];
  for (let mask = (1 << n) - 1; mask > 0; mask ^= 1 << dropped[mask]!) {
    if (sums[mask] === 0) result.push([]);
    result.at(-1)!.push(open[dropped[mask]!]!);
  }
  return result.map((group) => group.sort((a, b) => a - b)).sort((a, b) => a[0]! - b[0]!);
}
