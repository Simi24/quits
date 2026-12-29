import type { GraphData } from "./types";

const NS = "http://www.w3.org/2000/svg";

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element, text?: string): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

export type Elements = ReturnType<typeof createElements>;

/** The drawing, once: debts under coins under payments under people under amounts. */
export function createElements(svg: SVGSVGElement, data: GraphData, id: string) {
  svg.replaceChildren();
  const marker = el("marker", { id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 9, markerHeight: 9, markerUnits: "userSpaceOnUse", orient: "auto" }, el("defs", {}, svg));
  el("path", { d: "M0 0L10 5L0 10z", class: "dg-arrow" }, marker);
  const layer = () => el("g", {}, svg);
  const [debtLayer, coinLayer, payLayer, nodeLayer, tagLayer] = [layer(), layer(), layer(), layer(), layer()];

  const debts = data.debts.map(() => ({
    line: el("path", { class: "dg-debt", "data-arrow": `url(#${id})` }, debtLayer),
    coin: el("circle", { class: "dg-coin", r: 3.5 }, coinLayer),
  }));
  const payments = data.payments.map(({ label }) => {
    const tag = el("g", { class: "dg-tag" }, tagLayer);
    const width = label.length * 7 + 14;
    el("rect", { x: -width / 2, y: -11, width, height: 22, rx: 11 }, tag);
    el("text", { "text-anchor": "middle", y: 4 }, tag, label);
    return {
      line: el("path", { class: "dg-pay" }, payLayer),
      head: el("path", { class: "dg-head", d: "M0 0L-13 -7L-13 7z" }, payLayer),
      coin: el("circle", { class: "dg-coin", r: 5 }, payLayer),
      tag,
    };
  });
  const people = data.people.map(({ name, words }) => {
    const group = el("g", { class: "dg-node", tabindex: 0, "aria-label": name }, nodeLayer);
    el("circle", { r: 26 }, group);
    el("text", { class: "dg-initial", "text-anchor": "middle", y: 7 }, group, Array.from(name)[0]);
    el("text", { class: "dg-name", "text-anchor": "middle", y: 43 }, group, name.length > 12 ? `${name.slice(0, 11)}…` : name);
    return { group, words: el("text", { class: "dg-words", "text-anchor": "middle", y: 58, "data-words": words }, group) };
  });
  return { debts, payments, people };
}
