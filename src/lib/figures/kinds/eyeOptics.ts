/**
 * A deterministic eye optics ray diagram for normal vision, myopia
 * (short-sightedness, focuses IN FRONT of retina) and hyperopia
 * (long-sightedness, focuses BEHIND retina), with optional diverging or
 * converging corrective spectacle lens bringing rays strictly onto the retina.
 */
import { ARROW_DEFS } from "../figure";
import { svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { dashes, heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type EyeCondition = "normal" | "myopia" | "hyperopia";

export type EyeOpticsBrief = {
  kind: "eye-optics";
  condition: EyeCondition;
  /** Place the appropriate spectacle lens in front of the eye to restore retinal focus. */
  corrected?: boolean;
};

const H = 220;
const CY = 104;
const EYE_CX = 236;
const EYE_R = 64;
const LENS_X = 186;
const SPEC_X = 114;
const RETINA_X = EYE_CX + EYE_R; // 300

/** Exact focal x-coordinate strictly obeying thin-lens convergence rules. */
export function eyeFocusX(condition: EyeCondition, corrected = false): number {
  if (condition === "normal" || corrected) return RETINA_X;
  return condition === "myopia" ? RETINA_X - 30 : RETINA_X + 26;
}

function layout(b: EyeOpticsBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const corrected = b.condition !== "normal" && !!b.corrected;
  const focusX = eyeFocusX(b.condition, corrected);

  // Eyeball circle
  marks.push({
    name: "eyeball outline",
    tag: "circle",
    cls: "qf-line",
    pts: [[EYE_CX, CY]],
    r: EYE_R,
  });

  // Eye crystalline lens (biconvex diamond/polygon at LENS_X)
  marks.push({
    name: "eye lens",
    tag: "polygon",
    cls: "qf-box",
    pts: [
      [LENS_X, CY - 28],
      [LENS_X + 10, CY],
      [LENS_X, CY + 28],
      [LENS_X - 10, CY],
    ],
  });

  // Optional spectacle lens at SPEC_X
  if (corrected) {
    if (b.condition === "myopia") {
      // Diverging (concave) lens symbol: vertical bar with inward-pointing arrowheads at both ends
      marks.push({
        name: "diverging spectacle lens",
        tag: "polygon",
        cls: "qf-box",
        pts: [
          [SPEC_X - 9, CY - 38],
          [SPEC_X + 9, CY - 38],
          [SPEC_X + 4, CY],
          [SPEC_X + 9, CY + 38],
          [SPEC_X - 9, CY + 38],
          [SPEC_X - 4, CY],
        ],
      });
      words.push({ text: "Diverging lens", cls: "qf-small", x: SPEC_X, y: 46, anchor: "middle" });
    } else {
      // Converging (convex) lens
      marks.push({
        name: "converging spectacle lens",
        tag: "polygon",
        cls: "qf-box",
        pts: [
          [SPEC_X, CY - 38],
          [SPEC_X + 10, CY],
          [SPEC_X, CY + 38],
          [SPEC_X - 10, CY],
        ],
      });
      words.push({ text: "Converging lens", cls: "qf-small", x: SPEC_X, y: 46, anchor: "middle" });
    }
  }

  // Two symmetric incoming parallel rays at y = CY ± 20
  for (const sign of [-1, 1] as const) {
    const yIn = CY + sign * 20;
    const tag = sign < 0 ? "upper" : "lower";
    if (corrected) {
      // Parallel to spectacle lens -> slightly diverged (myopia) or converged (hyperopia) -> eye lens -> retina
      const yAtEye = b.condition === "myopia" ? CY + sign * 26 : CY + sign * 14;
      marks.push({
        name: `${tag} incoming ray`,
        tag: "line",
        cls: "qf-data",
        pts: [
          [24, yIn],
          [SPEC_X, yIn],
        ],
        head: "end",
      });
      marks.push({
        name: `${tag} corrected ray`,
        tag: "polyline",
        cls: "qf-data",
        pts: [
          [SPEC_X, yIn],
          [LENS_X, yAtEye],
          [RETINA_X, CY],
        ],
      });
    } else {
      marks.push({
        name: `${tag} incoming ray`,
        tag: "line",
        cls: "qf-data",
        pts: [
          [24, yIn],
          [LENS_X, yIn],
        ],
        head: "end",
      });
      if (focusX <= RETINA_X) {
        // Focuses on or in front of retina
        marks.push({
          name: `${tag} refracted ray`,
          tag: "line",
          cls: "qf-data",
          pts: [
            [LENS_X, yIn],
            [focusX, CY],
          ],
        });
      } else {
        // Hyperopia: solid ray to retina wall, dashed virtual continuation behind retina to focusX
        const frac = (RETINA_X - LENS_X) / (focusX - LENS_X);
        const yWall = yIn + (CY - yIn) * frac;
        marks.push({
          name: `${tag} refracted ray`,
          tag: "line",
          cls: "qf-data",
          pts: [
            [LENS_X, yIn],
            [RETINA_X, yWall],
          ],
        });
        marks.push({
          name: `${tag} behind-retina extension`,
          tag: "path",
          cls: "qf-data2",
          pts: dashes([RETINA_X, yWall], [focusX, CY], 5, 4),
        });
      }
    }
  }

  // Focal dot
  marks.push({ name: "focal point", tag: "circle", cls: "qf-dot", pts: [[focusX, CY]], r: 4 });

  // Labels
  words.push({ text: "Retina", cls: "qf-small", x: RETINA_X + 10, y: CY - 34, anchor: "start" });
  const title =
    b.condition === "normal"
      ? "Normal eye: on retina"
      : b.condition === "myopia"
        ? corrected
          ? "Myopia + diverging lens"
          : "Myopia: before retina"
        : corrected
          ? "Hyperopia + converging lens"
          : "Hyperopia: behind retina";
  words.push({ text: title, cls: "qf-small", x: 180, y: 200, anchor: "middle" });

  return { marks, words };
}

export const eyeOptics: FigureKind<EyeOpticsBrief> = {
  kind: "eye-optics",
  name: "an eye optics ray diagram",
  guide: `  eye-optics:
    {"kind":"eye-optics","condition":"myopia","corrected":false}
    Eye cross-section ray diagram: condition "normal", "myopia" (focus in front of retina) or "hyperopia" (focus behind retina), plus optional corrected: true (adds diverging or converging lens).`,
  read(raw) {
    const b = raw as Partial<EyeOpticsBrief>;
    if (b.condition !== "normal" && b.condition !== "myopia" && b.condition !== "hyperopia")
      return { problem: "condition must be normal, myopia or hyperopia" };
    return {
      brief: {
        kind: "eye-optics",
        condition: b.condition,
        corrected: b.condition !== "normal" && !!b.corrected,
      },
    };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const corr = b.condition !== "normal" && !!b.corrected;
    return {
      svg: svgOf(H, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt:
        b.condition === "normal"
          ? "A normal eye ray diagram showing parallel light rays refracted by the lens to focus precisely on the retina."
          : b.condition === "myopia"
            ? corr
              ? "Myopia corrected by a diverging spectacle lens so parallel light rays focus on the retina."
              : "Uncorrected myopia showing parallel light rays focusing in front of the retina."
            : corr
              ? "Hyperopia corrected by a converging spectacle lens so light rays focus on the retina."
              : "Uncorrected hyperopia showing light rays converging toward a focal point behind the retina.",
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    const errs = heldToLayout(marks, words, d, t, "eye optics diagram");
    const fx = eyeFocusX(b.condition, b.corrected);
    if (b.condition === "myopia" && !b.corrected && !(fx < RETINA_X))
      errs.push("Uncorrected myopia must focus strictly in front of the retina");
    if (b.condition === "hyperopia" && !b.corrected && !(fx > RETINA_X))
      errs.push("Uncorrected hyperopia must focus strictly behind the retina");
    if ((b.condition === "normal" || b.corrected) && fx !== RETINA_X)
      errs.push("Normal or corrected eye must focus strictly on the retina");
    return errs;
  },
  samples: [
    {
      subject: "biology",
      question:
        "The ray diagram shows an uncorrected eye defect. Identify the defect and state the type of spectacle lens required to correct it.",
      brief: { kind: "eye-optics", condition: "myopia", corrected: false },
    },
    {
      subject: "biology",
      question:
        "Explain how the diverging lens in the diagram restores sharp distance vision for a short-sighted (myopic) person.",
      brief: { kind: "eye-optics", condition: "myopia", corrected: true },
    },
  ],
  random(rng) {
    const conds: EyeCondition[] = ["normal", "myopia", "hyperopia"];
    const c = conds[Math.floor(rng() * conds.length)];
    return { kind: "eye-optics", condition: c, corrected: c !== "normal" && rng() < 0.5 };
  },
};
