/**
 * An electron-in-box (spin orbital) diagram built strictly by the Aufbau
 * principle, Hund's rule and Pauli exclusion — including the real chromium
 * (4s¹ 3d⁵) and copper (4s¹ 3d¹⁰) ground-state exceptions and 4s-before-3d
 * ionisation for transition-metal cations (e.g. Fe²⁺, Cu²⁺). Only ions that
 * exist at this level are drawn, the subshells only up to the neutral atom's
 * highest, and the written configuration only when the brief asks for it.
 */
import { ARROW_DEFS } from "../figure";
import type { Pt } from "../figureCheck";
import { svgOf } from "../figureSvg";
import { isAskedLetter } from "./checked";
import type { FigureKind } from "./kind";
import { canvasHeight } from "./linework";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type OrbitalBoxBrief = {
  kind: "orbital-box";
  /** Atomic number Z (1–30: H to Zn). */
  z: number;
  /** Ion charge: 0 for the atom, or one in ION_CHARGES for its element (+2 for Fe²⁺, −1 for Cl⁻). */
  charge: number;
  /** Write the s/p/d configuration under the boxes. */
  showConfig: boolean;
  /** A letter written in place of the species, when the question asks which it is. */
  letter: string | null;
};

/** The ions each element forms at GCSE and A level, by atomic number. */
export const ION_CHARGES: Record<number, number[]> = {
  3: [1],
  4: [2],
  7: [-3],
  8: [-2],
  9: [-1],
  11: [1],
  12: [2],
  13: [3],
  15: [-3],
  16: [-2],
  17: [-1],
  19: [1],
  20: [2],
  21: [3],
  22: [2, 3, 4],
  23: [2, 3],
  24: [2, 3],
  25: [2],
  26: [2, 3],
  27: [2, 3],
  28: [2],
  29: [1, 2],
  30: [2],
};

export type SubshellFill = {
  name: "1s" | "2s" | "2p" | "3s" | "3p" | "4s" | "3d";
  orbitals: number;
  electrons: number;
  /** Each box holds 0 (empty), 1 (single ↑) or 2 (paired ↑↓). */
  boxes: (0 | 1 | 2)[];
};

const SYMBOLS = [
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
];

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const toSup = (n: number) => String(n).replace(/\d/g, (c) => SUP[Number(c)]);

const SUBSHELLS: { name: SubshellFill["name"]; orbitals: number }[] = [
  { name: "1s", orbitals: 1 },
  { name: "2s", orbitals: 1 },
  { name: "2p", orbitals: 3 },
  { name: "3s", orbitals: 1 },
  { name: "3p", orbitals: 3 },
  { name: "4s", orbitals: 1 },
  { name: "3d", orbitals: 5 },
];

/** Exact Aufbau + Hund + Pauli electron-in-box filling (handles Cr, Cu and 4s-first ionisation). */
export function fillOrbitals(z: number, charge = 0): { subshells: SubshellFill[]; config: string } {
  // Start with neutral atom counts in Aufbau order
  const counts: Record<SubshellFill["name"], number> = {
    "1s": 0,
    "2s": 0,
    "2p": 0,
    "3s": 0,
    "3p": 0,
    "4s": 0,
    "3d": 0,
  };
  let rem = z;
  for (const s of SUBSHELLS) {
    const put = Math.min(rem, s.orbitals * 2);
    counts[s.name] = put;
    rem -= put;
  }
  // Real ground-state exceptions for Cr (Z=24) and Cu (Z=29)
  if (z === 24) {
    counts["4s"] = 1;
    counts["3d"] = 5;
  } else if (z === 29) {
    counts["4s"] = 1;
    counts["3d"] = 10;
  }

  // Apply ionisation or electron gain
  if (charge > 0) {
    // Electrons are removed from highest principal quantum number first (4s before 3d!)
    const removeOrder: SubshellFill["name"][] = ["4s", "3d", "3p", "3s", "2p", "2s", "1s"];
    let toRemove = charge;
    for (const name of removeOrder) {
      const take = Math.min(counts[name], toRemove);
      counts[name] -= take;
      toRemove -= take;
    }
  } else if (charge < 0) {
    let toAdd = -charge;
    for (const s of SUBSHELLS) {
      const space = s.orbitals * 2 - counts[s.name];
      const put = Math.min(space, toAdd);
      counts[s.name] += put;
      toAdd -= put;
    }
  }

  // Distribute spins into boxes strictly via Hund's rule (1 per box before pairing)
  const subshells: SubshellFill[] = SUBSHELLS.map((s) => {
    const e = counts[s.name];
    const boxes: (0 | 1 | 2)[] = Array.from({ length: s.orbitals }, (_, idx) => {
      if (e > s.orbitals + idx) return 2;
      if (e > idx) return 1;
      return 0;
    });
    return { name: s.name, orbitals: s.orbitals, electrons: e, boxes };
  });

  // Standard spectroscopic writing order (3d before 4s when both printed)
  const printOrder: SubshellFill["name"][] = ["1s", "2s", "2p", "3s", "3p", "3d", "4s"];
  const config = printOrder
    .filter((n) => counts[n] > 0)
    .map((n) => `${n}${toSup(counts[n])}`)
    .join(" ");

  return { subshells, config };
}

function speciesLabel(z: number, charge = 0): string {
  const sym = SYMBOLS[z];
  if (!charge) return sym;
  const mag = Math.abs(charge) === 1 ? "" : toSup(Math.abs(charge));
  return `${sym}${mag}${charge > 0 ? "⁺" : "⁻"}`;
}

/** The subshells drawn: up to the highest the neutral atom fills, so Fe²⁺ still shows its empty 4s. */
const drawnSubshells = (z: number) => {
  const atom = fillOrbitals(z).subshells;
  const last = Math.max(...atom.map((s, i) => (s.electrons ? i : 0)));
  return last;
};

const GAP = 16;
const TOP = 46;
const ROW = 34;

/** The boxes in rows (1s to 3p, then 4s and 3d), as big as the widest row allows, and the written lines. */
function layout(b: OrbitalBoxBrief): { H: number; marks: Mark[]; words: Word[] } {
  const { subshells, config } = fillOrbitals(b.z, b.charge);
  const shown = subshells.slice(0, drawnSubshells(b.z) + 1);
  const rows = [shown.slice(0, 5), shown.slice(5)].filter((r) => r.length);
  const span = (r: SubshellFill[]) => r.reduce((s, it) => s + it.orbitals, 0);
  const box = Math.min(40, Math.floor((344 - GAP * 4) / Math.max(...rows.map(span))));
  const marks: Mark[] = [];
  const words: Word[] = [];
  words.push({
    text: b.letter ?? speciesLabel(b.z, b.charge),
    cls: "qf-strong",
    x: 180,
    y: 26,
    anchor: "middle",
    name: "species",
  });
  let y = TOP;
  for (const row of rows) {
    const width = span(row) * box + (row.length - 1) * GAP;
    let x = (360 - width) / 2;
    for (const sub of row) {
      sub.boxes.forEach((occ, k) => {
        const bx = x + k * box;
        marks.push({
          name: `${sub.name} box ${k + 1}`,
          tag: "polygon",
          cls: "qf-box",
          pts: [
            [bx, y],
            [bx + box, y],
            [bx + box, y + box],
            [bx, y + box],
          ],
        });
        const arrow = (name: string, at: number, from: number, to: number): Mark => ({
          name: `${sub.name} box ${k + 1} ${name}`,
          tag: "line",
          cls: "qf-data",
          pts: [
            [bx + at, from],
            [bx + at, to],
          ],
          head: "end",
        });
        const [hi, lo] = [y + 5, y + box - 5];
        if (occ === 1) marks.push(arrow("spin up", box / 2, lo, hi));
        if (occ === 2)
          marks.push(arrow("spin up", box / 3, lo, hi), arrow("spin down", (2 * box) / 3, hi, lo));
      });
      words.push({
        text: sub.name,
        cls: "qf-text",
        x: x + (sub.orbitals * box) / 2,
        y: y + box + 20,
        anchor: "middle",
        name: `${sub.name} label`,
      });
      x += sub.orbitals * box + GAP;
    }
    y += box + ROW;
  }
  if (b.showConfig)
    words.push({
      text: config,
      cls: "qf-text",
      x: 180,
      y: y + 10,
      anchor: "middle",
      name: "electron configuration",
    });
  const bottom = b.showConfig ? y + 16 : y - ROW + 26;
  const H = canvasHeight(bottom + 12);
  // Centred top to bottom: the drawing runs from the species' top, 13 down, to `bottom`.
  const dy = Math.floor((H - bottom - 13) / 2);
  return {
    H,
    marks: marks.map((m) => ({ ...m, pts: m.pts.map(([px, py]) => [px, py + dy] as Pt) })),
    words: words.map((w) => ({ ...w, y: w.y + dy })),
  };
}

export const orbitalBox: FigureKind<OrbitalBoxBrief> = {
  kind: "orbital-box",
  name: "an electron-in-box orbital diagram",
  guide:
    "z: atomic number 1 to 30 (H to Zn); charge: 0 for the atom, or an ion the element forms (Li, Na, K +1; Be, Mg, Ca +2; Al, Sc +3; N, P −3; O, S −2; F, Cl −1; Ti +2, +3 or +4; V, Cr, Fe, Co +2 or +3; Mn, Ni, Zn +2; Cu +1 or +2); showConfig: true to write the configuration under the boxes, false when the question asks for it; letter: null, or one letter written in place of the species when the question asks which it is. The website fills the boxes (Aufbau, Hund, Pauli, Cr and Cu, 4s lost first) up to the neutral atom's highest subshell.",
  read(b, fits) {
    const z = b.z;
    if (typeof z !== "number" || !Number.isInteger(z) || z < 1 || z > 30)
      return { problem: "needs z, an atomic number 1 to 30" };
    const charge = b.charge ?? 0;
    if (typeof charge !== "number" || (charge !== 0 && !(ION_CHARGES[z] ?? []).includes(charge)))
      return {
        problem: `needs charge 0${ION_CHARGES[z] ? ` or ${ION_CHARGES[z].join(" or ")}` : ""} for ${SYMBOLS[z]}`,
      };
    if (typeof b.showConfig !== "boolean") return { problem: "needs showConfig true or false" };
    const letter = typeof b.letter === "string" ? b.letter.trim() : (b.letter ?? null);
    if (letter !== null && !isAskedLetter(letter))
      return { problem: "needs letter null or one letter" };
    const brief: OrbitalBoxBrief = {
      kind: "orbital-box",
      z,
      charge,
      showConfig: b.showConfig,
      letter: letter as string | null,
    };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const { H, marks, words } = layout(b);
    const { config, subshells } = fillOrbitals(b.z, b.charge);
    const names = subshells.slice(0, drawnSubshells(b.z) + 1).map((s) => s.name);
    const list = `${names.slice(0, -1).join(", ")}${names.length > 1 ? " and " : ""}${names[names.length - 1]}`;
    return {
      svg: svgOf(H, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `Electrons in boxes for ${b.letter ?? speciesLabel(b.z, b.charge)}: up and down arrows in boxes for the ${list} subshells${b.showConfig ? `, with the configuration ${config} written underneath` : ""}.`,
    };
  },
  check(b, d, t) {
    const { H, marks, words } = layout(b);
    const out = heldToLayout(marks, words, d, t, "orbital box diagram");
    if (d.H !== H) out.push(`The canvas is ${d.H} high; the boxes need ${H}`);
    // Counted off the drawing: each box's arrows, up and down.
    const boxes = d.shapes
      .filter((s) => s.name === "polygon" && s.cls === "qf-box")
      .map((s) => {
        const top = d.segments.find(
          (q) =>
            q.cls === "qf-box" &&
            t.near(q.seg[0][0], s.at[0]) &&
            t.near(q.seg[0][1], s.at[1]) &&
            t.near(q.seg[1][1], s.at[1]) &&
            q.seg[1][0] > s.at[0] + 1,
        );
        const w = top ? top.seg[1][0] - top.seg[0][0] : 0;
        return { at: s.at, w, up: 0, down: 0 };
      })
      .sort((p, q) => p.at[1] - q.at[1] || p.at[0] - q.at[0]);
    const inside = ([x, y]: Pt, bx: (typeof boxes)[number]) =>
      x > bx.at[0] && x < bx.at[0] + bx.w && y > bx.at[1] && y < bx.at[1] + bx.w;
    let loose = 0;
    for (const a of d.arrows) {
      const home = boxes.find((bx) => inside(a.from, bx) && inside(a.to, bx));
      if (!home) loose++;
      else if (a.to[1] < a.from[1]) home.up++;
      else home.down++;
    }
    if (loose) out.push(`${loose} arrows are not inside a box`);
    if (boxes.some((bx) => bx.up > 1 || bx.down > 1))
      out.push("A box holds two electrons with the same spin (Pauli)");
    // A subshell is a run of boxes side by side.
    const subshells: (typeof boxes)[] = [];
    for (const bx of boxes) {
      const run = subshells[subshells.length - 1];
      const prev = run?.[run.length - 1];
      if (prev && t.near(prev.at[1], bx.at[1]) && t.near(prev.at[0] + prev.w, bx.at[0], 1))
        run.push(bx);
      else subshells.push([bx]);
    }
    for (const run of subshells) {
      const n = run.map((bx) => bx.up + bx.down);
      if (n.includes(2) && n.includes(0))
        out.push("A subshell pairs electrons while one of its boxes is empty (Hund)");
      if (run.some((bx) => bx.down && !bx.up))
        out.push("A single electron is drawn spin down: unpaired electrons are parallel, spin up");
    }
    const total = boxes.reduce((s, bx) => s + bx.up + bx.down, 0);
    if (total !== b.z - b.charge)
      out.push(
        `The boxes hold ${total} electrons; ${speciesLabel(b.z, b.charge)} has ${b.z - b.charge}`,
      );
    return out;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "The diagram shows the electrons in an Fe²⁺ ion. Write the full electron configuration of Fe²⁺ and explain why the 4s subshell is empty.",
      brief: { kind: "orbital-box", z: 26, charge: 2, showConfig: false, letter: null },
    },
    {
      subject: "chemistry",
      question:
        "Use the diagram to explain why the three 2p electrons in a nitrogen atom occupy separate orbitals with parallel spins.",
      brief: { kind: "orbital-box", z: 7, charge: 0, showConfig: true, letter: null },
    },
    {
      subject: "chemistry",
      question:
        "The diagram shows the electrons in an atom of element X. Identify X and state the block of the periodic table it is in.",
      brief: { kind: "orbital-box", z: 24, charge: 0, showConfig: false, letter: "X" },
    },
  ],
  random(r) {
    const z = 1 + Math.floor(r() * 30);
    const ions = ION_CHARGES[z] ?? [];
    // Mostly real species, some impossible ions the read must refuse.
    const charge =
      r() < 0.5 || !ions.length
        ? r() < 0.1
          ? -3 + Math.floor(r() * 7)
          : 0
        : ions[Math.floor(r() * ions.length)];
    return {
      kind: "orbital-box",
      z,
      charge,
      showConfig: r() < 0.5,
      letter: r() < 0.2 ? "X" : null,
    };
  },
};
