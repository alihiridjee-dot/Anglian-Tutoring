/**
 * An N–Z nuclear decay chain chart drawn to scale: plots parent and daughter
 * nuclides strictly from their proton number Z (x-axis) and neutron number N
 * (y-axis), enforcing exact conservation for alpha (ΔZ = -2, ΔN = -2),
 * beta-minus (ΔZ = +1, ΔN = -1) and beta-plus (ΔZ = -1, ΔN = +1) emissions.
 */
import { ARROW_DEFS, TEXT_SIZE, textWidth } from "../figure";
import type { Pt } from "../figureCheck";
import { svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { dashes, heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type DecayStep = "alpha" | "beta-minus" | "beta-plus";

export type NuclearDecayBrief = {
  kind: "nuclear-decay";
  startZ: number;
  startN: number;
  steps: DecayStep[];
};

export type NuclidePoint = {
  z: number;
  n: number;
  a: number;
  symbol: string;
};

const ELEMENTS = [
  "",
  "H",
  "He",
  "Li",
  "Be",
  "B",
  "C",
  "N",
  "O",
  "F",
  "Ne",
  "Na",
  "Mg",
  "Al",
  "Si",
  "P",
  "S",
  "Cl",
  "Ar",
  "K",
  "Ca",
  "Sc",
  "Ti",
  "V",
  "Cr",
  "Mn",
  "Fe",
  "Co",
  "Ni",
  "Cu",
  "Zn",
  "Ga",
  "Ge",
  "As",
  "Se",
  "Br",
  "Kr",
  "Rb",
  "Sr",
  "Y",
  "Zr",
  "Nb",
  "Mo",
  "Tc",
  "Ru",
  "Rh",
  "Pd",
  "Ag",
  "Cd",
  "In",
  "Sn",
  "Sb",
  "Te",
  "I",
  "Xe",
  "Cs",
  "Ba",
  "La",
  "Ce",
  "Pr",
  "Nd",
  "Pm",
  "Sm",
  "Eu",
  "Gd",
  "Tb",
  "Dy",
  "Ho",
  "Er",
  "Tm",
  "Yb",
  "Lu",
  "Hf",
  "Ta",
  "W",
  "Re",
  "Os",
  "Ir",
  "Pt",
  "Au",
  "Hg",
  "Tl",
  "Pb",
  "Bi",
  "Po",
  "At",
  "Rn",
  "Fr",
  "Ra",
  "Ac",
  "Th",
  "Pa",
  "U",
  "Np",
  "Pu",
  "Am",
  "Cm",
];

const DELTA: Record<DecayStep, { dz: number; dn: number; tag: string }> = {
  alpha: { dz: -2, dn: -2, tag: "α" },
  "beta-minus": { dz: 1, dn: -1, tag: "β⁻" },
  "beta-plus": { dz: -1, dn: 1, tag: "β⁺" },
};

/** Exact sequence of nuclides computed strictly from conservation of A and Z. */
export function decayChain(startZ: number, startN: number, steps: DecayStep[]): NuclidePoint[] {
  const out: NuclidePoint[] = [
    { z: startZ, n: startN, a: startZ + startN, symbol: ELEMENTS[startZ] ?? `Z${startZ}` },
  ];
  let z = startZ;
  let n = startN;
  for (const s of steps) {
    z += DELTA[s].dz;
    n += DELTA[s].dn;
    out.push({ z, n, a: z + n, symbol: ELEMENTS[z] ?? `Z${z}` });
  }
  return out;
}

const H = 260;
const X0 = 68;
const X1 = 332;
const Y_TOP = 40;
const Y_BOT = 202;
const SMALL = TEXT_SIZE["qf-small"]!;

function layout(b: NuclearDecayBrief): { marks: Mark[]; words: Word[] } {
  const chain = decayChain(b.startZ, b.startN, b.steps);
  const zs = chain.map((c) => c.z);
  const ns = chain.map((c) => c.n);
  const zMin = Math.min(...zs) - 1;
  const zMax = Math.max(...zs) + 1;
  const nMin = Math.min(...ns) - 1;
  const nMax = Math.max(...ns) + 1;

  const gx = (z: number) => X0 + ((z - zMin) / (zMax - zMin)) * (X1 - X0);
  const gy = (n: number) => Y_BOT - ((n - nMin) / (nMax - nMin)) * (Y_BOT - Y_TOP);

  const marks: Mark[] = [];
  const words: Word[] = [];

  // Axes
  marks.push({
    name: "N axis",
    tag: "line",
    cls: "qf-line",
    pts: [
      [X0, Y_TOP],
      [X0, Y_BOT],
    ],
  });
  marks.push({
    name: "Z axis",
    tag: "line",
    cls: "qf-line",
    pts: [
      [X0, Y_BOT],
      [X1, Y_BOT],
    ],
  });

  // Grid & ticks (keep ticks well spaced)
  const zSpan = zMax - zMin;
  const zStep = zSpan > 8 ? 2 : 1;
  for (let z = zMin; z <= zMax; z += zStep) {
    const x = gx(z);
    if (z > zMin) {
      marks.push({
        name: `grid Z=${z}`,
        tag: "path",
        cls: "qf-thin",
        pts: dashes([x, Y_TOP], [x, Y_BOT], 4, 6),
      });
    }
    words.push({ text: String(z), cls: "qf-small", x, y: Y_BOT + 22, anchor: "middle" });
  }

  const nSpan = nMax - nMin;
  const nStep = nSpan > 6 ? 2 : 1;
  for (let n = nMin; n <= nMax; n += nStep) {
    const y = gy(n);
    if (n > nMin) {
      marks.push({
        name: `grid N=${n}`,
        tag: "path",
        cls: "qf-thin",
        pts: dashes([X0, y], [X1, y], 4, 6),
      });
    }
    words.push({ text: String(n), cls: "qf-small", x: X0 - 12, y: y + 4.5, anchor: "end" });
  }

  // Axis titles
  words.push({
    text: "Proton number, Z",
    cls: "qf-text",
    x: (X0 + X1) / 2,
    y: 248,
    anchor: "middle",
  });
  words.push({ text: "Neutron number, N", cls: "qf-small", x: 10, y: 15, anchor: "start" });

  // Decay arrows & midpoint labels
  for (let i = 0; i < b.steps.length; i++) {
    const from = chain[i];
    const to = chain[i + 1];
    const p1: Pt = [gx(from.z), gy(from.n)];
    const p2: Pt = [gx(to.z), gy(to.n)];
    const dx = p2[0] - p1[0];
    const dy = p2[1] - p1[1];
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const start: Pt = [p1[0] + ux * 8, p1[1] + uy * 8];
    const end: Pt = [p2[0] - ux * 10, p2[1] - uy * 10];
    marks.push({
      name: `step ${i + 1} (${b.steps[i]})`,
      tag: "line",
      cls: b.steps[i] === "alpha" ? "qf-data" : "qf-data2",
      pts: [start, end],
      head: "end",
    });

    // Place step tag perpendicular to midpoint
    const mx = (p1[0] + p2[0]) / 2;
    const my = (p1[1] + p2[1]) / 2;
    const nx = -uy;
    const ny = ux;
    // Pick the normal side pointing up/left so it stays clear of the grid edge
    const sign = ny < 0 ? 1 : -1;
    words.push({
      text: DELTA[b.steps[i]].tag,
      cls: "qf-strong",
      x: Math.max(X0 + 18, Math.min(X1 - 18, mx + sign * nx * 16)),
      y: Math.max(Y_TOP + 16, Math.min(Y_BOT - 12, my + sign * ny * 16 + 5)),
      anchor: "middle",
      name: `decay ${i + 1} label`,
    });
  }

  // Nuclide dots + start/end nuclide tags projected cleanly away from adjacent arrows
  chain.forEach((pt, i) => {
    const cx = gx(pt.z);
    const cy = gy(pt.n);
    marks.push({
      name: `nuclide ${pt.symbol}-${pt.a}`,
      tag: "circle",
      cls: "qf-dot",
      pts: [[cx, cy]],
      r: 4.5,
    });
    if (i === 0 || i === chain.length - 1) {
      const other = i === 0 ? chain[1] : chain[i - 1];
      const awayX = cx - gx(other.z);
      const awayY = cy - gy(other.n);
      const txt = `${pt.symbol}-${pt.a}`;
      const w = textWidth(txt, SMALL);
      let anchor: "start" | "end" = awayX >= 0 ? "start" : "end";
      if (anchor === "start" && cx + 10 + w > 352) anchor = "end";
      if (anchor === "end" && cx - 10 - w < X0 + 4) anchor = "start";
      const lx = anchor === "start" ? cx + 10 : cx - 10;
      const ly = awayY >= 0 ? cy + 16 : cy - 8;
      words.push({
        text: txt,
        cls: "qf-small",
        x: lx,
        y: Math.max(Y_TOP + 10, Math.min(Y_BOT - 8, ly)),
        anchor,
        name: i === 0 ? "parent nuclide" : "final daughter nuclide",
      });
    }
  });

  return { marks, words };
}

export const nuclearDecay: FigureKind<NuclearDecayBrief> = {
  kind: "nuclear-decay",
  name: "an N–Z nuclear decay chart",
  guide: `  nuclear-decay:
    {"kind":"nuclear-decay","startZ":92,"startN":146,"steps":["alpha","beta-minus"]}
    N–Z nuclear decay chart: startZ (4–94), startN (4–150), 1–3 steps of "alpha" (-2,-2), "beta-minus" (+1,-1) or "beta-plus" (-1,+1). Code checks exact nucleon and proton conservation.`,
  read(raw, fits) {
    const b = raw as Partial<NuclearDecayBrief>;
    if (!Number.isInteger(b.startZ) || b.startZ! < 4 || b.startZ! > 94)
      return { problem: "startZ must be a whole number 4–94" };
    if (!Number.isInteger(b.startN) || b.startN! < 4 || b.startN! > 150)
      return { problem: "startN must be a whole number 4–150" };
    if (
      !Array.isArray(b.steps) ||
      b.steps.length < 1 ||
      b.steps.length > 3 ||
      !b.steps.every((s) => s === "alpha" || s === "beta-minus" || s === "beta-plus")
    )
      return { problem: "steps must be 1–3 entries of alpha, beta-minus or beta-plus" };
    const chain = decayChain(b.startZ!, b.startN!, b.steps);
    if (chain.some((p) => p.z < 1 || p.z >= ELEMENTS.length || p.n < 0))
      return { problem: "decay chain leaves valid Z/N bounds" };
    // Reject backtracking onto an identical (Z, N) point
    const seen = new Set(chain.map((p) => `${p.z},${p.n}`));
    if (seen.size !== chain.length) return { problem: "decay chain revisits an existing nuclide" };
    const brief: NuclearDecayBrief = {
      kind: "nuclear-decay",
      startZ: b.startZ!,
      startN: b.startN!,
      steps: b.steps,
    };
    const probs = fits(brief);
    if (probs.length) return { problem: probs[0] };
    return { brief };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const chain = decayChain(b.startZ, b.startN, b.steps);
    const first = chain[0];
    const last = chain[chain.length - 1];
    return {
      svg: svgOf(H, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `An N against Z nuclear decay chart starting at ${first.symbol}-${first.a} (Z=${first.z}, N=${first.n}) and ending at ${last.symbol}-${last.a} (Z=${last.z}, N=${last.n}) via ${b.steps.join(" then ")}.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    return heldToLayout(marks, words, d, t, "nuclear decay chart");
  },
  samples: [
    {
      subject: "physics",
      question:
        "The N–Z graph shows two radioactive decays starting from uranium-238 (Z = 92, N = 146). State the proton number and mass number of the final daughter nucleus.",
      brief: { kind: "nuclear-decay", startZ: 92, startN: 146, steps: ["alpha", "beta-minus"] },
    },
    {
      subject: "physics",
      question:
        "Carbon-11 (Z = 6, N = 5) decays by positron emission (β⁺). Use the N–Z diagram to identify the daughter nucleus.",
      brief: { kind: "nuclear-decay", startZ: 6, startN: 5, steps: ["beta-plus"] },
    },
  ],
  random(rng) {
    const pools: NuclearDecayBrief[] = [
      { kind: "nuclear-decay", startZ: 92, startN: 146, steps: ["alpha", "beta-minus"] },
      { kind: "nuclear-decay", startZ: 88, startN: 138, steps: ["alpha", "alpha"] },
      { kind: "nuclear-decay", startZ: 6, startN: 8, steps: ["beta-minus"] },
      { kind: "nuclear-decay", startZ: 11, startN: 11, steps: ["beta-plus"] },
      { kind: "nuclear-decay", startZ: 90, startN: 144, steps: ["beta-minus", "beta-minus"] },
    ];
    return pools[Math.floor(rng() * pools.length)];
  },
};
