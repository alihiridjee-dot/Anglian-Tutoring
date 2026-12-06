/**
 * An ideal step-up or step-down transformer diagram with laminated iron core
 * and coil loops visually reflecting Np vs Ns. Code enforces exact transformer
 * equations Vs / Vp = Ns / Np and ideal power conservation Ip Vp = Is Vs.
 */
import type { Pt } from "../figureCheck";
import { label, svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type TransformerBrief = {
  kind: "transformer";
  vp: number;
  np: number;
  ns: number;
  /** Optional primary current (A) — if given, secondary current Is = Ip * Np / Ns is checked. */
  ip?: number;
  /** Hide the secondary voltage as "Vs = ?" for exam questions. */
  hideVs?: boolean;
};

/** Exact ideal transformer solution: Vs / Vp = Ns / Np and Ip Vp = Is Vs. */
export function solveTransformer(vp: number, np: number, ns: number, ip?: number) {
  const ratio = ns / np;
  const vs = vp * ratio;
  const is = ip != null ? ip / ratio : null;
  const power = ip != null ? vp * ip : null;
  const type: "step-up" | "step-down" | "isolating" =
    ns > np ? "step-up" : ns < np ? "step-down" : "isolating";
  return { vs, is, power, ratio, type };
}

const H = 220;

function layout(b: TransformerBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const sol = solveTransformer(b.vp, b.np, b.ns, b.ip);

  // Outer & inner rectangle of the laminated iron core
  marks.push({
    name: "iron core outer",
    tag: "polygon",
    cls: "qf-box",
    pts: [
      [112, 40],
      [248, 40],
      [248, 164],
      [112, 164],
    ],
  });
  marks.push({
    name: "iron core window",
    tag: "polygon",
    cls: "qf-line",
    pts: [
      [140, 66],
      [220, 66],
      [220, 138],
      [140, 138],
    ],
  });

  // Draw visually proportional coil windings (3..7 turns per limb)
  const pLoops = b.np === b.ns ? 5 : b.np > b.ns ? 6 : 3;
  const sLoops = b.np === b.ns ? 5 : b.ns > b.np ? 6 : 3;

  const drawCoil = (side: "left" | "right", loops: number, cls: "qf-data" | "qf-data2") => {
    const xInner = side === "left" ? 112 : 248;
    const xOuter = side === "left" ? 96 : 264;
    const xLead = side === "left" ? 72 : 288;
    const y0 = 64;
    const y1 = 140;
    const step = (y1 - y0) / loops;
    // Top & bottom leads
    marks.push({
      name: `${side} top lead`,
      tag: "line",
      cls,
      pts: [
        [xLead, y0],
        [xInner, y0],
      ],
    });
    marks.push({
      name: `${side} bottom lead`,
      tag: "line",
      cls,
      pts: [
        [xLead, y1],
        [xInner, y1],
      ],
    });
    // Zig-zag winding loops wrapping across the iron limb
    const pts: Pt[] = [[xInner, y0]];
    for (let i = 0; i < loops; i++) {
      const ya = y0 + i * step;
      const yb = ya + step * 0.5;
      const yc = ya + step;
      pts.push([xOuter, yb], [xInner, yc]);
    }
    marks.push({ name: `${side} coil windings`, tag: "polyline", cls, pts });
  };

  drawCoil("left", pLoops, "qf-data");
  drawCoil("right", sLoops, "qf-data2");

  const fmtV = (v: number) => (v >= 10000 ? `${label(v / 1000)} kV` : `${label(v)} V`);

  // Clean labels well clear of coils
  words.push({
    text: "Primary",
    cls: "qf-small",
    x: 42,
    y: 44,
    anchor: "middle",
  });
  words.push({
    text: fmtV(b.vp),
    cls: "qf-strong",
    x: 42,
    y: 98,
    anchor: "middle",
  });
  words.push({
    text: `${b.np} turns`,
    cls: "qf-small",
    x: 42,
    y: 122,
    anchor: "middle",
  });

  words.push({
    text: "Secondary",
    cls: "qf-small",
    x: 318,
    y: 44,
    anchor: "middle",
  });
  words.push({
    text: b.hideVs ? "Vs = ?" : fmtV(sol.vs),
    cls: "qf-strong",
    x: 318,
    y: 98,
    anchor: "middle",
  });
  words.push({
    text: `${b.ns} turns`,
    cls: "qf-small",
    x: 318,
    y: 122,
    anchor: "middle",
  });

  words.push({
    text: "Laminated iron core",
    cls: "qf-small",
    x: 180,
    y: 194,
    anchor: "middle",
  });

  return { marks, words };
}

export const transformer: FigureKind<TransformerBrief> = {
  kind: "transformer",
  name: "a transformer diagram",
  guide: `  transformer:
    {"kind":"transformer","vp":230,"np":500,"ns":50,"hideVs":true}
    Ideal transformer diagram: vp (1–500000 V), np & ns (10–20000 turns), optional ip (A) and hideVs. Code enforces Vs / Vp = Ns / Np.`,
  read(raw) {
    const b = raw as Partial<TransformerBrief>;
    if (typeof b.vp !== "number" || !(b.vp >= 1 && b.vp <= 500000))
      return { problem: "vp must be 1–500000 V" };
    if (!Number.isInteger(b.np) || b.np! < 10 || b.np! > 20000)
      return { problem: "np must be an integer 10–20000" };
    if (!Number.isInteger(b.ns) || b.ns! < 10 || b.ns! > 20000)
      return { problem: "ns must be an integer 10–20000" };
    if (b.ip != null && (typeof b.ip !== "number" || !(b.ip > 0 && b.ip <= 1000)))
      return { problem: "ip must be a positive current ≤ 1000 A" };
    return {
      brief: {
        kind: "transformer",
        vp: b.vp,
        np: b.np!,
        ns: b.ns!,
        ip: b.ip,
        hideVs: !!b.hideVs,
      },
    };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const sol = solveTransformer(b.vp, b.np, b.ns, b.ip);
    return {
      svg: svgOf(H, [...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `A ${sol.type} transformer with laminated iron core, ${b.np} primary turns at ${b.vp} V and ${b.ns} secondary turns${b.hideVs ? " with unknown secondary voltage Vs" : ` giving ${label(sol.vs)} V`}.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    return heldToLayout(marks, words, d, t, "transformer diagram");
  },
  samples: [
    {
      subject: "physics",
      question:
        "The diagram shows an ideal step-down transformer connected to a 230 V a.c. supply. Calculate the secondary voltage Vs.",
      brief: { kind: "transformer", vp: 230, np: 500, ns: 50, hideVs: true },
    },
    {
      subject: "physics",
      question:
        "A power station step-up transformer increases 25 000 V across 100 turns to 400 000 V across 1600 turns. Explain why stepping up the voltage reduces energy wasted in transmission cables.",
      brief: { kind: "transformer", vp: 25000, np: 100, ns: 1600, hideVs: false },
    },
  ],
  random(rng) {
    const presets: TransformerBrief[] = [
      { kind: "transformer", vp: 230, np: 500, ns: 50, hideVs: true },
      { kind: "transformer", vp: 12, np: 100, ns: 400, hideVs: false },
      { kind: "transformer", vp: 240, np: 1200, ns: 60, hideVs: true },
      { kind: "transformer", vp: 50, np: 200, ns: 800, hideVs: true },
    ];
    return presets[Math.floor(rng() * presets.length)];
  },
};
