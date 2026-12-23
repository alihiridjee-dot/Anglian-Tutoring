/**
 * Where an equation's arrow labels sit: above or below the formula, and how
 * far along, so no two labels overlap and each sits as near its part as it can.
 * Pure numbers in, numbers out; LabelledFormula measures the page and draws.
 */

export type ArrowSide = "above" | "below";

/** How a part of a formula is written: small and low (₂), small and high (²⁺), or neither. */
export type PartScript = "sub" | "sup" | "plain";

/**
 * Each arrow's side. A small low number is pointed at from below and a small
 * high one from above, so the arrow never crosses the letter beside it. The
 * rest go to whichever side has fewer so far, left to right, above first.
 *
 * A formula that wraps (a long word equation on a phone) points at its first
 * line from above and its last from below, so no arrow crosses a line of
 * text. A part on a line in between can't be reached that way: null.
 */
export function arrowSides(
  parts: { start: number; script: PartScript; line?: number }[],
  lines = 1,
): ArrowSide[] | null {
  if (lines > 1) {
    if (parts.some((p) => (p.line ?? 0) > 0 && (p.line ?? 0) < lines - 1)) return null;
    return parts.map((p) => ((p.line ?? 0) === 0 ? "above" : "below"));
  }
  const sides: (ArrowSide | null)[] = parts.map((p) =>
    p.script === "sub" ? "below" : p.script === "sup" ? "above" : null,
  );
  const count = (s: ArrowSide) => sides.filter((x) => x === s).length;
  const order = parts.map((_, i) => i).sort((a, b) => parts[a].start - parts[b].start);
  for (const i of order)
    if (sides[i] == null) sides[i] = count("below") < count("above") ? "below" : "above";
  return sides as ArrowSide[];
}

type Label = { cx: number; w: number };
type Placed = { x: number; line: number };

/** How far an arrow keeps from another label's words. */
const CLEAR = 6;

/** The stretch, side to side, that a label's arrow takes up. */
function reach(label: Label, x: number): [number, number] {
  const from = arrowStartX({ x, w: label.w }, label.cx);
  return [Math.min(from, label.cx), Math.max(from, label.cx)];
}

/** Whether every label's arrow keeps off the words of the labels nearer in. */
export function isClear(labels: Label[], placed: Placed[]): boolean {
  return labels.every((label, i) => {
    const [from, to] = reach(label, placed[i].x);
    return labels.every(
      (near, j) =>
        placed[j].line >= placed[i].line ||
        placed[j].x >= to + CLEAR ||
        placed[j].x + near.w <= from - CLEAR,
    );
  });
}

/**
 * Labels placed so that no arrow coming in from a line further out runs over
 * the words of a nearer one: each nearer label sits beside the arrows that
 * pass it, on its own part's side of them. Every way of sharing the labels
 * between lines is tried (there are four labels at most). The fewest lines
 * win, then the labels nearest their parts. Null when nothing fits.
 */
function packClear(width: number, labels: Label[], gap: number): Placed[] | null {
  const n = labels.length;
  const order = labels.map((_, i) => i).sort((a, b) => labels[a].cx - labels[b].cx);
  let best: { out: Placed[]; cost: number } | null = null;
  next: for (let way = 0; way < n ** n; way++) {
    const lines = labels.map((_, i) => Math.floor(way / n ** i) % n);
    const out: Placed[] = new Array(n);
    // From the furthest line in, so each line knows the arrows that pass it.
    for (let line = Math.max(...lines); line >= 0; line--) {
      const row = order.filter((i) => lines[i] === line);
      if (!row.length) continue next;
      const passing = labels.flatMap((l, k) =>
        lines[k] > line ? [{ cx: l.cx, span: reach(l, out[k].x) }] : [],
      );
      const spots = row.map((i) => {
        const { cx, w } = labels[i];
        const min = Math.max(0, ...passing.filter((a) => a.cx < cx).map((a) => a.span[1] + CLEAR));
        const max = Math.min(
          width,
          ...passing.filter((a) => a.cx >= cx).map((a) => a.span[0] - CLEAR),
        );
        return { min, max: max - w, w, x: Math.min(Math.max(cx - w / 2, min), max - w) };
      });
      // Pushed right past the label before, then back left from the end.
      spots.forEach((s, k) => k && (s.x = Math.max(s.x, spots[k - 1].x + spots[k - 1].w + gap)));
      for (let k = spots.length - 1; k >= 0; k--) {
        const s = spots[k];
        s.x = Math.min(s.x, s.max, k + 1 < spots.length ? spots[k + 1].x - gap - s.w : s.max);
        if (s.x < s.min) continue next;
      }
      row.forEach((i, k) => (out[i] = { x: spots[k].x, line }));
    }
    const off = out.reduce((sum, p, i) => sum + Math.abs(p.x + labels[i].w / 2 - labels[i].cx), 0);
    const cost = Math.max(...lines) * width * n + off;
    if (!best || cost < best.cost) best = { out, cost };
  }
  return best?.out ?? null;
}

/**
 * Labels on one side, packed into lines left to right: each sits centred on
 * its part where it can, is pushed right past the label before it, and drops
 * to the next line out when it would run off the edge. `x` is the label's
 * left edge; line 0 is nearest the formula. If that leaves an arrow running
 * over a nearer label's words, `packClear` finds them a clear place.
 */
export function packLabels(width: number, labels: Label[], gap = 12): Placed[] {
  const order = labels.map((_, i) => i).sort((a, b) => labels[a].cx - labels[b].cx);
  const rightEdge: number[] = [];
  const out: { x: number; line: number }[] = new Array(labels.length);
  for (const i of order) {
    const { cx, w } = labels[i];
    const want = Math.min(Math.max(cx - w / 2, 0), Math.max(width - w, 0));
    for (let line = 0; ; line++) {
      const edge = rightEdge[line];
      const x = edge == null ? want : Math.max(want, edge + gap);
      if (edge == null || x + w <= width) {
        out[i] = { x, line };
        rightEdge[line] = x + w;
        break;
      }
    }
  }
  return (!isClear(labels, out) && packClear(width, labels, gap)) || out;
}

/**
 * An arrow from a label's edge to its part: straight down (or up) when the
 * label sits over the part, otherwise an S-curve that leaves the label and
 * arrives at the part head-on, so the arrowhead always points straight at it.
 */
export function arrowPath(from: { x: number; y: number }, to: { x: number; y: number }): string {
  const r = (n: number) => Math.round(n * 2) / 2;
  if (Math.abs(from.x - to.x) < 2) return `M${r(to.x)} ${r(from.y)}V${r(to.y)}`;
  const mid = (from.y + to.y) / 2;
  return `M${r(from.x)} ${r(from.y)}C${r(from.x)} ${r(mid)} ${r(to.x)} ${r(mid)} ${r(to.x)} ${r(to.y)}`;
}

/** Where a label's arrow leaves it: under its part if the label spans it, else the nearest point in from its end. */
export function arrowStartX(label: { x: number; w: number }, partCx: number, inset = 10): number {
  const lo = label.x + Math.min(inset, label.w / 2);
  const hi = label.x + label.w - Math.min(inset, label.w / 2);
  return Math.min(Math.max(partCx, lo), hi);
}
