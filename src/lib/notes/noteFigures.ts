/**
 * A note's figures, drawn and checked exactly as exam-question figures are.
 *
 * A brief is read by the figure library's own reader, drawn by code, then the
 * drawing is held to the checker against that brief: every value, label and
 * line the brief names must be there, and nothing else. Notes use only the
 * kinds code draws, so the same brief always gives the same, checked picture.
 * validate.ts and load-notes.ts refuse a note whose figure fails, and the page
 * draws through the same function, so a figure that ever stopped passing
 * (a checker rule tightened later) would vanish rather than show wrong.
 */
import { TEXT_SIZE, type FigureClass } from "../figures/figure";
import { readBrief } from "../figures/figureBrief";
import { checkFigure } from "../figures/figureCheck";
import { drawWithCode, drawnByCode } from "../figures/figureDraw";
import type { Note, NoteBlock } from "./noteFormat";

export type DrawnNoteFigure = { svg: string; alt: string };

/** Clear space left above and below a trimmed drawing, wide enough for a line's thickness or an arrowhead. */
const TRIM_MARGIN = 12;

/**
 * The drawing without the empty bands above and below it. Every canvas is at
 * least 200 units tall, so a small molecule sat in a mostly empty box, and on
 * a phone that was a lot of scrolling. Only the window moves: the drawing
 * keeps its size. One with a part this can't measure keeps its whole canvas.
 */
export function trimmed(svg: string): string {
  const H = Number(/ viewBox="0 0 \d+ (\d+)"/.exec(svg)?.[1]);
  const body = svg.replace(/<defs>.*?<\/defs>/s, "");
  if (!H || / transform="/.test(body)) return svg;
  const ys: number[] = [];
  const shapes = /<(line|polyline|polygon|rect|circle|ellipse|path|text)\b([^>]*?)\/?>/g;
  for (const m of body.matchAll(shapes)) {
    const [, name, attrs] = m;
    const read = (a: string) => new RegExp(` ${a}="([^"]*)"`).exec(attrs)?.[1] ?? "";
    const n = (a: string) => (read(a) ? Number(read(a)) : NaN);
    if (name === "line") ys.push(n("y1"), n("y2"));
    else if (name === "rect") ys.push(n("y"), n("y") + n("height"));
    else if (name === "circle") ys.push(n("cy") - n("r"), n("cy") + n("r"));
    else if (name === "ellipse") ys.push(n("cy") - n("ry"), n("cy") + n("ry"));
    else if (name === "text") {
      const size = TEXT_SIZE[read("class") as FigureClass] ?? NaN;
      const inner = body.slice(m.index, body.indexOf("</text>", m.index));
      let y = n("y");
      ys.push(y - size);
      for (const [, dy] of inner.matchAll(/ dy="([^"]*)"/g)) y += Number(dy);
      ys.push(y + size / 4);
    } else {
      // A curve stays inside its control points. H, V and S leave some of theirs unwritten.
      const at = read(name === "path" ? "d" : "points");
      if (/[^MLCQZ\d\s,.-]/.test(at)) return svg;
      const v = (at.match(/-?[\d.]+/g) ?? []).map(Number);
      ys.push(...v.filter((_, i) => i % 2 === 1));
    }
  }
  if (!ys.length || ys.some((y) => !Number.isFinite(y))) return svg;
  const top = Math.max(0, Math.floor(Math.min(...ys)) - TRIM_MARGIN);
  const bottom = Math.min(H, Math.ceil(Math.max(...ys)) + TRIM_MARGIN);
  return svg.replace(/ viewBox="0 0 (\d+) \d+"/, ` viewBox="0 ${top} $1 ${bottom - top}"`);
}

/** The checked drawing for a brief, or why there isn't one. */
export function drawNoteFigure(brief: unknown): DrawnNoteFigure | { problem: string } {
  const read = readBrief(brief);
  if ("problem" in read) return { problem: `the brief ${read.problem}` };
  if (!drawnByCode(read.brief))
    return {
      problem: `a ${read.brief.kind} is drawn by a model, not by code, so a note can't use one`,
    };
  const drawn = drawWithCode(read.brief);
  if (!drawn) return { problem: "code could not fit this figure on its canvas" };
  const check = checkFigure(drawn.svg, read.brief);
  if (check.problems.length || !check.svg)
    return { problem: `the drawing fails its check: ${check.problems.join("; ")}` };
  return { svg: trimmed(check.svg), alt: drawn.alt };
}

/** Every figure in a note, shared sections and board layers alike, that doesn't draw and pass. */
export function noteFigureProblems(note: Note): string[] {
  const errs: string[] = [];
  const walk = (blocks: NoteBlock[] | undefined, at: string) =>
    blocks?.forEach((b, j) => {
      if (b?.type !== "diagram" || b.diagram?.kind !== "figure") return;
      const r = drawNoteFigure(b.diagram.brief);
      if ("problem" in r) errs.push(`${at}.blocks[${j}].diagram: ${r.problem}`);
    });
  note.sections?.forEach((s, i) => walk(s?.blocks, `sections[${i}]`));
  for (const [board, layer] of Object.entries(note.boards ?? {}))
    layer?.extra?.forEach((s, i) => walk(s?.blocks, `boards.${board}.extra[${i}]`));
  return errs;
}
