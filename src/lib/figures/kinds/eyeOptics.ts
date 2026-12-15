/**
 * An eye seen from the side with two parallel rays from a distant object:
 * a normal eye, a short-sighted eye (its lens too strong, so the rays meet in
 * front of the retina) or a long-sighted eye (too weak, so they reach the
 * retina before they meet), each uncorrected or corrected by the spectacle
 * lens that fixes it, diverging for short sight and converging for long
 * sight. Every ray is traced through thin lenses by code. The only word is
 * "retina"; the defect and the lens are never named. The checker finds where
 * the rays meet from their last pieces as drawn, and reads the spectacle
 * lens's shape off its outline.
 */
import type { Pt } from "../figureCheck";
import { isAskedLetter } from "./checked";
import type { FigureKind } from "./kind";
import { drawParts, partProblems, type Part } from "./parts";

export const CONDITIONS = ["normal", "short sight", "long sight"] as const;
export type EyeCondition = (typeof CONDITIONS)[number];

export type EyeOpticsBrief = {
  kind: "eye-optics";
  condition: EyeCondition;
  /** With the spectacle lens that corrects it in front of the eye (never for a normal eye). */
  corrected: boolean;
  /** "retina" written as a letter, for the part the question asks for. */
  letters: { retina?: string };
};

const H = 200;
const CY = 100;
const EYE_CX = 236;
const EYE_R = 64;
const LENS_X = 186;
const SPEC_X = 110;
const RAY_X = 16;
const RAY_H = 20;
const RETINA_X = EYE_CX + EYE_R;
/** How far an uncorrected defect moves the point where the rays meet, either way. */
const SHIFT = 30;

/** The eye lens's focal length: right for the retina, too short (short sight) or too long (long sight). */
const eyeFocal = (c: EyeCondition) =>
  RETINA_X - LENS_X + (c === "short sight" ? -SHIFT : c === "long sight" ? SHIFT : 0);

/**
 * The spectacle lens's focal length that brings parallel rays onto the
 * retina: its image is the eye lens's object (thin lenses, 1/u + 1/v = 1/f).
 * Negative is a diverging lens.
 */
export function spectacleFocal(c: EyeCondition): number {
  const D = RETINA_X - LENS_X;
  const u = 1 / (1 / eyeFocal(c) - 1 / D);
  return LENS_X - u - SPEC_X;
}

/** Where the rays meet on the axis, x: traced through each lens in turn. */
function trace(b: EyeOpticsBrief, h0: number): { pts: Pt[]; meet: number } {
  const corrected = b.corrected && b.condition !== "normal";
  const pts: Pt[] = [[RAY_X, CY - h0]];
  let [h, slope] = [h0, 0];
  if (corrected) {
    pts.push([SPEC_X, CY - h]);
    slope = -h / spectacleFocal(b.condition);
    h += slope * (LENS_X - SPEC_X);
  }
  pts.push([LENS_X, CY - h]);
  slope -= h / eyeFocal(b.condition);
  const meet = LENS_X - h / slope;
  const height = (x: number) => h + slope * (x - LENS_X);
  // Where this ray reaches the back of the eyeball: the far root of (x − cx)² + height² = R².
  const [a, k] = [1 + slope * slope, h - slope * LENS_X];
  const bq = 2 * (slope * k - EYE_CX);
  const cq = EYE_CX * EYE_CX + k * k - EYE_R * EYE_R;
  const wall = (-bq + Math.sqrt(bq * bq - 4 * a * cq)) / (2 * a);
  if (Math.abs(meet - RETINA_X) < 1e-6) pts.push([RETINA_X, CY]);
  else {
    if (meet < RETINA_X) pts.push([meet, CY]);
    pts.push([wall, CY - height(wall)]);
  }
  return { pts, meet };
}

function layout(b: EyeOpticsBrief): Part[] {
  const corrected = b.corrected && b.condition !== "normal";
  const parts: Part[] = [
    { what: "eyeball", el: "circle", cls: "qf-line", pts: [[EYE_CX, CY]], r: EYE_R },
    {
      what: "eye's lens",
      el: "polygon",
      cls: "qf-box",
      pts: [
        [LENS_X, CY - 28],
        [LENS_X + 8, CY],
        [LENS_X, CY + 28],
        [LENS_X - 8, CY],
      ],
    },
  ];
  if (corrected)
    parts.push({
      what:
        b.condition === "short sight" ? "diverging spectacle lens" : "converging spectacle lens",
      el: "polygon",
      cls: "qf-box",
      pts:
        b.condition === "short sight"
          ? [
              [SPEC_X - 9, CY - 38],
              [SPEC_X + 9, CY - 38],
              [SPEC_X + 4, CY],
              [SPEC_X + 9, CY + 38],
              [SPEC_X - 9, CY + 38],
              [SPEC_X - 4, CY],
            ]
          : [
              [SPEC_X, CY - 38],
              [SPEC_X + 10, CY],
              [SPEC_X, CY + 38],
              [SPEC_X - 10, CY],
            ],
    });
  for (const [side, h0] of [
    ["upper", RAY_H],
    ["lower", -RAY_H],
  ] as const) {
    const { pts } = trace(b, h0);
    parts.push(
      {
        what: `${side} ray coming in`,
        el: "line",
        cls: "qf-data",
        pts: [pts[0], [pts[1][0] - 30, pts[1][1]]],
        heads: "end",
      },
      {
        what: `${side} ray`,
        el: "polyline",
        cls: "qf-data",
        pts: [[pts[1][0] - 30, pts[1][1]], ...pts.slice(1)],
      },
    );
  }
  const retina = b.letters.retina;
  parts.push({
    what: "retina's label",
    el: "text",
    cls: retina ? "qf-strong" : "qf-text",
    pts: [[RETINA_X, CY - 30]],
    anchor: "start",
    lines: [retina ?? "retina"],
  });
  return parts;
}

/** Where two lines, each through a segment, meet; null when parallel. */
function meeting([a, b]: [Pt, Pt], [c, d]: [Pt, Pt]): Pt | null {
  const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
  if (Math.abs(den) < 1e-9) return null;
  const u = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den;
  return [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])];
}

export const eyeOptics: FigureKind<EyeOpticsBrief> = {
  kind: "eye-optics",
  name: "an eye with rays of light",
  guide:
    'condition: "normal", "short sight" or "long sight"; corrected: true to put the spectacle lens that corrects the defect in front of the eye (drawn, never named), false for none (always false for a normal eye). The website traces two parallel rays: they meet on the retina in a normal or corrected eye, in front of it for short sight and behind it for long sight. The only word drawn is "retina"; letters: {} or {"retina": "X"} to write it as a letter.',
  read(raw, fits) {
    const condition = raw.condition as EyeCondition;
    if (!CONDITIONS.includes(condition))
      return { problem: 'needs condition "normal", "short sight" or "long sight"' };
    if (typeof raw.corrected !== "boolean") return { problem: "needs corrected true or false" };
    if (condition === "normal" && raw.corrected)
      return { problem: "has a normal eye corrected: a normal eye needs no spectacle lens" };
    const letters = (raw.letters ?? {}) as Record<string, unknown>;
    if (!letters || typeof letters !== "object" || Array.isArray(letters))
      return { problem: "needs letters, {} for none" };
    const extra = Object.keys(letters).find((k) => k !== "retina");
    if (extra) return { problem: `has a letter for ${extra}; only the retina is labelled` };
    if (letters.retina !== undefined && !isAskedLetter(letters.retina))
      return { problem: "needs one letter for the retina" };
    const brief: EyeOpticsBrief = {
      kind: "eye-optics",
      condition,
      corrected: raw.corrected,
      letters: letters.retina ? { retina: letters.retina as string } : {},
    };
    const problems = fits(brief);
    return problems.length ? { problem: problems[0] } : { brief };
  },
  draw(b) {
    const retina = b.letters.retina
      ? `one part labelled ${b.letters.retina}`
      : "the retina labelled";
    return {
      svg: drawParts(H, layout(b)),
      alt: `A side view of an eye, ${retina}. Two parallel rays of light come from the left${b.corrected ? ", pass through a spectacle lens in front of the eye," : ""} and are refracted by the eye's lens.`,
    };
  },
  check(b, d, t) {
    const out = partProblems(layout(b), d, t);
    const eye = d.shapes.find((s) => s.name === "circle" && s.cls === "qf-line");
    const rays = d.dataLines.filter((l) => l.cls === "qf-data");
    if (!eye || rays.length !== 2) return [...out, "The eye needs its eyeball and two rays"];
    const retinaX = eye.at[0] + eye.r;
    const last = rays.map((l) => [l.pts[l.pts.length - 2], l.pts[l.pts.length - 1]] as [Pt, Pt]);
    const meet = meeting(last[0], last[1]);
    const want =
      b.condition === "normal" || b.corrected
        ? "on"
        : b.condition === "short sight"
          ? "in front of"
          : "behind";
    const found = !meet
      ? "never"
      : Math.abs(meet[0] - retinaX) <= 1.5 && Math.abs(meet[1] - eye.at[1]) <= 1.5
        ? "on"
        : meet[0] < retinaX - 5
          ? "in front of"
          : meet[0] > retinaX + 5
            ? "behind"
            : "near";
    if (found !== want)
      out.push(
        `The rays as drawn meet ${found === "never" ? "nowhere" : `${found} the retina`}${meet ? ` (at ${t.at(meet)})` : ""}; a${b.condition === "normal" ? " normal" : b.corrected ? " corrected" : `n uncorrected ${b.condition}`} eye brings them ${want} it`,
      );
    // Each ray ends on the back of the eye; for long sight, before the point they would meet.
    for (const l of last) {
      const end = l[1];
      if (Math.abs(Math.hypot(end[0] - eye.at[0], end[1] - eye.at[1]) - eye.r) > 1)
        out.push(`A ray ends at ${t.at(end)}, not on the back of the eye`);
      else if (want === "behind" && meet && !(end[0] < meet[0]))
        out.push("A ray meets the other before it reaches the retina");
    }
    // The spectacle lens's shape, off its outline: thicker at the middle converges, thinner diverges.
    const front = d.segments.filter(
      (s) => s.cls === "qf-box" && Math.max(s.seg[0][0], s.seg[1][0]) < eye.at[0] - eye.r,
    );
    if (!b.corrected) {
      if (front.length) out.push("A lens is drawn in front of an eye that is not corrected");
    } else {
      const ends = front.flatMap((s) => s.seg);
      const ys = ends.map((p) => p[1]);
      const widthAt = (y: number) => {
        const xs = ends.filter((p) => Math.abs(p[1] - y) < 1).map((p) => p[0]);
        return xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
      };
      const [middle, edge] = [widthAt(eye.at[1]), widthAt(Math.min(...ys))];
      const shape = middle > edge ? "converging" : middle < edge ? "diverging" : "flat";
      const need = b.condition === "short sight" ? "diverging" : "converging";
      if (shape !== need)
        out.push(
          `The spectacle lens is drawn ${shape}; ${b.condition} is corrected by a ${need} lens`,
        );
    }
    return out;
  },
  samples: [
    {
      subject: "biology",
      question:
        "The diagram shows how light from a distant object enters a person's eye. Identify the defect of vision shown and the type of lens used to correct it.",
      brief: { kind: "eye-optics", condition: "short sight", corrected: false, letters: {} },
    },
    {
      subject: "biology",
      question:
        "The diagram shows an eye with a spectacle lens in front of it. Name the type of lens shown and explain how it corrects the person's vision.",
      brief: { kind: "eye-optics", condition: "long sight", corrected: true, letters: {} },
    },
    {
      subject: "biology",
      question:
        "The diagram shows light entering a normal eye. Name the part labelled X and state the cells in it that detect colour.",
      brief: {
        kind: "eye-optics",
        condition: "normal",
        corrected: false,
        letters: { retina: "X" },
      },
    },
  ],
  random(r) {
    const condition = CONDITIONS[Math.floor(r() * 3)];
    // Now and then a normal eye "corrected", which read refuses.
    const corrected = condition === "normal" ? r() < 0.1 : r() < 0.5;
    return {
      kind: "eye-optics",
      condition,
      corrected,
      letters: r() < 0.3 ? { retina: ["X", "R", "P"][Math.floor(r() * 3)] } : {},
    };
  },
};
