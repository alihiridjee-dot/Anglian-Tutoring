/**
 * An atomic energy-level diagram: 2 to 5 horizontal energy levels plotted at
 * vertical positions strictly proportional to their energy in eV, with 1 to 3
 * vertical transition arrows (downward = emission, upward = absorption). Code
 * computes exact transition energies ΔE and photon wavelengths λ = hc/ΔE so no
 * level spacing or photon arrow can ever be drawn out of scale.
 */
import { ARROW_DEFS } from "../figure";
import { label, num, svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type EnergyLevel = {
  label: string;
  energyEv: number;
};

export type EnergyTransition = {
  /** Index into `levels` where the transition starts. */
  from: number;
  /** Index into `levels` where the transition ends. */
  to: number;
  /** Short label beside the arrow, e.g. "A", "λ₁" or "2.55 eV". */
  label: string;
};

export type EnergyLevelsBrief = {
  kind: "energy-levels";
  levels: EnergyLevel[];
  transitions: EnergyTransition[];
};

const H = 280;
const X0 = 84;
const X1 = 266;
const Y_TOP = 32;
const Y_BOT = 248;

/** Exact photon wavelength in nm for a transition of |ΔE| eV: λ = hc / ΔE. */
export function photonWavelengthNm(deltaEv: number): number {
  // h*c / e ≈ 1239.84198 eV·nm
  return 1239.84198 / Math.abs(deltaEv);
}

/** Exact vertical position of an energy value strictly linear between min and max eV. */
export function levelY(energyEv: number, minE: number, maxE: number): number {
  return Y_BOT - ((energyEv - minE) / (maxE - minE)) * (Y_BOT - Y_TOP);
}

function layout(b: EnergyLevelsBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const es = b.levels.map((l) => l.energyEv);
  const minE = Math.min(...es);
  const maxE = Math.max(...es);

  b.levels.forEach((lv, i) => {
    const y = levelY(lv.energyEv, minE, maxE);
    marks.push({
      name: `energy level ${lv.label}`,
      tag: "line",
      cls: "qf-line",
      pts: [
        [X0, y],
        [X1, y],
      ],
    });
    words.push({
      text: lv.label,
      cls: "qf-small",
      x: X0 - 10,
      y: y + 4.5,
      anchor: "end",
      name: `level ${i} label`,
    });
    words.push({
      text: `${label(lv.energyEv)} eV`,
      cls: "qf-small",
      x: X1 + 10,
      y: y + 4.5,
      anchor: "start",
      name: `level ${i} energy`,
    });
  });

  const nT = b.transitions.length;
  b.transitions.forEach((tr, i) => {
    const yFrom = levelY(b.levels[tr.from].energyEv, minE, maxE);
    const yTo = levelY(b.levels[tr.to].energyEv, minE, maxE);
    const x = X0 + ((X1 - X0) * (i + 1)) / (nT + 1);
    const dir = yTo > yFrom ? 1 : -1;
    // Leave 4 units clear of the horizontal level lines at both ends
    marks.push({
      name: `transition ${tr.label}`,
      tag: "line",
      cls: "qf-data",
      pts: [
        [x, yFrom + dir * 4],
        [x, yTo - dir * 5],
      ],
      head: "end",
    });
    words.push({
      text: tr.label,
      cls: "qf-strong",
      x: x + 8,
      y: (yFrom + yTo) / 2 + 5.5,
      anchor: "start",
      name: `transition ${tr.label} label`,
    });
  });

  return { marks, words };
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isText = (v: unknown, max = 10): v is string =>
  typeof v === "string" && v.trim().length > 0 && [...v.trim()].length <= max;

export const energyLevels: FigureKind<EnergyLevelsBrief> = {
  kind: "energy-levels",
  name: "an atomic energy-level diagram",
  guide:
    'levels: 2 to 5 {label (<=8 chars, e.g. "n = 1"), energyEv: number}, spaced clearly in energy; transitions: 1 to 3 {from: level index, to: level index, label (<=8 chars)}. Code spaces every level strictly in proportion to eV.',
  read(b, fits) {
    const rawL = b.levels as { label?: unknown; energyEv?: unknown }[] | null;
    const rawT = b.transitions as { from?: unknown; to?: unknown; label?: unknown }[] | null;
    if (!Array.isArray(rawL) || rawL.length < 2 || rawL.length > 5)
      return { problem: "needs 2 to 5 energy levels" };
    const levels: EnergyLevel[] = [];
    for (const l of rawL) {
      if (!l || !isText(l.label, 8) || !isNum(l.energyEv))
        return { problem: "each level needs a short label (<=8 chars) and numeric energyEv" };
      levels.push({ label: l.label.trim(), energyEv: l.energyEv });
    }
    const es = levels.map((l) => l.energyEv);
    const minE = Math.min(...es);
    const maxE = Math.max(...es);
    if (maxE - minE <= 0) return { problem: "energy levels must span a positive energy range" };
    // Check vertical separation so adjacent energy labels never collide
    const ys = es.map((e) => levelY(e, minE, maxE)).sort((a, c) => a - c);
    for (let i = 1; i < ys.length; i++)
      if (ys[i] - ys[i - 1] < 20)
        return { problem: "two energy levels are too close vertically to label clearly" };

    if (!Array.isArray(rawT) || rawT.length < 1 || rawT.length > 3)
      return { problem: "needs 1 to 3 transitions" };
    const transitions: EnergyTransition[] = [];
    for (const tr of rawT) {
      if (
        !tr ||
        typeof tr.from !== "number" ||
        typeof tr.to !== "number" ||
        !Number.isInteger(tr.from) ||
        !Number.isInteger(tr.to) ||
        tr.from < 0 ||
        tr.from >= levels.length ||
        tr.to < 0 ||
        tr.to >= levels.length ||
        tr.from === tr.to ||
        !isText(tr.label, 8)
      )
        return {
          problem: "each transition needs distinct valid level indexes and a label (<=8 chars)",
        };
      transitions.push({ from: tr.from, to: tr.to, label: tr.label.trim() });
    }
    const brief: EnergyLevelsBrief = { kind: "energy-levels", levels, transitions };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const body = [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)];
    const lvlDesc = b.levels.map((l) => `${l.label} (${label(l.energyEv)} eV)`).join(", ");
    const trDesc = b.transitions
      .map((tr) => {
        const kind = b.levels[tr.to].energyEv < b.levels[tr.from].energyEv ? "down" : "up";
        return `${tr.label} ${kind} from ${b.levels[tr.from].label} to ${b.levels[tr.to].label}`;
      })
      .join("; ");
    return {
      svg: svgOf(H, body),
      alt: `An atomic energy-level diagram drawn to scale with levels ${lvlDesc}, and transitions ${trDesc}.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    return heldToLayout(marks, words, d, t, "energy-level diagram");
  },
  samples: [
    {
      subject: "physics",
      question:
        "The diagram shows four energy levels of an atom, drawn to scale. Calculate the frequency of the photon emitted in transition A.",
      brief: {
        kind: "energy-levels",
        levels: [
          { label: "n = 1", energyEv: -13.6 },
          { label: "n = 2", energyEv: -3.4 },
          { label: "n = 3", energyEv: -1.5 },
          { label: "n = ∞", energyEv: 0 },
        ],
        transitions: [
          { from: 2, to: 1, label: "A" },
          { from: 1, to: 0, label: "B" },
        ],
      },
    },
    {
      subject: "physics",
      question:
        "An electron absorbs a photon and moves from the ground state to n = 3 (transition X). Calculate the wavelength of the absorbed photon.",
      brief: {
        kind: "energy-levels",
        levels: [
          { label: "n = 1", energyEv: -10.4 },
          { label: "n = 2", energyEv: -5.5 },
          { label: "n = 3", energyEv: -3.7 },
          { label: "n = 4", energyEv: -1.6 },
        ],
        transitions: [{ from: 0, to: 2, label: "X" }],
      },
    },
  ],
  random(r) {
    const g = -(10 + Math.floor(r() * 5));
    const e2 = Number((g * (0.4 + r() * 0.25)).toFixed(1));
    const e3 = Number((e2 * (0.35 + r() * 0.25)).toFixed(1));
    const levels = [
      { label: "n = 1", energyEv: g },
      { label: "n = 2", energyEv: e2 },
      { label: "n = 3", energyEv: e3 },
      ...(r() < 0.6 ? [{ label: "n = ∞", energyEv: 0 }] : []),
    ];
    const two = r() < 0.5;
    const transitions = two
      ? [
          { from: 2, to: 1, label: "A" },
          { from: 1, to: 0, label: "B" },
        ]
      : [{ from: 2, to: 0, label: "A" }];
    return { kind: "energy-levels", levels, transitions };
  },
};

void num;
