/**
 * What the biology cycle kinds share: a ring of round stops, each the next
 * one clockwise from the top, arrows along the ring between them, and each
 * stop's words written outside the ring beside it. The metabolic cycle and the
 * feedback loop lay out with these, and read their drawings back with
 * `clockwise`, which orders what was drawn round its own centre.
 */
import { TEXT_SIZE, textWidth, type FigureClass } from "../figure";
import type { Box, Pt } from "../figureCheck";

/** Lines of one text are written 18 units apart (figureSvg's `text`). */
export const LINE_GAP = 18;
const DESCENDS = /[gjpqy,;()₂₃₄]/;

/** A point on a ring, `a` radians clockwise from its top. */
export const onRing = (c: Pt, R: number, a: number): Pt => [
  c[0] + R * Math.sin(a),
  c[1] - R * Math.cos(a),
];

/** Points along a ring from angle a0 to a1 (clockwise), every ~6 units. */
export function arc(c: Pt, R: number, a0: number, a1: number): Pt[] {
  const n = Math.max(2, Math.ceil((R * (a1 - a0)) / 6));
  return Array.from({ length: n + 1 }, (_, i) => onRing(c, R, a0 + ((a1 - a0) * i) / n));
}

/** The box round a text of one or more lines, first baseline at y, as the checker draws it. */
export function textBox(
  lines: string[],
  cls: FigureClass,
  x: number,
  y: number,
  anchor: "start" | "middle" | "end",
): Box {
  const size = TEXT_SIZE[cls] ?? 16;
  let box: Box | null = null;
  lines.forEach((l, i) => {
    const w = textWidth(l, size);
    const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
    const yl = y + i * LINE_GAP;
    const b = {
      x0,
      x1: x0 + w,
      y0: yl - 0.8 * size,
      y1: yl + (DESCENDS.test(l) ? 0.25 : 0.05) * size,
    };
    box = box
      ? {
          x0: Math.min(box.x0, b.x0),
          x1: Math.max(box.x1, b.x1),
          y0: Math.min(box.y0, b.y0),
          y1: Math.max(box.y1, b.y1),
        }
      : b;
  });
  return box!;
}

/**
 * Where a stop's words go: outside the ring, `gap` beyond the stop's edge,
 * above a stop at the top, below one at the bottom, and to the side of any
 * other, centred on it.
 */
export function besideStop(
  stop: Pt,
  a: number,
  r: number,
  gap: number,
  lines: string[],
  cls: FigureClass,
): { x: number; y: number; anchor: "start" | "middle" | "end" } {
  const size = TEXT_SIZE[cls] ?? 16;
  const [sx, cy] = [Math.sin(a), -Math.cos(a)];
  const last = lines[lines.length - 1];
  const below = (DESCENDS.test(last) ? 0.25 : 0.05) * size;
  const tall = 0.8 * size + (lines.length - 1) * LINE_GAP + below;
  if (Math.abs(sx) < 0.3) {
    const y =
      cy < 0
        ? stop[1] - r - gap - below - (lines.length - 1) * LINE_GAP
        : stop[1] + r + gap + 0.8 * size;
    return { x: stop[0], y, anchor: "middle" };
  }
  return {
    x: stop[0] + Math.sign(sx) * (r + gap),
    y: stop[1] - tall / 2 + 0.8 * size,
    anchor: sx > 0 ? "start" : "end",
  };
}

/** Whether two boxes come within `by` of each other. */
export const boxesMeet = (a: Box, b: Box, by = 0) =>
  a.x0 - by < b.x1 && b.x0 - by < a.x1 && a.y0 - by < b.y1 && b.y0 - by < a.y1;

/**
 * Indices of points in ring order: clockwise from the one nearest the top of
 * their own centre, as a reader goes round a cycle.
 */
export function clockwise(pts: Pt[]): number[] {
  const c: Pt = [
    pts.reduce((s, p) => s + p[0], 0) / pts.length,
    pts.reduce((s, p) => s + p[1], 0) / pts.length,
  ];
  const angle = ([x, y]: Pt) => {
    const a = Math.atan2(x - c[0], c[1] - y);
    return a < -1e-6 ? a + 2 * Math.PI : Math.max(0, a);
  };
  return pts
    .map((p, i) => ({ i, a: angle(p) }))
    .sort((p, q) => p.a - q.a)
    .map((p) => p.i);
}

/** How far a point is from a box: 0 inside it. */
export const fromBox = ([x, y]: Pt, b: Box) =>
  Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1));
