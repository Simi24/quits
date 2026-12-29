import type { WrapUpFacts } from "./facts";

const WIDTH = 1080;
const MARGIN = 72;
const PAD = 72;
const TOOTH = 24;
const ROW = 150;

/** Cuts a line to the room it has, with an ellipsis. */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
  return `${cut}…`;
}

/** A receipt outline with torn edges, the signature object (SPEC.md §7.4). */
function receipt(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  const teeth = Math.floor(width / TOOTH);
  const step = width / teeth;
  ctx.beginPath();
  ctx.moveTo(x, y + step / 2);
  for (let i = 0; i < teeth; i += 1) {
    ctx.lineTo(x + step * (i + 0.5), y);
    ctx.lineTo(x + step * (i + 1), y + step / 2);
  }
  ctx.lineTo(x + width, y + height - step / 2);
  for (let i = teeth; i > 0; i -= 1) {
    ctx.lineTo(x + step * (i - 0.5), y + height);
    ctx.lineTo(x + step * (i - 1), y + height - step / 2);
  }
  ctx.closePath();
  ctx.fill();
}

/** Draws the wrap-up as a picture, in the colours and fonts of the theme on screen. Null if the browser cannot. */
export async function drawWrapUp(facts: WrapUpFacts): Promise<Blob | null> {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => style.getPropertyValue(name).trim();
  const display = (size: number) => `${size}px ${token("--f-display")}`;
  const text = (size: number, weight = 400) => `${weight} ${size}px ${token("--f-text")}`;
  await Promise.all([document.fonts.load(display(80)), document.fonts.load(text(40)), document.fonts.load(text(40, 700))]);

  const height = 660 + facts.rows.length * ROW + 180;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const left = MARGIN + PAD;
  const room = WIDTH - 2 * left;
  const line = (value: string, x: number, y: number, font: string, color: string, width = room) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(fit(ctx, value, width), x, y);
  };

  ctx.fillStyle = token("--paper");
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.fillStyle = token("--receipt");
  receipt(ctx, MARGIN, MARGIN, WIDTH - 2 * MARGIN, height - 2 * MARGIN);

  line(facts.name, left, 220, display(80), token("--ink"));
  line(facts.dates, left, 280, text(36), token("--ink-2"));
  line(facts.totalLabel, left, 390, text(36, 700), token("--ink-2"));
  line(facts.total, left, 510, display(128), token("--ink"));
  line(facts.count, left, 570, text(36), token("--ink-2"));

  let y = 620;
  for (const row of facts.rows) {
    ctx.strokeStyle = token("--line");
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(WIDTH - left, y);
    ctx.stroke();
    line(row.label, left, y + 56, text(32), token("--ink-2"));
    ctx.font = text(46, 700);
    const detailWidth = row.detail ? ctx.measureText(row.detail).width + 32 : 0;
    line(row.value, left, y + 114, text(46, 700), token("--ink"), room - detailWidth);
    if (row.detail) line(row.detail, WIDTH - left - detailWidth + 32, y + 114, text(46, 700), token("--ink"));
    y += ROW;
  }
  line("Quits", left, height - MARGIN - 64, display(48), token("--ink-2"));

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
