/**
 * Limiting reactant, excess and theoretical/percentage yield bar diagram.
 * Enforces exact molar stoichiometry: reactedA / a === reactedB / b === productC / c,
 * non-negative excess moles, and actualYield <= theoreticalYield.
 */
import { label, svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type StoichiometryBarBrief = {
  kind: "stoichiometry-bar";
  reactantA: string;
  coeffA: number;
  molesA: number;
  reactantB: string;
  coeffB: number;
  molesB: number;
  productC: string;
  coeffC: number;
  /** Optional actual moles obtained for percentage-yield calculation (must be <= theoretical). */
  actualMolesC?: number;
};

/** Exact stoichiometric extent, limiting reactant, excess moles and theoretical/percent yield. */
export function solveStoichiometry(b: StoichiometryBarBrief) {
  const extA = b.molesA / b.coeffA;
  const extB = b.molesB / b.coeffB;
  const extent = Math.min(extA, extB);
  const limiting: "A" | "B" | "stoichiometric" =
    Math.abs(extA - extB) < 1e-6 ? "stoichiometric" : extA < extB ? "A" : "B";
  const reactedA = extent * b.coeffA;
  const excessA = Math.max(0, b.molesA - reactedA);
  const reactedB = extent * b.coeffB;
  const excessB = Math.max(0, b.molesB - reactedB);
  const theoreticalC = extent * b.coeffC;
  const percentYield =
    b.actualMolesC != null && theoreticalC > 0 ? (b.actualMolesC / theoreticalC) * 100 : null;
  return {
    extent,
    limiting,
    reactedA,
    excessA,
    reactedB,
    excessB,
    theoreticalC,
    percentYield,
  };
}

const H = 240;
const BAR_X0 = 80;
const BAR_MAX_W = 148;
const BAR_H = 26;

function rectPoly(x: number, y: number, w: number, h: number): [number, number][] {
  return [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
}

function layout(b: StoichiometryBarBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const sol = solveStoichiometry(b);

  const fmtC = (c: number) => (c === 1 ? "" : `${c} `);
  const eqText = `${fmtC(b.coeffA)}${b.reactantA} + ${fmtC(b.coeffB)}${b.reactantB} → ${fmtC(b.coeffC)}${b.productC}`;
  words.push({ text: eqText, cls: "qf-strong", x: 180, y: 24, anchor: "middle" });

  const maxMol = Math.max(b.molesA, b.molesB, sol.theoreticalC, 0.1);
  const sx = (m: number) => Math.max(6, (m / maxMol) * BAR_MAX_W);

  const rows: {
    name: string;
    y: number;
    used: number;
    extra: number;
    note: string;
    isProduct?: boolean;
  }[] = [
    {
      name: b.reactantA,
      y: 52,
      used: sol.reactedA,
      extra: sol.excessA,
      note:
        sol.excessA > 1e-4
          ? `${label(Number(sol.reactedA.toFixed(1)))} + ${label(Number(sol.excessA.toFixed(1)))} exc`
          : `${label(Number(b.molesA.toFixed(1)))} mol (limit)`,
    },
    {
      name: b.reactantB,
      y: 102,
      used: sol.reactedB,
      extra: sol.excessB,
      note:
        sol.excessB > 1e-4
          ? `${label(Number(sol.reactedB.toFixed(1)))} + ${label(Number(sol.excessB.toFixed(1)))} exc`
          : `${label(Number(b.molesB.toFixed(1)))} mol (limit)`,
    },
    {
      name: b.productC,
      y: 152,
      used: b.actualMolesC != null ? b.actualMolesC : sol.theoreticalC,
      extra: b.actualMolesC != null ? Math.max(0, sol.theoreticalC - b.actualMolesC) : 0,
      note:
        b.actualMolesC != null
          ? `${label(Number(b.actualMolesC.toFixed(1)))}/${label(Number(sol.theoreticalC.toFixed(1)))} mol`
          : `${label(Number(sol.theoreticalC.toFixed(1)))} mol made`,
      isProduct: true,
    },
  ];

  // Vertical baseline at BAR_X0
  marks.push({
    name: "bar baseline",
    tag: "line",
    cls: "qf-line",
    pts: [
      [BAR_X0, 44],
      [BAR_X0, 186],
    ],
  });

  for (const row of rows) {
    words.push({
      text: row.name,
      cls: "qf-strong",
      x: BAR_X0 - 10,
      y: row.y + 18,
      anchor: "end",
    });
    const usedW = sx(row.used);
    marks.push({
      name: `${row.name} reacted bar`,
      tag: "polygon",
      cls: "qf-box",
      pts: rectPoly(BAR_X0, row.y, usedW, BAR_H),
    });
    if (row.extra > 1e-4) {
      const extraW = Math.max(6, (row.extra / maxMol) * BAR_MAX_W);
      marks.push({
        name: `${row.name} ${row.isProduct ? "lost yield" : "excess"} bar`,
        tag: "polygon",
        cls: "qf-thin",
        pts: rectPoly(BAR_X0 + usedW, row.y, extraW, BAR_H),
      });
    }
    words.push({
      text: row.note,
      cls: "qf-small",
      x: BAR_X0 + BAR_MAX_W + 12,
      y: row.y + 18,
      anchor: "start",
    });
  }

  const footer =
    sol.percentYield != null
      ? `Yield: ${label(Number(sol.percentYield.toFixed(1)))}%`
      : sol.limiting === "stoichiometric"
        ? "Exact stoichiometric mix"
        : `Limiting reactant: ${sol.limiting === "A" ? b.reactantA : b.reactantB}`;
  words.push({ text: footer, cls: "qf-small", x: 180, y: 212, anchor: "middle" });

  return { marks, words };
}

export const stoichiometryBar: FigureKind<StoichiometryBarBrief> = {
  kind: "stoichiometry-bar",
  name: "a limiting-reactant stoichiometry bar diagram",
  guide: `  stoichiometry-bar:
    {"kind":"stoichiometry-bar","reactantA":"H₂","coeffA":2,"molesA":3,"reactantB":"O₂","coeffB":1,"molesB":2,"productC":"H₂O","coeffC":2}
    Proportional mole bars enforcing exact limiting reactant, excess moles and optional actualMolesC (<= theoretical) for percentage yield.`,
  read(raw) {
    const b = raw as Partial<StoichiometryBarBrief>;
    for (const [k, v] of [
      ["reactantA", b.reactantA],
      ["reactantB", b.reactantB],
      ["productC", b.productC],
    ] as const) {
      if (typeof v !== "string" || !v.trim() || v.trim().length > 8)
        return { problem: `${k} must be 1–8 characters` };
    }
    for (const [k, v] of [
      ["coeffA", b.coeffA],
      ["coeffB", b.coeffB],
      ["coeffC", b.coeffC],
    ] as const) {
      if (!Number.isInteger(v) || v! < 1 || v! > 12)
        return { problem: `${k} must be an integer 1–12` };
    }
    if (typeof b.molesA !== "number" || !(b.molesA > 0 && b.molesA <= 50))
      return { problem: "molesA must be > 0 and <= 50" };
    if (typeof b.molesB !== "number" || !(b.molesB > 0 && b.molesB <= 50))
      return { problem: "molesB must be > 0 and <= 50" };
    const clean: StoichiometryBarBrief = {
      kind: "stoichiometry-bar",
      reactantA: b.reactantA!.trim(),
      coeffA: b.coeffA!,
      molesA: b.molesA,
      reactantB: b.reactantB!.trim(),
      coeffB: b.coeffB!,
      molesB: b.molesB,
      productC: b.productC!.trim(),
      coeffC: b.coeffC!,
      actualMolesC: b.actualMolesC,
    };
    const sol = solveStoichiometry(clean);
    if (b.actualMolesC != null) {
      if (typeof b.actualMolesC !== "number" || b.actualMolesC < 0)
        return { problem: "actualMolesC must be >= 0" };
      if (b.actualMolesC > sol.theoreticalC + 1e-6)
        return { problem: "actualMolesC cannot exceed theoretical product yield" };
    }
    return { brief: clean };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const sol = solveStoichiometry(b);
    const limName =
      sol.limiting === "stoichiometric"
        ? "neither (exact ratio)"
        : sol.limiting === "A"
          ? b.reactantA
          : b.reactantB;
    return {
      svg: svgOf(H, [...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `Stoichiometry mole bar chart for ${b.coeffA}${b.reactantA} + ${b.coeffB}${b.reactantB} → ${b.coeffC}${b.productC}: starting with ${b.molesA} mol ${b.reactantA} and ${b.molesB} mol ${b.reactantB}, limiting reactant is ${limName}, forming ${sol.theoreticalC.toFixed(1)} mol ${b.productC}.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    const errs = heldToLayout(marks, words, d, t, "stoichiometry bar diagram");
    const sol = solveStoichiometry(b);
    if (Math.abs(sol.reactedA / b.coeffA - sol.reactedB / b.coeffB) > 1e-6)
      errs.push("Reacted molar ratios must equal stoichiometric coefficients");
    if (Math.abs(sol.reactedA / b.coeffA - sol.theoreticalC / b.coeffC) > 1e-6)
      errs.push("Product moles must strictly obey stoichiometric ratio");
    return errs;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "3.0 mol of H₂ reacts with 2.0 mol of O₂ according to 2H₂ + O₂ → 2H₂O. Identify the limiting reactant and calculate the moles of O₂ left in excess.",
      brief: {
        kind: "stoichiometry-bar",
        reactantA: "H₂",
        coeffA: 2,
        molesA: 3,
        reactantB: "O₂",
        coeffB: 1,
        molesB: 2,
        productC: "H₂O",
        coeffC: 2,
      },
    },
    {
      subject: "chemistry",
      question:
        "In the Haber process (N₂ + 3H₂ → 2NH₃), 2.0 mol N₂ and 4.5 mol H₂ yield 2.4 mol NH₃. Calculate the percentage yield.",
      brief: {
        kind: "stoichiometry-bar",
        reactantA: "N₂",
        coeffA: 1,
        molesA: 2,
        reactantB: "H₂",
        coeffB: 3,
        molesB: 4.5,
        productC: "NH₃",
        coeffC: 2,
        actualMolesC: 2.4,
      },
    },
  ],
  random(rng) {
    const presets: StoichiometryBarBrief[] = [
      {
        kind: "stoichiometry-bar",
        reactantA: "H₂",
        coeffA: 2,
        molesA: 3,
        reactantB: "O₂",
        coeffB: 1,
        molesB: 2,
        productC: "H₂O",
        coeffC: 2,
      },
      {
        kind: "stoichiometry-bar",
        reactantA: "N₂",
        coeffA: 1,
        molesA: 2,
        reactantB: "H₂",
        coeffB: 3,
        molesB: 4.5,
        productC: "NH₃",
        coeffC: 2,
        actualMolesC: 2.4,
      },
      {
        kind: "stoichiometry-bar",
        reactantA: "Mg",
        coeffA: 1,
        molesA: 2,
        reactantB: "HCl",
        coeffB: 2,
        molesB: 3,
        productC: "MgCl₂",
        coeffC: 1,
      },
    ];
    return presets[Math.floor(rng() * presets.length)];
  },
};
