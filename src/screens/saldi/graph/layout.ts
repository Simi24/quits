import type { GraphData, Point } from "./types";

export const WIDTH = 390;
const ROW = 98;

/** People joined by payments settle among themselves: keep them in one block. */
function blocks({ people, payments }: GraphData): number[][] {
  const block = people.map((_, i) => i);
  for (const p of payments) {
    const [keep, drop] = [block[p.to]!, block[p.from]!];
    block.forEach((b, i) => (b === drop ? (block[i] = keep) : null));
  }
  return [...new Set(block)].map((b) => block.flatMap((x, i) => (x === b ? [i] : [])));
}

const column = (members: number[], data: GraphData, sign: number) => members.filter((i) => Math.sign(data.people[i]!.balance) === sign);

/** Two homes for every person: a ring for the tangle; receivers left, givers right once simplified. */
export function layout(data: GraphData): { height: number; before: Point[]; after: Point[] } {
  const n = data.people.length;
  const groups = blocks(data).map((members) => ({ left: column(members, data, 1), right: column(members, data, -1), even: column(members, data, 0) }));
  const rows = groups.reduce((total, g) => total + Math.max(g.left.length, g.right.length, g.even.length ? 1 : 0), 0);
  const height = Math.max(390, rows * ROW + 30);

  const before = data.people.map((_, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return { x: WIDTH / 2 + 145 * Math.cos(angle), y: height / 2 - 10 + Math.min(165, height / 2 - 62) * Math.sin(angle) };
  });
  const after = before.map((p) => ({ ...p }));
  const row = (height - 30) / Math.max(1, rows);
  let top = 0;
  for (const g of groups) {
    const size = row * Math.max(g.left.length, g.right.length, g.even.length ? 1 : 0);
    for (const [side, x] of [[g.left, 62], [g.right, WIDTH - 62], [g.even, WIDTH / 2]] as const) {
      side.forEach((i, k) => (after[i] = { x, y: top + (size / side.length) * (k + 0.5) + 5 }));
    }
    top += size;
  }
  return { height, before, after };
}
