/**
 * A 2D vector resolution or inclined-plane force diagram, drawn strictly by
 * trigonometry. Every component arrow has length exactly F·cos(θ) or F·sin(θ),
 * so an angle, hypotenuse and its resolved components can never disagree.
 */
import { ARROW_DEFS } from "../figure";
import type { Pt } from "../figureCheck";
import { label, svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { dashes, heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type ResolveBrief = {
  kind: "vector-diagram";
  setup: "resolve";
  magnitude: number;
  unit: "N" | "m/s" | "m s⁻¹";
  /** Angle above the horizontal, in degrees (20° to 70°). */
  angle: number;
  name: string;
  showComponents: boolean;
};

export type SlopeBrief = {
  kind: "vector-diagram";
  setup: "slope";
  weight: number;
  /** Slope angle above horizontal, in degrees (20° to 45°). */
  angle: number;
  showComponents: boolean;
};

export type VectorBrief = ResolveBrief | SlopeBrief;

const H = 260;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Exact orthogonal components for vector resolution or weight on a slope. */
export function resolveComponents(magnitude: number, angleDeg: number) {
  const a = rad(angleDeg);
  return {
    horizontal: magnitude * Math.cos(a),
    vertical: magnitude * Math.sin(a),
    parallel: magnitude * Math.sin(a),
    perpendicular: magnitude * Math.cos(a),
  };
}

function layoutResolve(b: ResolveBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const ox = 72;
  const oy = 212;
  const len = 148;
  const a = rad(b.angle);
  const dx = len * Math.cos(a);
  const dy = len * Math.sin(a);
  const tip: Pt = [ox + dx, oy - dy];
  const hx: Pt = [ox + dx, oy];
  const vy: Pt = [ox, oy - dy];

  // Horizontal & vertical component arrows (exact cos/sin projection!)
  marks.push({
    name: "horizontal component",
    tag: "line",
    cls: "qf-line",
    pts: [[ox, oy], hx],
    head: "end",
  });
  marks.push({
    name: "vertical component",
    tag: "line",
    cls: "qf-line",
    pts: [[ox, oy], vy],
    head: "end",
  });
  // Dashed projection rectangle
  marks.push({
    name: "vertical projection",
    tag: "path",
    cls: "qf-thin",
    pts: dashes(hx, tip, 5, 5),
  });
  marks.push({
    name: "horizontal projection",
    tag: "path",
    cls: "qf-thin",
    pts: dashes(vy, tip, 5, 5),
  });
  // Resultant vector
  marks.push({
    name: "vector arrow",
    tag: "line",
    cls: "qf-data",
    pts: [[ox, oy], tip],
    head: "end",
  });

  // Angle arc
  const arcR = 32;
  const arcPts: Pt[] = Array.from({ length: 10 }, (_, i) => {
    const t = (a * i) / 9;
    return [ox + arcR * Math.cos(t), oy - arcR * Math.sin(t)];
  });
  marks.push({ name: "angle arc", tag: "polyline", cls: "qf-line", pts: arcPts });

  const c = resolveComponents(b.magnitude, b.angle);
  const magText = `${b.name} = ${label(b.magnitude)} ${b.unit}`;
  words.push({ text: magText, cls: "qf-strong", x: tip[0] + 8, y: tip[1] + 5, anchor: "start" });
  words.push({
    text: `${label(b.angle)}°`,
    cls: "qf-small",
    x: ox + arcR + 10,
    y: oy - 6,
    anchor: "start",
  });
  words.push({
    text: b.showComponents ? `${label(Number(c.horizontal.toFixed(1)))} ${b.unit}` : "Fh",
    cls: "qf-small",
    x: ox + dx / 2,
    y: oy + 22,
    anchor: "middle",
  });
  words.push({
    text: b.showComponents ? `${label(Number(c.vertical.toFixed(1)))} ${b.unit}` : "Fv",
    cls: "qf-small",
    x: ox - 10,
    y: oy - dy / 2 + 5,
    anchor: "end",
  });
  return { marks, words };
}

function layoutSlope(b: SlopeBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const a = rad(b.angle);
  const bx0 = 42;
  const bx1 = 318;
  const by = 224;
  const slopeH = (bx1 - bx0) * Math.tan(a);
  const topY = Math.max(36, by - slopeH);
  const run = (by - topY) / Math.tan(a);
  const sx1 = bx0 + run;

  // Inclined plane triangle
  marks.push({
    name: "inclined plane",
    tag: "polygon",
    cls: "qf-line",
    pts: [
      [bx0, by],
      [sx1, by],
      [sx1, topY],
    ],
  });

  // Angle label at base corner
  words.push({
    text: `${label(b.angle)}°`,
    cls: "qf-small",
    x: bx0 + 44,
    y: by - 8,
    anchor: "start",
  });

  // Block centre halfway up the slope
  const midX = (bx0 + sx1) / 2;
  const midY = (by + topY) / 2;
  // Outward normal unit vector (pointing up-left from slope)
  const nx = -Math.sin(a);
  const ny = -Math.cos(a);
  const cx = midX + nx * 16;
  const cy = midY + ny * 16;
  marks.push({ name: "block centre", tag: "circle", cls: "qf-dot", pts: [[cx, cy]], r: 5 });

  // Vertical weight arrow W straight down (length 76)
  const wLen = 76;
  const wEnd: Pt = [cx, cy + wLen];
  marks.push({
    name: "weight vector",
    tag: "line",
    cls: "qf-data",
    pts: [[cx, cy], wEnd],
    head: "end",
  });

  // Exact perpendicular (W cos θ) & parallel down-slope (W sin θ) components
  const px = -nx * (wLen * Math.cos(a));
  const py = -ny * (wLen * Math.cos(a));
  const perpEnd: Pt = [cx + px, cy + py];
  const parX = -Math.cos(a) * (wLen * Math.sin(a));
  const parY = Math.sin(a) * (wLen * Math.sin(a));
  const parEnd: Pt = [cx + parX, cy + parY];

  // Normal reaction arrow R opposite to W cos θ
  const rEnd: Pt = [cx - px, cy - py];
  marks.push({
    name: "normal reaction",
    tag: "line",
    cls: "qf-line",
    pts: [[cx, cy], rEnd],
    head: "end",
  });
  words.push({ text: "R", cls: "qf-strong", x: rEnd[0] - 8, y: rEnd[1] + 4, anchor: "end" });

  if (b.showComponents) {
    marks.push({
      name: "parallel component",
      tag: "line",
      cls: "qf-line",
      pts: [[cx, cy], parEnd],
      head: "end",
    });
    marks.push({
      name: "perpendicular component",
      tag: "line",
      cls: "qf-line",
      pts: [[cx, cy], perpEnd],
      head: "end",
    });
  }

  const c = resolveComponents(b.weight, b.angle);
  words.push({
    text: `W = ${label(b.weight)} N`,
    cls: "qf-strong",
    x: wEnd[0] + 8,
    y: wEnd[1] + 5,
    anchor: "start",
  });
  if (b.showComponents) {
    words.push({
      text: `${label(Number(c.parallel.toFixed(1)))} N`,
      cls: "qf-small",
      x: parEnd[0] - 8,
      y: parEnd[1] - 4,
      anchor: "end",
    });
  }
  return { marks, words };
}

function layout(b: VectorBrief) {
  return b.setup === "resolve" ? layoutResolve(b) : layoutSlope(b);
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;

export const vectorDiagram: FigureKind<VectorBrief> = {
  kind: "vector-diagram",
  name: "a 2D vector or slope diagram",
  guide:
    'setup "resolve": magnitude (>0), unit ("N"|"m/s"|"m s⁻¹"), angle (20–70°), name (<=4 chars), showComponents: boolean; OR setup "slope": weight (>0), angle (20–45°), showComponents: boolean. Code draws exact F·cos(θ) and F·sin(θ) components.',
  read(b, fits) {
    if (b.setup === "resolve") {
      if (!isNum(b.magnitude) || b.magnitude > 999)
        return { problem: "magnitude must be a positive number up to 999" };
      if (b.unit !== "N" && b.unit !== "m/s" && b.unit !== "m s⁻¹")
        return { problem: 'unit must be "N", "m/s" or "m s⁻¹"' };
      if (!isNum(b.angle) || b.angle < 20 || b.angle > 70)
        return { problem: "angle must be between 20° and 70°" };
      if (typeof b.name !== "string" || !b.name.trim() || [...b.name.trim()].length > 4)
        return { problem: "name must be 1 to 4 characters" };
      if (typeof b.showComponents !== "boolean")
        return { problem: "showComponents must be true or false" };
      const brief: ResolveBrief = {
        kind: "vector-diagram",
        setup: "resolve",
        magnitude: b.magnitude,
        unit: b.unit,
        angle: b.angle,
        name: b.name.trim(),
        showComponents: b.showComponents,
      };
      const problems = fits(brief);
      if (problems.length) return { problem: problems[0] };
      return { brief };
    }
    if (b.setup === "slope") {
      if (!isNum(b.weight) || b.weight > 999)
        return { problem: "weight must be a positive number up to 999" };
      if (!isNum(b.angle) || b.angle < 20 || b.angle > 45)
        return { problem: "slope angle must be between 20° and 45°" };
      if (typeof b.showComponents !== "boolean")
        return { problem: "showComponents must be true or false" };
      const brief: SlopeBrief = {
        kind: "vector-diagram",
        setup: "slope",
        weight: b.weight,
        angle: b.angle,
        showComponents: b.showComponents,
      };
      const problems = fits(brief);
      if (problems.length) return { problem: problems[0] };
      return { brief };
    }
    return { problem: 'setup must be "resolve" or "slope"' };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const body = [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)];
    const alt =
      b.setup === "resolve"
        ? `A vector ${b.name} of ${label(b.magnitude)} ${b.unit} at ${label(b.angle)}° above the horizontal resolved into horizontal and vertical components.`
        : `A block of weight ${label(b.weight)} N on a slope angled at ${label(b.angle)}° to the horizontal, showing weight and normal reaction.`;
    return { svg: svgOf(H, body), alt };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    return heldToLayout(marks, words, d, t, "vector diagram");
  },
  samples: [
    {
      subject: "physics",
      question:
        "A force F of 50 N acts at 35° above the horizontal. Calculate its horizontal and vertical components.",
      brief: {
        kind: "vector-diagram",
        setup: "resolve",
        magnitude: 50,
        unit: "N",
        angle: 35,
        name: "F",
        showComponents: true,
      },
    },
    {
      subject: "physics",
      question:
        "A crate of weight 80 N rests on a smooth ramp inclined at 30° to the horizontal. Calculate the component of weight parallel to the ramp.",
      brief: {
        kind: "vector-diagram",
        setup: "slope",
        weight: 80,
        angle: 30,
        showComponents: true,
      },
    },
  ],
  random(r) {
    if (r() < 0.65) {
      return {
        kind: "vector-diagram",
        setup: "resolve",
        magnitude: 20 + Math.floor(r() * 80),
        unit: r() < 0.6 ? "N" : "m/s",
        angle: 22 + Math.floor(r() * 44),
        name: r() < 0.5 ? "F" : "v",
        showComponents: r() < 0.7,
      };
    }
    return {
      kind: "vector-diagram",
      setup: "slope",
      weight: 30 + Math.floor(r() * 120),
      angle: 22 + Math.floor(r() * 20),
      showComponents: r() < 0.6,
    };
  },
};
