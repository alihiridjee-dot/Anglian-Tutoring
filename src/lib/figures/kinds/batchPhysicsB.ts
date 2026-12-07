/**
 * Shared by the nuclear decay chart and the H–R diagram: a label set beside
 * a dot where nothing else is. Each tries the places round its dot in turn
 * and takes the first that stays on the card, off every stroke, clear of the
 * other labels and of every dot; a brief whose labels find no such place is
 * then refused by `fits`, never drawn crowded.
 */
import type { FigureClass } from "../figure";
import type { Box, Pt } from "../figureCheck";
import { crossesBox, grow, type Seg } from "./linework";
import { boxOf } from "./marks";

export type Placed = {
  text: string;
  cls: FigureClass;
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
};

const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** The places tried round a dot at p, nearest first: right, left, above, below, then the corners. */
function around(text: string, cls: FigureClass, [x, y]: Pt, gap: number): Placed[] {
  const at = (dx: number, dy: number, anchor: Placed["anchor"]): Placed => ({
    text,
    cls,
    x: x + dx,
    y: y + dy,
    anchor,
  });
  const ring = (g: number) => [
    at(g, 5, "start"),
    at(-g, 5, "end"),
    at(0, -g, "middle"),
    at(0, g + 12, "middle"),
    at(g - 2, -g + 2, "start"),
    at(-g + 2, -g + 2, "end"),
    at(g - 2, g + 10, "start"),
    at(-g + 2, g + 10, "end"),
  ];
  return [...ring(gap), ...ring(gap + 8), ...ring(gap + 18)];
}

/**
 * Each label beside its own dot, in order, every one clear of the strokes,
 * the dots, the labels already placed and the edges of `room`.
 */
export function placeLabels(
  wanted: { text: string; cls: FigureClass; at: Pt; ok?: (b: Box) => boolean }[],
  strokes: Seg[],
  dots: Pt[],
  room: Box,
  fixed: Placed[] = [],
  gap = 10,
): Placed[] {
  const taken: Box[] = fixed.map((w) => grow(boxOf(w), 2));
  const dotBoxes = dots.map(([x, y]) => ({ x0: x - 6, y0: y - 6, x1: x + 6, y1: y + 6 }));
  return wanted.map((w) => {
    const tries = around(w.text, w.cls, w.at, gap);
    const clear = tries.find((p) => {
      const b = boxOf(p);
      if (b.x0 < room.x0 || b.x1 > room.x1 || b.y0 < room.y0 || b.y1 > room.y1) return false;
      if (w.ok && !w.ok(b)) return false;
      const g = grow(b, 2);
      return (
        !strokes.some((s) => crossesBox(s, g)) &&
        !dotBoxes.some((d) => overlaps(d, g)) &&
        !taken.some((t) => overlaps(t, g))
      );
    });
    const chosen = clear ?? tries[0];
    taken.push(grow(boxOf(chosen), 2));
    return chosen;
  });
}
