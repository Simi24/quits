/**
 * Divides `total` (a non-negative integer) in proportion to `weights`, largest remainder, ties by position.
 * In BigInt: here the weights are amounts, so `total * weight` can pass the safe integers.
 */
export function proportional(total: number, weights: number[]): number[] {
  const whole = BigInt(total);
  const sum = weights.reduce((acc, w) => acc + BigInt(w), 0n);
  const rows = weights.map((w, index) => ({
    index,
    floor: (whole * BigInt(w)) / sum,
    remainder: (whole * BigInt(w)) % sum,
  }));
  const spare = Number(whole - rows.reduce((acc, row) => acc + row.floor, 0n));
  const byRemainder = [...rows].sort((a, b) => Number(b.remainder - a.remainder) || a.index - b.index);
  for (const row of byRemainder.slice(0, spare)) row.floor += 1n;
  return rows.map((row) => Number(row.floor));
}
