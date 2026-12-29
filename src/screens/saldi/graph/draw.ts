import type { Elements } from "./elements";
import { curve, ease } from "./geometry";
import type { Edge, GraphData, Point } from "./types";

interface Frame {
  now: number;
  /** Seconds into the simplification: 0 the tangle, `END` the payments. */
  t: number;
  still: boolean;
  focus: number | null;
}

export const END = 3.4;

/** One picture: the debts cancel out and fade while the payments are drawn (SPEC.md §7.6 item 8). */
export function draw(elements: Elements, data: GraphData, at: Point[], { now, t, still, focus }: Frame) {
  const cancel = ease(0.2, 1.2, t);
  const dissolve = ease(1.2, 2.2, t);
  const grow = ease(2.1, 3.2, t);
  const live = (e: Edge) => focus === null || e.from === focus || e.to === focus;
  const widest = Math.max(1, ...data.debts.map((e) => e.amount));

  elements.people.forEach(({ group, words }, i) => {
    group.setAttribute("transform", `translate(${at[i]!.x} ${at[i]!.y})`);
    const sign = t > 1.5 ? Math.sign(data.people[i]!.balance) : 0;
    group.setAttribute("class", `dg-node${sign > 0 ? " dg-pos" : sign < 0 ? " dg-neg" : ""}`);
    words.textContent = t > 1.5 ? (words.dataset.words ?? "") : "";
  });

  data.debts.forEach((e, k) => {
    const { line, coin } = elements.debts[k]!;
    // What the two owe each other cancels first: each arrow shrinks to what is left of it.
    const back = data.debts.find((d) => d.from === e.to && d.to === e.from)?.amount ?? 0;
    const net = Math.max(0, e.amount - back);
    const amount = e.amount + (net - e.amount) * cancel;
    const path = curve(at[e.from]!, at[e.to]!, 18);
    const alpha = (net ? 1 : 1 - cancel) * (1 - dissolve) * (live(e) ? 0.6 : 0.08);
    line.setAttribute("d", path.d(1 - dissolve * 0.6));
    line.setAttribute("marker-end", dissolve < 0.05 ? line.dataset.arrow! : "none");
    line.style.strokeWidth = String(1 + 4 * Math.sqrt(amount / widest));
    line.style.opacity = String(alpha);
    const spot = path.at((now / 2600 + k * 0.37) % 1);
    coin.setAttribute("cx", String(spot.x));
    coin.setAttribute("cy", String(spot.y));
    coin.style.opacity = String(still ? 0 : Math.min(1, alpha * 1.6));
  });

  data.payments.forEach((e, k) => {
    const { line, head, coin, tag } = elements.payments[k]!;
    const path = curve(at[e.from]!, at[e.to]!, 0);
    const alpha = grow === 0 ? 0 : live(e) ? 1 : 0.12;
    line.setAttribute("d", path.d(grow));
    const tip = path.at(grow);
    const behind = path.at(Math.max(0, grow - 0.04));
    head.setAttribute("transform", `translate(${tip.x} ${tip.y}) rotate(${(Math.atan2(tip.y - behind.y, tip.x - behind.x) * 180) / Math.PI})`);
    line.style.opacity = head.style.opacity = String(alpha);
    const spot = path.at((now / 1800 + k * 0.29) % 1);
    coin.setAttribute("cx", String(spot.x));
    coin.setAttribute("cy", String(spot.y));
    coin.style.opacity = String(still || grow < 1 ? 0 : alpha);
    // Near whoever pays, further along for their second payment, so amounts do not sit on each other.
    const nth = data.payments.slice(0, k).filter((p) => p.from === e.from).length;
    const label = path.at(Math.min(0.75, 0.22 + nth * 0.33));
    tag.setAttribute("transform", `translate(${label.x} ${label.y})`);
    tag.style.opacity = String(ease(2.8, END, t) * (live(e) ? 1 : 0.12));
  });
}
