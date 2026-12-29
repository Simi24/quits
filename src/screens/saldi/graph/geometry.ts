import type { Point } from "./types";

const RADIUS = 29;

/** 0 to 1 as `x` goes from `from` to `to`, starting and stopping gently. */
export const ease = (from: number, to: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

/** A quadratic curve between the rims of two nodes; `bend` keeps the two directions of a pair apart. */
export function curve(a: Point, b: Point, bend: number) {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [ux, uy] = [(b.x - a.x) / length, (b.y - a.y) / length];
  const start = { x: a.x + ux * RADIUS, y: a.y + uy * RADIUS };
  const end = { x: b.x - ux * (RADIUS + 2), y: b.y - uy * (RADIUS + 2) };
  const control = { x: (start.x + end.x) / 2 - uy * bend, y: (start.y + end.y) / 2 + ux * bend };
  const at = (k: number): Point => ({
    x: (1 - k) ** 2 * start.x + 2 * (1 - k) * k * control.x + k * k * end.x,
    y: (1 - k) ** 2 * start.y + 2 * (1 - k) * k * control.y + k * k * end.y,
  });
  /** The first `k` of the curve, as a path of its own. */
  const d = (k: number) => {
    const tip = at(k);
    return `M${start.x},${start.y} Q${start.x + (control.x - start.x) * k},${start.y + (control.y - start.y) * k} ${tip.x},${tip.y}`;
  };
  return { at, d };
}
