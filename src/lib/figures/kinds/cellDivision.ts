/**
 * A cell-division DNA-mass graph enforcing exact S-phase doubling (2C → 4C)
 * and exact halving at mitosis (4C → 2C) or meiosis I & II (4C → 2C → C).
 * Replaces AI-sketched cell-cycle graphs with mathematically invariant traces.
 */
import type { Pt } from "../figureCheck";
import { label, svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { dashes, heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type CellDivisionBrief = {
  kind: "cell-division";
  mode: "mitosis" | "meiosis";
  /** Diploid G1 DNA mass in arbitrary units / pg (default 2, giving 2 → 4 → 2 or 2 → 4 → 2 → 1). */
  baselineMass?: number;
};

/** Exact DNA-content profile vertices (normalised time 0–1, DNA mass). */
export function dnaMassProfile(mode: "mitosis" | "meiosis", base = 2): [number, number][] {
  if (mode === "mitosis") {
    return [
      [0.0, base],
      [0.22, base], // end G1
      [0.46, base * 2], // end S (exact 2× doubling)
      [0.68, base * 2], // end G2
      [0.74, base], // cytokinesis (exact ½× halving)
      [1.0, base], // new G1
    ];
  }
  return [
    [0.0, base],
    [0.16, base], // end G1
    [0.36, base * 2], // end S (exact 2× doubling)
    [0.54, base * 2], // end G2
    [0.6, base], // Meiosis I (homologous pairs separate)
    [0.76, base], // brief interkinesis
    [0.82, base * 0.5], // Meiosis II (sister chromatids separate)
    [1.0, base * 0.5], // haploid gametes
  ];
}

const H = 240;
const X0 = 56;
const X1 = 338;
const Y_TOP = 26;
const Y_BOT = 186;

function layout(b: CellDivisionBrief): { marks: Mark[]; words: Word[] } {
  const base = b.baselineMass ?? 2;
  const yMax = base * 2.3;
  const gx = (t: number) => X0 + t * (X1 - X0);
  const gy = (m: number) => Y_BOT - (m / yMax) * (Y_BOT - Y_TOP);

  const marks: Mark[] = [];
  const words: Word[] = [];

  // Axes
  marks.push({
    name: "DNA axis",
    tag: "line",
    cls: "qf-line",
    pts: [
      [X0, Y_TOP],
      [X0, Y_BOT],
    ],
  });
  marks.push({
    name: "time axis",
    tag: "line",
    cls: "qf-line",
    pts: [
      [X0, Y_BOT],
      [X1, Y_BOT],
    ],
  });

  // Y ticks strictly at 0, ½ base (meiosis), base, 2×base
  const yTicks = b.mode === "meiosis" ? [0, base * 0.5, base, base * 2] : [0, base, base * 2];
  for (const v of yTicks) {
    const y = gy(v);
    if (v > 0) {
      marks.push({
        name: `level ${v}`,
        tag: "path",
        cls: "qf-thin",
        pts: dashes([X0, y], [X1, y], 4, 6),
      });
    }
    words.push({ text: label(v), cls: "qf-small", x: X0 - 8, y: y + 4.5, anchor: "end" });
  }

  // Stage dividers & labels
  const stages =
    b.mode === "mitosis"
      ? [
          { t0: 0, t1: 0.22, name: "G₁" },
          { t0: 0.22, t1: 0.46, name: "S" },
          { t0: 0.46, t1: 0.68, name: "G₂" },
          { t0: 0.68, t1: 1.0, name: "Mitosis" },
        ]
      : [
          { t0: 0, t1: 0.16, name: "G₁" },
          { t0: 0.16, t1: 0.36, name: "S" },
          { t0: 0.36, t1: 0.54, name: "G₂" },
          { t0: 0.54, t1: 0.76, name: "M I" },
          { t0: 0.76, t1: 1.0, name: "M II" },
        ];

  for (const st of stages) {
    if (st.t0 > 0) {
      const x = gx(st.t0);
      marks.push({
        name: `divider before ${st.name}`,
        tag: "path",
        cls: "qf-thin",
        pts: dashes([x, Y_TOP], [x, Y_BOT], 5, 5),
      });
    }
    words.push({
      text: st.name,
      cls: "qf-small",
      x: gx((st.t0 + st.t1) / 2),
      y: Y_BOT + 18,
      anchor: "middle",
    });
  }

  // Exact DNA curve
  const pts: Pt[] = dnaMassProfile(b.mode, base).map(([t, m]) => [gx(t), gy(m)]);
  marks.push({ name: "DNA mass trace", tag: "polyline", cls: "qf-data", pts });

  // Axis titles
  words.push({ text: "DNA mass / a.u.", cls: "qf-small", x: 10, y: 15, anchor: "start" });
  words.push({
    text: "Cell cycle stage",
    cls: "qf-text",
    x: (X0 + X1) / 2,
    y: 228,
    anchor: "middle",
  });

  return { marks, words };
}

export const cellDivision: FigureKind<CellDivisionBrief> = {
  kind: "cell-division",
  name: "a cell-division DNA mass graph",
  guide: `  cell-division:
    {"kind":"cell-division","mode":"meiosis","baselineMass":2}
    Exact DNA mass vs cell-cycle stage graph: mode "mitosis" (2C → 4C → 2C) or "meiosis" (2C → 4C → 2C → C). baselineMass defaults to 2 (range 1–20).`,
  read(raw) {
    const b = raw as Partial<CellDivisionBrief>;
    if (b.mode !== "mitosis" && b.mode !== "meiosis")
      return { problem: "mode must be mitosis or meiosis" };
    const base = b.baselineMass ?? 2;
    if (typeof base !== "number" || !Number.isFinite(base) || base < 1 || base > 20)
      return { problem: "baselineMass must be between 1 and 20" };
    return { brief: { kind: "cell-division", mode: b.mode, baselineMass: base } };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const base = b.baselineMass ?? 2;
    return {
      svg: svgOf(H, [...marks.map(markSvg), ...words.map(wordSvg)]),
      alt:
        b.mode === "mitosis"
          ? `A cell-cycle DNA mass graph for mitosis: starts at ${base}, doubles to ${base * 2} during S phase, and returns to ${base} after cytokinesis.`
          : `A cell-cycle DNA mass graph for meiosis: starts at ${base}, doubles to ${base * 2} during S phase, halves to ${base} in meiosis I, and halves again to ${base * 0.5} in meiosis II.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    return heldToLayout(marks, words, d, t, "cell division DNA graph");
  },
  samples: [
    {
      subject: "biology",
      question:
        "The graph shows the mass of DNA per cell during meiosis. Explain why the DNA mass falls twice during M I and M II.",
      brief: { kind: "cell-division", mode: "meiosis", baselineMass: 6 },
    },
    {
      subject: "biology",
      question:
        "State what happens to the DNA during the stage labelled S on the mitotic cell cycle graph.",
      brief: { kind: "cell-division", mode: "mitosis", baselineMass: 2 },
    },
  ],
  random(rng) {
    const modes: ("mitosis" | "meiosis")[] = ["mitosis", "meiosis"];
    const bases = [2, 4, 6, 8, 10];
    return {
      kind: "cell-division",
      mode: modes[Math.floor(rng() * modes.length)],
      baselineMass: bases[Math.floor(rng() * bases.length)],
    };
  },
};
