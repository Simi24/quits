import { draw, END } from "./draw";
import { createElements } from "./elements";
import { ease } from "./geometry";
import { layout, WIDTH } from "./layout";
import type { GraphData, Point } from "./types";

/**
 * The living graph inside `svg`: people are held in place by springs, can be dragged, and pull along whoever
 * they are tied to. Runs only while on screen; with reduced motion nothing moves but what is asked for.
 */
export function createScene(svg: SVGSVGElement, data: GraphData, id: string, simplified: boolean) {
  const { height, before, after } = layout(data);
  svg.setAttribute("viewBox", `0 0 ${WIDTH} ${height}`);
  const elements = createElements(svg, data, id);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const events = new AbortController();
  const speed = data.people.map(() => ({ x: 0, y: 0 }));
  let target = simplified;
  let t = simplified ? END : 0;
  let at: Point[] = (simplified ? after : before).map((p) => ({ ...p }));
  let held: number | null = null;
  let focus: number | null = null;
  let request = 0;
  let last = 0;

  const inside = (p: Point): Point => ({ x: Math.max(32, Math.min(WIDTH - 32, p.x)), y: Math.max(30, Math.min(height - 62, p.y)) });

  const step = (now: number) => {
    const dt = last ? Math.min(0.033, (now - last) / 1000) : 0.016;
    last = now;
    t = still ? (target ? END : 0) : Math.max(0, Math.min(END, t + (target ? dt : -dt * 2.2)));
    // People walk to their columns while the debts fade.
    const move = ease(1.1, 2.6, t);
    const home = before.map((p, i) => ({ x: p.x + (after[i]!.x - p.x) * move, y: p.y + (after[i]!.y - p.y) * move }));
    const pull = home.map((p, i) => {
      const drift = still ? 0 : 3.5 * (1 - move);
      return { x: p.x + drift * Math.sin(now / 900 + i * 2), y: p.y + drift * Math.cos(now / 1100 + i * 3) };
    });
    if (held !== null) {
      for (const e of t < 1.7 ? data.debts : data.payments) {
        const other = e.from === held ? e.to : e.to === held ? e.from : null;
        if (other === null) continue;
        pull[other]!.x += (at[held]!.x - home[held]!.x) * 0.22;
        pull[other]!.y += (at[held]!.y - home[held]!.y) * 0.22;
      }
    }
    at = at.map((p, i) => {
      if (i === held) return p;
      if (still) return inside(pull[i]!);
      const v = speed[i]!;
      v.x = (v.x + (pull[i]!.x - p.x) * 90 * dt) * Math.exp(-9 * dt);
      v.y = (v.y + (pull[i]!.y - p.y) * 90 * dt) * Math.exp(-9 * dt);
      return inside({ x: p.x + v.x * dt, y: p.y + v.y * dt });
    });
    draw(elements, data, at, { now, t, still, focus });
    request = still ? 0 : requestAnimationFrame(step);
  };
  const wake = () => {
    if (!request) request = requestAnimationFrame(step);
  };
  const sleep = () => {
    cancelAnimationFrame(request);
    request = last = 0;
  };

  const point = (event: PointerEvent): Point => new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
  elements.people.forEach(({ group }, i) => {
    let grab = { x: 0, y: 0 };
    const on = <K extends keyof SVGElementEventMap>(type: K, listener: (event: SVGElementEventMap[K]) => void) =>
      group.addEventListener(type, listener, { signal: events.signal });
    const release = () => {
      held = focus = null;
      wake();
    };
    on("pointerdown", (event) => {
      event.preventDefault();
      group.setPointerCapture(event.pointerId);
      const from = point(event);
      grab = { x: at[i]!.x - from.x, y: at[i]!.y - from.y };
      speed[i] = { x: 0, y: 0 };
      held = focus = i;
      wake();
    });
    on("pointermove", (event) => {
      if (held !== i) return;
      const to = point(event);
      at[i] = inside({ x: to.x + grab.x, y: to.y + grab.y });
      wake();
    });
    on("pointerup", release);
    on("pointercancel", release);
    on("focus", () => {
      focus = i;
      wake();
    });
    on("blur", release);
    // A drag on a person must not scroll the page; a swipe anywhere else still does.
    group.addEventListener("touchstart", (event) => event.preventDefault(), { passive: false, signal: events.signal });
  });

  draw(elements, data, at, { now: 0, t, still, focus });
  const visible = new IntersectionObserver(([entry]) => (entry!.isIntersecting ? wake() : sleep()));
  visible.observe(svg);

  return {
    setSimplified: (value: boolean) => {
      target = value;
      wake();
    },
    destroy: () => {
      sleep();
      visible.disconnect();
      events.abort();
    },
  };
}
