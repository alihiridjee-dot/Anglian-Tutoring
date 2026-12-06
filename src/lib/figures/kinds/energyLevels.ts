/**
 * An atom's energy levels, drawn to scale: each level a horizontal line at a
 * height linear in its energy, the ground state lowest, its name ("n = 1")
 * on the left and its energy in eV on the right (or, in bold, the letter the
 * question asks for). Each transition is an arrow from one level to another,
 * starting and ending on the two lines: down for emission, up for absorption,
 * with its letter beside it. Every level is at or below zero, and the energy
 * rises with n.
 */
import { TEXT_SIZE, textWidth } from "../figure";
import type { Pt } from "../figureCheck";
import { label } from "../figureSvg";
import { isAskedLetter, printsExactly } from "./checked";
import type { FigureKind } from "./kind";
import { canvasHeight } from "./linework";
import { drawParts, partProblems, type Part } from "./parts";

export type EnergyLevel = {
  /** "n = 1" to "n = 6", "n = ∞", or "" for none. */
  name: string;
  /** In eV: at most 0. */
  energy: number;
  /** A letter the question asks for, written in bold instead of the energy. */
  letter?: string;
};

export type EnergyTransition = {
  /** Index into `levels` where the transition starts. */
  from: number;
  /** Index into `levels` where it ends. */
  to: number;
  letter: string;
};

export type EnergyLevelsBrief = {
  kind: "energy-levels";
  /** Ground state first, energy rising. */
  levels: EnergyLevel[];
  transitions: EnergyTransition[];
};

const NAMES = ["n = 1", "n = 2", "n = 3", "n = 4", "n = 5", "n = 6", "n = ∞"] as const;
const X0 = 76;
const X1 = 256;
const TOP = 26;
/** The least gap between two level lines: room for their texts. */
const GAP = 20;
const MAX_H = 400;
const TEXT = TEXT_SIZE["qf-text"]!;

const energyText = (l: EnergyLevel) => l.letter ?? `${label(l.energy)} eV`;
/** The rank a name gives: n, or 7 for ∞; 0 for no name. */
const rankOf = (name: string) => (name === "n = ∞" ? 7 : name ? Number(name.slice(4)) : 0);

/** The canvas and the line for each energy. */
function scale(b: EnergyLevelsBrief) {
  const es = b.levels.map((l) => l.energy);
  const [lo, hi] = [es[0], es[es.length - 1]];
  const least = Math.min(...es.slice(1).map((e, i) => e - es[i]));
  const span = Math.max(150, (GAP * (hi - lo)) / least);
  const H = canvasHeight(TOP + span + 22);
  const yOf = (e: number) => TOP + span - ((e - lo) / (hi - lo)) * span;
  return { H, yOf, span };
}

/** Where a transition's letter goes: halfway across the widest gap the arrow spans. */
function letterY(b: EnergyLevelsBrief, tr: EnergyTransition, yOf: (e: number) => number) {
  const [a, c] = [Math.min(tr.from, tr.to), Math.max(tr.from, tr.to)];
  let best = { gap: -1, y: 0 };
  for (let i = a; i < c; i++) {
    const [y0, y1] = [yOf(b.levels[i].energy), yOf(b.levels[i + 1].energy)];
    if (y0 - y1 > best.gap) best = { gap: y0 - y1, y: (y0 + y1) / 2 };
  }
  return best.y + 6;
}

const arrowX = (b: EnergyLevelsBrief, i: number) =>
  X0 + ((X1 - X0) * (i + 1)) / (b.transitions.length + 1);

function layout(b: EnergyLevelsBrief): { H: number; parts: Part[] } {
  const { H, yOf } = scale(b);
  const parts: Part[] = [];
  b.levels.forEach((l, i) => {
    const y = yOf(l.energy);
    const what = l.name || `level ${i + 1} from the bottom`;
    parts.push({
      what: `${what} line`,
      el: "line",
      cls: "qf-line",
      pts: [
        [X0, y],
        [X1, y],
      ],
    });
    if (l.name)
      parts.push({
        what: `${what} name`,
        el: "text",
        cls: "qf-text",
        pts: [[X0 - 10, y + 5]],
        anchor: "end",
        lines: [l.name],
      });
    parts.push({
      what: `${what} energy`,
      el: "text",
      cls: l.letter ? "qf-strong" : "qf-text",
      pts: [[X1 + 10, y + 5]],
      anchor: "start",
      lines: [energyText(l)],
    });
  });
  b.transitions.forEach((tr, i) => {
    const x = arrowX(b, i);
    parts.push(
      {
        what: `transition ${tr.letter} arrow`,
        el: "line",
        cls: "qf-data",
        pts: [
          [x, yOf(b.levels[tr.from].energy)],
          [x, yOf(b.levels[tr.to].energy)],
        ],
        heads: "end",
      },
      {
        what: `transition ${tr.letter} letter`,
        el: "text",
        cls: "qf-strong",
        pts: [[x + 8, letterY(b, tr, yOf)]],
        anchor: "start",
        lines: [tr.letter],
      },
    );
  });
  return { H, parts };
}

const isInt = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);
const named = (b: EnergyLevelsBrief, i: number) =>
  b.levels[i].name || `level ${i + 1} from the bottom`;

export const energyLevels: FigureKind<EnergyLevelsBrief> = {
  kind: "energy-levels",
  name: "an atomic energy-level diagram",
  guide:
    'an atom\'s energy levels drawn to scale. levels: 2 to 6, ground state first, {name: "n = 1" to "n = 6", "n = ∞" or "" for none, n rising up the list; energy: in eV, at most 2 decimal places, every one below 0 and rising up the list, 0 only for the top level ("n = ∞"); letter: optional, one letter written in bold instead of the energy the question asks for, on one level at most}; transitions: 1 to 3 {from, to: level indexes; letter: one letter ("A")}, an arrow down for emission, up for absorption. The website writes each energy; it never writes a transition\'s energy, frequency or wavelength. Levels close in energy make the figure tall: keep the smallest gap at least a tenth of the whole range.',
  read(b, fits) {
    const rawL = b.levels as Record<string, unknown>[] | null;
    if (!Array.isArray(rawL) || rawL.length < 2 || rawL.length > 6)
      return { problem: "needs 2 to 6 energy levels" };
    const levels: EnergyLevel[] = [];
    for (const l of rawL) {
      const name = typeof l?.name === "string" ? l.name.trim() : null;
      if (name === null || (name !== "" && !NAMES.includes(name as (typeof NAMES)[number])))
        return { problem: 'each level\'s name must be "n = 1" to "n = 6", "n = ∞" or ""' };
      if (typeof l.energy !== "number" || !printsExactly(l.energy) || l.energy > 0)
        return {
          problem: "each level's energy must be at most 0 eV, with at most 2 decimal places",
        };
      if (l.letter !== undefined && l.letter !== null && !isAskedLetter(l.letter))
        return { problem: "has a level letter that is not one letter" };
      levels.push({
        name,
        energy: l.energy,
        ...(isAskedLetter(l.letter) ? { letter: l.letter } : {}),
      });
    }
    for (let i = 1; i < levels.length; i++)
      if (levels[i].energy <= levels[i - 1].energy)
        return { problem: "levels must be listed ground state first, each higher in energy" };
    if (levels.slice(0, -1).some((l) => l.energy === 0))
      return { problem: "only the top level may be at 0 eV" };
    const ranks = levels.map((l) => rankOf(l.name)).filter((r) => r > 0);
    if (ranks.some((r, i) => i > 0 && r <= ranks[i - 1]))
      return { problem: "level names must rise with energy: n = 1 lowest" };
    const top = levels[levels.length - 1];
    if (levels.some((l) => l.name === "n = ∞" && l !== top))
      return { problem: '"n = ∞" can only be the top level' };
    if (top.name === "n = ∞" && top.energy !== 0) return { problem: '"n = ∞" is at 0 eV' };
    if (levels.filter((l) => l.letter).length > 1)
      return { problem: "hides more than one energy: give one letter at most" };

    const rawT = b.transitions as Record<string, unknown>[] | null;
    if (!Array.isArray(rawT) || rawT.length < 1 || rawT.length > 3)
      return { problem: "needs 1 to 3 transitions" };
    const transitions: EnergyTransition[] = [];
    for (const tr of rawT) {
      const ok = (v: unknown) => isInt(v) && v >= 0 && v < levels.length;
      if (!tr || !ok(tr.from) || !ok(tr.to) || tr.from === tr.to)
        return { problem: "each transition needs from and to: two different level indexes" };
      if (!isAskedLetter(tr.letter) || [...tr.letter].length !== 1)
        return { problem: 'each transition\'s letter must be a single letter ("A")' };
      transitions.push({ from: tr.from as number, to: tr.to as number, letter: tr.letter });
    }
    const letters = [
      ...transitions.map((t) => t.letter),
      ...levels.flatMap((l) => (l.letter ? [l.letter] : [])),
    ];
    if (new Set(letters).size !== letters.length) return { problem: "uses a letter twice" };
    const pairs = transitions.map((t) => `${t.from}-${t.to}`);
    if (new Set(pairs).size !== pairs.length) return { problem: "draws one transition twice" };
    const brief: EnergyLevelsBrief = { kind: "energy-levels", levels, transitions };
    if (scale(brief).H > MAX_H)
      return {
        problem:
          "has two levels too close in energy to draw to scale: keep the smallest gap at least a tenth of the range",
      };
    if (levels.some((l) => textWidth(energyText(l), TEXT) > 358 - X1 - 10))
      return { problem: "has an energy too long to write beside its level" };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const { H, parts } = layout(b);
    const levels = b.levels.map((l, i) => `${named(b, i)} (${energyText(l)})`).join(", ");
    const trs = b.transitions
      .map(
        (tr) =>
          `${tr.letter} ${tr.to > tr.from ? "up" : "down"} from ${named(b, tr.from)} to ${named(b, tr.to)}`,
      )
      .join("; ");
    return {
      svg: drawParts(H, parts),
      alt: `Energy levels of an atom drawn to scale, lowest first: ${levels}. Arrows: ${trs}.`,
    };
  },
  check(b, d, t) {
    const out = partProblems(layout(b).parts, d, t);
    // The level lines as drawn, bottom first: their heights must be linear in energy.
    const lines = d.segments
      .filter(
        (s) =>
          s.cls === "qf-line" &&
          Math.abs(s.seg[0][1] - s.seg[1][1]) <= 0.5 &&
          Math.abs(s.seg[0][0] - s.seg[1][0]) > 100,
      )
      .map((s) => s.seg[0][1])
      .sort((p, q) => q - p);
    if (lines.length !== b.levels.length) {
      out.push(`The diagram must draw ${b.levels.length} level lines; it draws ${lines.length}`);
      return out;
    }
    const es = b.levels.map((l) => l.energy);
    const [e0, eN] = [es[0], es[es.length - 1]];
    const [y0, yN] = [lines[0], lines[lines.length - 1]];
    b.levels.forEach((l, i) => {
      const want = y0 + ((es[i] - e0) / (eN - e0)) * (yN - y0);
      if (!t.near(lines[i], want, 0.6))
        out.push(
          `The ${named(b, i)} line is at y = ${t.fmt(lines[i])}; at ${label(l.energy)} eV it belongs at ${t.fmt(want)}`,
        );
    });
    // Each arrow runs from its own level's line to the other's, pointing the right way.
    b.transitions.forEach((tr) => {
      const [yFrom, yTo] = [lines[tr.from], lines[tr.to]];
      const way = tr.to > tr.from ? "up (absorption)" : "down (emission)";
      const arrow = d.arrows.find(
        (a) =>
          a.end &&
          !a.start &&
          t.near(a.from[0], a.to[0], 0.6) &&
          t.near(a.from[1], yFrom, 0.6) &&
          t.near(a.to[1], yTo, 0.6),
      );
      if (!arrow) {
        out.push(
          `Transition ${tr.letter} must be an arrow ${way} from the ${named(b, tr.from)} line to the ${named(b, tr.to)} line`,
        );
        return;
      }
      const x = arrow.from[0];
      const [lo, hi] = [Math.min(yFrom, yTo), Math.max(yFrom, yTo)];
      const mark = t
        .pieces()
        .find((p) => p.cls === "qf-strong" && t.near(p.x, x + 8, 1) && p.y > lo && p.y < hi + 6);
      if (mark?.text !== tr.letter)
        out.push(`Transition ${tr.letter}'s arrow must carry the letter ${tr.letter} beside it`);
    });
    return out;
  },
  samples: [
    {
      subject: "physics",
      question:
        "The diagram shows some energy levels of a hydrogen atom. An electron moves from n = 3 to n = 2, emitting a photon (transition A). Calculate the frequency of the photon.",
      brief: {
        kind: "energy-levels",
        levels: [
          { name: "n = 1", energy: -13.6 },
          { name: "n = 2", energy: -3.4 },
          { name: "n = 3", energy: -1.51 },
          { name: "n = ∞", energy: 0 },
        ],
        transitions: [
          { from: 2, to: 1, letter: "A" },
          { from: 1, to: 0, letter: "B" },
        ],
      },
    },
    {
      subject: "physics",
      question:
        "An electron in the ground state of an atom absorbs a photon of energy 7.8 eV and moves up to the level shown (transition X). Calculate the energy E of that level.",
      brief: {
        kind: "energy-levels",
        levels: [
          { name: "n = 1", energy: -10.4 },
          { name: "n = 2", energy: -5.5 },
          { name: "n = 3", energy: -2.6, letter: "E" },
          { name: "n = 4", energy: -1.6 },
        ],
        transitions: [{ from: 0, to: 2, letter: "X" }],
      },
    },
    {
      subject: "physics",
      question:
        "The diagram shows three energy levels of an atom and three possible transitions. Which transition emits the photon with the longest wavelength?",
      options: ["P", "Q", "R", "They are all the same"],
      brief: {
        kind: "energy-levels",
        levels: [
          { name: "", energy: -8 },
          { name: "", energy: -3 },
          { name: "", energy: -1 },
        ],
        transitions: [
          { from: 2, to: 0, letter: "P" },
          { from: 1, to: 0, letter: "Q" },
          { from: 2, to: 1, letter: "R" },
        ],
      },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const n = 2 + Math.floor(r() * 4);
    const ground = -pick([4, 8, 10.4, 13.6, 12, 6.2]);
    // Energies rising, the gaps shrinking upward, as in a real atom.
    const shares = Array.from({ length: n - 1 }, (_, i) => 1 / (i + 1 + r()));
    const total = shares.reduce((s, v) => s + v, 0);
    const ionised = r() < 0.4;
    const reach = ionised ? 1 : 0.6 + r() * 0.3;
    let e = ground;
    const energies = [ground];
    for (const s of shares) energies.push((e += (-ground * reach * s) / total));
    const levels = energies.map((v, i) => ({
      name: r() < 0.15 ? "" : ionised && i === n - 1 ? "n = ∞" : `n = ${i + 1}`,
      energy: ionised && i === n - 1 ? 0 : Number(v.toFixed(pick([1, 2]))),
    }));
    const hidden = r() < 0.3 ? Math.floor(r() * n) : -1;
    if (hidden >= 0) Object.assign(levels[hidden], { letter: "E" });
    const transitions = Array.from({ length: 1 + Math.floor(r() * 3) }, (_, i) => {
      const from = Math.floor(r() * n);
      let to = Math.floor(r() * n);
      if (to === from) to = (from + 1) % n;
      return { from, to, letter: "ABC"[i] };
    });
    return { kind: "energy-levels", levels, transitions };
  },
};
