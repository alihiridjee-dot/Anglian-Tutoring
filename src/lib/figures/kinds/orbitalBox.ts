/**
 * An electron-in-box (spin orbital) diagram built strictly by the Aufbau
 * principle, Hund's rule and Pauli exclusion — including the real chromium
 * (4s¹ 3d⁵) and copper (4s¹ 3d¹⁰) ground-state exceptions and 4s-before-3d
 * ionisation for transition-metal cations (e.g. Fe²⁺, Cu²⁺).
 */
import { ARROW_DEFS } from "../figure";
import { svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type OrbitalBoxBrief = {
  kind: "orbital-box";
  /** Atomic number Z (1–30: H to Zn). */
  z: number;
  /** Ion charge (e.g. 0 for neutral atom, +2 for Fe²⁺, -1 for Cl⁻). */
  charge?: number;
  /** Show the written s/p/d configuration string at the bottom. */
  showConfig?: boolean;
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

const BOX = 24;

function layout(b: OrbitalBoxBrief): { height: number; marks: Mark[]; words: Word[] } {
  const charge = b.charge ?? 0;
  const { subshells, config } = fillOrbitals(b.z, charge);
  const electrons = b.z - charge;
  const showSecondRow = b.z > 18 || electrons > 18;
  const height = showSecondRow ? 260 : 200;

  const marks: Mark[] = [];
  const words: Word[] = [];

  words.push({
    text: `${speciesLabel(b.z, charge)} (${electrons} e⁻)`,
    cls: "qf-strong",
    x: 180,
    y: 26,
    anchor: "middle",
    name: "species heading",
  });

  const drawRow = (items: SubshellFill[], yTop: number) => {
    const gap = 16;
    const totalW = items.reduce((s, it) => s + it.orbitals * BOX, 0) + (items.length - 1) * gap;
    let x = (360 - totalW) / 2;
    for (const sub of items) {
      const startX = x;
      sub.boxes.forEach((occ, k) => {
        const bx = x + k * BOX;
        marks.push({
          name: `${sub.name} box ${k + 1}`,
          tag: "polygon",
          cls: "qf-box",
          pts: [
            [bx, yTop],
            [bx + BOX, yTop],
            [bx + BOX, yTop + BOX],
            [bx, yTop + BOX],
          ],
        });
        if (occ >= 1) {
          marks.push({
            name: `${sub.name} box ${k + 1} spin up`,
            tag: "line",
            cls: "qf-data",
            pts: [
              [bx + 8, yTop + BOX - 4],
              [bx + 8, yTop + 4],
            ],
            head: "end",
          });
        }
        if (occ === 2) {
          marks.push({
            name: `${sub.name} box ${k + 1} spin down`,
            tag: "line",
            cls: "qf-data2",
            pts: [
              [bx + BOX - 8, yTop + 4],
              [bx + BOX - 8, yTop + BOX - 4],
            ],
            head: "end",
          });
        }
      });
      const subW = sub.orbitals * BOX;
      words.push({
        text: sub.name,
        cls: "qf-small",
        x: startX + subW / 2,
        y: yTop + BOX + 18,
        anchor: "middle",
        name: `${sub.name} label`,
      });
      x += subW + gap;
    }
  };

  drawRow(subshells.slice(0, 5), 58);
  if (showSecondRow) drawRow(subshells.slice(5), 140);

  if (b.showConfig) {
    words.push({
      text: config,
      cls: "qf-small",
      x: 180,
      y: height - 16,
      anchor: "middle",
      name: "electron configuration",
    });
  }

  return { height, marks, words };
}

export const orbitalBox: FigureKind<OrbitalBoxBrief> = {
  kind: "orbital-box",
  name: "an electron-in-box orbital diagram",
  guide: `  orbital-box:
    {"kind":"orbital-box","z":26,"charge":2,"showConfig":true}
    Aufbau + Hund + Pauli electron-in-box diagram for Z = 1–30 (H to Zn) and optional ion charge. Automatically applies Cr/Cu exceptions and 4s-before-3d transition-metal ionisation.`,
  read(raw) {
    const b = raw as Partial<OrbitalBoxBrief>;
    if (!Number.isInteger(b.z) || b.z! < 1 || b.z! > 30)
      return { problem: "z must be an atomic number 1–30" };
    const charge = b.charge ?? 0;
    if (!Number.isInteger(charge) || charge < -3 || charge > 4)
      return { problem: "charge must be an integer between -3 and +4" };
    const e = b.z! - charge;
    if (e < 1 || e > 30) return { problem: "resulting electron count must be 1–30" };
    return { brief: { kind: "orbital-box", z: b.z!, charge, showConfig: b.showConfig ?? true } };
  },
  draw(b) {
    const { height, marks, words } = layout(b);
    const { config } = fillOrbitals(b.z, b.charge ?? 0);
    return {
      svg: svgOf(height, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `An electron-in-box orbital diagram for ${speciesLabel(b.z, b.charge ?? 0)} showing configuration ${config}.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    const errs = heldToLayout(marks, words, d, t, "orbital box diagram");
    const { subshells } = fillOrbitals(b.z, b.charge ?? 0);
    const totalE = subshells.reduce((s, sub) => s + sub.electrons, 0);
    if (totalE !== b.z - (b.charge ?? 0))
      errs.push("Total spin arrows do not equal electron count");
    return errs;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "Explain why the Fe²⁺ ion has no electrons in the 4s subshell, using the electron-in-box diagram.",
      brief: { kind: "orbital-box", z: 26, charge: 2, showConfig: true },
    },
    {
      subject: "chemistry",
      question:
        "Use Hund's rule to explain why the three 2p electrons in nitrogen occupy separate orbitals with parallel spins.",
      brief: { kind: "orbital-box", z: 7, charge: 0, showConfig: true },
    },
  ],
  random(rng) {
    const presets: OrbitalBoxBrief[] = [
      { kind: "orbital-box", z: 7, charge: 0, showConfig: true },
      { kind: "orbital-box", z: 8, charge: 0, showConfig: true },
      { kind: "orbital-box", z: 17, charge: -1, showConfig: true },
      { kind: "orbital-box", z: 24, charge: 0, showConfig: true },
      { kind: "orbital-box", z: 26, charge: 2, showConfig: true },
      { kind: "orbital-box", z: 29, charge: 0, showConfig: false },
    ];
    return presets[Math.floor(rng() * presets.length)];
  },
};
