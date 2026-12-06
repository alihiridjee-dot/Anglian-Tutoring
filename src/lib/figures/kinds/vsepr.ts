/**
 * A VSEPR 3D molecular shape diagram: from the number of bonding pairs and lone
 * pairs around a central atom, code looks up the exact electron-pair geometry,
 * bond angle, wedge/dash 3D projections, and lone-pair lobes. An impossible
 * combination or wrong bond angle can never be drawn.
 */
import type { Pt } from "../figureCheck";
import { num, svgOf, text } from "../figureSvg";
import type { FigureKind } from "./kind";
import { dashes, heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type VseprSpec = {
  shape: string;
  angle: string;
  /** Outer bond vectors [dx, dy, style] from centre (in SVG units). */
  bonds: [number, number, "plane" | "wedge" | "dash"][];
  /** Lone pair directions [dx, dy] from centre (unit-ish directions). */
  lones: [number, number][];
  /** Pair of bond indexes for drawing the bond-angle arc + label. */
  anglePair: [number, number];
};

/** Exact UK A-level VSEPR geometry table keyed by "bondingPairs:lonePairs". */
export const VSEPR_TABLE: Record<string, VseprSpec> = {
  "2:0": {
    shape: "Linear",
    angle: "180°",
    bonds: [
      [-82, 0, "plane"],
      [82, 0, "plane"],
    ],
    lones: [],
    anglePair: [0, 1],
  },
  "3:0": {
    shape: "Trigonal planar",
    angle: "120°",
    bonds: [
      [0, -74, "plane"],
      [-64, 38, "plane"],
      [64, 38, "plane"],
    ],
    lones: [],
    anglePair: [0, 2],
  },
  "2:1": {
    shape: "Bent (non-linear)",
    angle: "118°",
    bonds: [
      [-64, 38, "plane"],
      [64, 38, "plane"],
    ],
    lones: [[0, -1]],
    anglePair: [0, 1],
  },
  "4:0": {
    shape: "Tetrahedral",
    angle: "109.5°",
    bonds: [
      [0, -76, "plane"],
      [-68, 34, "plane"],
      [58, 48, "wedge"],
      [66, -12, "dash"],
    ],
    lones: [],
    anglePair: [0, 1],
  },
  "3:1": {
    shape: "Trigonal pyramidal",
    angle: "107°",
    bonds: [
      [-66, 36, "plane"],
      [56, 48, "wedge"],
      [64, 6, "dash"],
    ],
    lones: [[0, -1]],
    anglePair: [0, 1],
  },
  "2:2": {
    shape: "Bent (non-linear)",
    angle: "104.5°",
    bonds: [
      [-58, 48, "plane"],
      [58, 48, "plane"],
    ],
    lones: [
      [-0.72, -0.7],
      [0.72, -0.7],
    ],
    anglePair: [0, 1],
  },
  "5:0": {
    shape: "Trigonal bipyramidal",
    angle: "90° / 120°",
    bonds: [
      [0, -78, "plane"],
      [0, 78, "plane"],
      [-74, 0, "plane"],
      [58, 28, "wedge"],
      [58, -28, "dash"],
    ],
    lones: [],
    anglePair: [0, 2],
  },
  "6:0": {
    shape: "Octahedral",
    angle: "90°",
    bonds: [
      [0, -78, "plane"],
      [0, 78, "plane"],
      [-64, 26, "wedge"],
      [64, 26, "wedge"],
      [-58, -26, "dash"],
      [58, -26, "dash"],
    ],
    lones: [],
    anglePair: [0, 3],
  },
};

export type VseprBrief = {
  kind: "vsepr";
  central: string;
  outer: string;
  bondingPairs: number;
  lonePairs: number;
  showAngle: boolean;
  showShape: boolean;
  charge?: string;
};

const H = 260;
const CX = 180;
const CY = 128;
const ATOM_GAP = 16;

function layout(b: VseprBrief): { marks: Mark[]; words: Word[]; spec: VseprSpec } {
  const spec = VSEPR_TABLE[`${b.bondingPairs}:${b.lonePairs}`]!;
  const marks: Mark[] = [];
  const words: Word[] = [];

  // Central atom symbol
  words.push({ text: b.central, cls: "qf-strong", x: CX, y: CY + 5.5, anchor: "middle" });

  // Outer atoms + bonds (plane, solid 3D wedge, or dashed hash)
  spec.bonds.forEach(([dx, dy, style], i) => {
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const start: Pt = [CX + ux * ATOM_GAP, CY + uy * ATOM_GAP];
    const end: Pt = [CX + ux * (len - ATOM_GAP), CY + uy * (len - ATOM_GAP)];
    if (style === "plane") {
      marks.push({ name: `bond ${i + 1}`, tag: "line", cls: "qf-line", pts: [start, end] });
    } else if (style === "wedge") {
      const px = -uy * 5.5;
      const py = ux * 5.5;
      marks.push({
        name: `wedge bond ${i + 1}`,
        tag: "polygon",
        cls: "qf-ink",
        pts: [start, [end[0] + px, end[1] + py], [end[0] - px, end[1] - py]],
      });
    } else {
      // Hash bond: 5 parallel ticks widening toward outer atom
      const px = -uy;
      const py = ux;
      const segs: Pt[] = [];
      for (let k = 1; k <= 5; k++) {
        const f = k / 6;
        const w = 2 + f * 4.5;
        const mx = start[0] + (end[0] - start[0]) * f;
        const my = start[1] + (end[1] - start[1]) * f;
        segs.push([mx + px * w, my + py * w], [mx - px * w, my - py * w]);
      }
      marks.push({ name: `dashed bond ${i + 1}`, tag: "path", cls: "qf-line", pts: segs });
    }
    words.push({
      text: b.outer,
      cls: "qf-strong",
      x: CX + dx,
      y: CY + dy + 5.5,
      anchor: "middle",
    });
  });

  // Lone pairs: two filled dots positioned cleanly at 32 units from central atom
  spec.lones.forEach(([ux, uy], i) => {
    const px = -uy * 5.5;
    const py = ux * 5.5;
    const bx = CX + ux * 30;
    const by = CY + uy * 30;
    marks.push({
      name: `lone pair ${i + 1} electron 1`,
      tag: "circle",
      cls: "qf-dot",
      pts: [[bx + px, by + py]],
      r: 2.6,
    });
    marks.push({
      name: `lone pair ${i + 1} electron 2`,
      tag: "circle",
      cls: "qf-dot",
      pts: [[bx - px, by - py]],
      r: 2.6,
    });
  });

  // Bond angle callout cleanly placed in bottom-right / bottom-left corner clear of all bonds
  if (b.showAngle) {
    const [ia, ib] = spec.anglePair;
    const [ax, ay] = spec.bonds[ia];
    const [bx, by] = spec.bonds[ib];
    const a1 = Math.atan2(ay, ax);
    const a2 = Math.atan2(by, bx);
    let diff = a2 - a1;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    const arcR = 26;
    const arcPts: Pt[] = Array.from({ length: 11 }, (_, k) => {
      const ang = a1 + (diff * k) / 10;
      return [CX + arcR * Math.cos(ang), CY + arcR * Math.sin(ang)];
    });
    marks.push({ name: "bond angle arc", tag: "polyline", cls: "qf-data", pts: arcPts });
    words.push({
      text: spec.angle,
      cls: "qf-strong",
      x: 344,
      y: 28,
      anchor: "end",
      name: "bond angle",
    });
  }

  // Optional ion charge brackets
  if (b.charge) {
    marks.push({
      name: "left ion bracket",
      tag: "polyline",
      cls: "qf-line",
      pts: [
        [68, 36],
        [56, 36],
        [56, 212],
        [68, 212],
      ],
    });
    marks.push({
      name: "right ion bracket",
      tag: "polyline",
      cls: "qf-line",
      pts: [
        [292, 36],
        [304, 36],
        [304, 212],
        [292, 212],
      ],
    });
    words.push({ text: b.charge, cls: "qf-strong", x: 312, y: 46, anchor: "start" });
  }

  if (b.showShape) {
    words.push({
      text: spec.shape,
      cls: "qf-text",
      x: CX,
      y: H - 14,
      anchor: "middle",
      name: "shape name",
    });
  }

  // Dashed guide line under linear shape only if needed? No — keep crisp and pure.
  void dashes;
  return { marks, words, spec };
}

const isAtom = (v: unknown): v is string => typeof v === "string" && /^[A-Z][a-z]?$/.test(v.trim());

export const vsepr: FigureKind<VseprBrief> = {
  kind: "vsepr",
  name: "a VSEPR 3D molecular shape",
  guide:
    'central and outer element symbols (e.g. "N", "H"), bondingPairs (2–6) and lonePairs (0–2) matching a valid VSEPR shape (2:0, 3:0, 2:1, 4:0, 3:1, 2:2, 5:0, 6:0), showAngle: boolean, showShape: boolean, optional charge ("+" or "−"). Code derives the exact 3D wedges/dashes and bond angle.',
  read(b, fits) {
    if (!isAtom(b.central) || !isAtom(b.outer))
      return { problem: "central and outer must be valid element symbols" };
    const bp = b.bondingPairs;
    const lp = b.lonePairs;
    if (
      typeof bp !== "number" ||
      typeof lp !== "number" ||
      !Number.isInteger(bp) ||
      !Number.isInteger(lp) ||
      !VSEPR_TABLE[`${bp}:${lp}`]
    )
      return { problem: `unsupported VSEPR pair count ${String(bp)}:${String(lp)}` };
    if (typeof b.showAngle !== "boolean" || typeof b.showShape !== "boolean")
      return { problem: "showAngle and showShape must be booleans" };
    let charge: string | undefined;
    if (b.charge !== undefined) {
      if (typeof b.charge !== "string" || !/^[1-3]?[+−-]$/.test(b.charge.trim()))
        return { problem: 'charge must look like "+", "−", "2+" or "2−"' };
      charge = b.charge.trim().replace("-", "−");
    }
    const brief: VseprBrief = {
      kind: "vsepr",
      central: b.central.trim(),
      outer: b.outer.trim(),
      bondingPairs: bp,
      lonePairs: lp,
      showAngle: b.showAngle,
      showShape: b.showShape,
      ...(charge ? { charge } : {}),
    };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const { marks, words, spec } = layout(b);
    const body = [...marks.map(markSvg), ...words.map(wordSvg)];
    const loneNote = b.lonePairs
      ? ` and ${b.lonePairs} lone ${b.lonePairs === 1 ? "pair" : "pairs"}`
      : "";
    const angleNote = b.showAngle ? ` with bond angle ${spec.angle}` : "";
    const shapeNote = b.showShape ? ` (${spec.shape})` : "";
    return {
      svg: svgOf(H, body),
      alt: `A 3D VSEPR diagram with central ${b.central} bonded to ${b.bondingPairs} ${b.outer} atoms${loneNote}${angleNote}${shapeNote}.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    return heldToLayout(marks, words, d, t, "VSEPR diagram");
  },
  samples: [
    {
      subject: "chemistry",
      question: "Explain why ammonia (NH₃) has a bond angle of 107° rather than methane's 109.5°.",
      brief: {
        kind: "vsepr",
        central: "N",
        outer: "H",
        bondingPairs: 3,
        lonePairs: 1,
        showAngle: true,
        showShape: true,
      },
    },
    {
      subject: "chemistry",
      question: "Name the shape and state the bond angle of the ammonium ion (NH₄⁺).",
      brief: {
        kind: "vsepr",
        central: "N",
        outer: "H",
        bondingPairs: 4,
        lonePairs: 0,
        showAngle: false,
        showShape: false,
        charge: "+",
      },
    },
    {
      subject: "chemistry",
      question: "State the shape and bond angle of sulfur hexafluoride (SF₆).",
      brief: {
        kind: "vsepr",
        central: "S",
        outer: "F",
        bondingPairs: 6,
        lonePairs: 0,
        showAngle: true,
        showShape: true,
      },
    },
  ],
  random(r) {
    const cases: [string, string, number, number, string?][] = [
      ["Be", "Cl", 2, 0],
      ["B", "F", 3, 0],
      ["S", "O", 2, 1],
      ["C", "H", 4, 0],
      ["N", "H", 3, 1],
      ["O", "H", 2, 2],
      ["P", "Cl", 5, 0],
      ["S", "F", 6, 0],
      ["N", "H", 4, 0, "+"],
    ];
    const [central, outer, bondingPairs, lonePairs, charge] = cases[Math.floor(r() * cases.length)];
    return {
      kind: "vsepr",
      central,
      outer,
      bondingPairs,
      lonePairs,
      showAngle: r() < 0.7,
      showShape: r() < 0.7,
      ...(charge ? { charge } : {}),
    };
  },
};

void num;
void text;
