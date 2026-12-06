/**
 * The amounts of two reactants at the start of a reaction, as bars on one
 * mole scale under the balanced equation. The picture gives the data and no
 * more: which reactant runs out, what is left and how much product forms are
 * for the student to work out (`stoichiometry` works them out for a mark
 * scheme). Every formula is read atom by atom and the equation must balance
 * with its whole-number coefficients; each bar is drawn strictly to scale,
 * and the checker reads its length back off the drawing against the scale's
 * own numbers.
 */
import { TEXT_SIZE, textWidth } from "../figure";
import type { CheckTools, Drawing, Pt } from "../figureCheck";
import { label } from "../figureSvg";
import { printsExactly } from "./checked";
import type { FigureKind } from "./kind";
import { centred } from "./marks";
import { drawParts, partProblems, type Part } from "./parts";

export type Reactant = { formula: string; coefficient: number; moles: number };
export type Product = { formula: string; coefficient: number };
export type StoichiometryBarBrief = {
  kind: "stoichiometry-bar";
  reactants: [Reactant, Reactant];
  products: [Product] | [Product, Product];
};

const ELEMENTS = new Set(
  "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr".split(
    " ",
  ),
);
const SUB = "₀₁₂₃₄₅₆₇₈₉";
/** A formula as written, its digits as subscripts: "Ca(OH)2" is "Ca(OH)₂". */
const asFormula = (s: string) => s.trim().replace(/[0-9]/g, (d) => SUB[Number(d)]);
const plain = (s: string) => s.replace(/[₀-₉]/g, (d) => String(SUB.indexOf(d)));

/**
 * The atoms in a formula, element by element: "Ca(OH)₂" holds Ca 1, O 2, H 2.
 * Null for anything that is not a formula: an unknown element, a stray
 * character, an empty or unclosed bracket, a count of 0 or 1 written out.
 */
export function atomsOf(formula: string): Map<string, number> | null {
  const s = plain(formula);
  let i = 0;
  const group = (): Map<string, number> | null => {
    const m = new Map<string, number>();
    while (i < s.length && s[i] !== ")") {
      let part: Map<string, number> | null;
      if (s[i] === "(") {
        i++;
        part = group();
        if (!part || s[i] !== ")") return null;
        i++;
      } else {
        const sym = /^[A-Z][a-z]?/.exec(s.slice(i))?.[0];
        if (!sym || !ELEMENTS.has(sym)) return null;
        i += sym.length;
        part = new Map([[sym, 1]]);
      }
      const n = /^[1-9]\d*/.exec(s.slice(i))?.[0];
      if (!n && /^\d/.test(s.slice(i))) return null;
      if (n === "1") return null;
      i += n?.length ?? 0;
      for (const [e, c] of part) m.set(e, (m.get(e) ?? 0) + c * Number(n ?? 1));
    }
    return m.size ? m : null;
  };
  const m = group();
  return m && i === s.length ? m : null;
}

/** Each element's atoms on the left less those on the right: all 0 when it balances. */
export function imbalance(b: Pick<StoichiometryBarBrief, "reactants" | "products">) {
  const out = new Map<string, number>();
  const add = (side: { formula: string; coefficient: number }[], sign: number) => {
    for (const s of side)
      for (const [e, n] of atomsOf(s.formula) ?? [])
        out.set(e, (out.get(e) ?? 0) + sign * n * s.coefficient);
  };
  add(b.reactants, 1);
  add(b.products, -1);
  return [...out].filter(([, n]) => n !== 0);
}

/** The equation as written: "Mg + 2HCl → MgCl₂ + H₂". */
const sideOf = (xs: { formula: string; coefficient: number }[]) =>
  xs.map((x) => `${x.coefficient === 1 ? "" : x.coefficient}${x.formula}`).join(" + ");
export const equationOf = (b: Pick<StoichiometryBarBrief, "reactants" | "products">) =>
  `${sideOf(b.reactants)} → ${sideOf(b.products)}`;

/**
 * What the student works out, for a mark scheme: the reactant that runs out
 * (null when they are in the exact ratio), the moles of the other left over,
 * and the most of each product that can form. Never printed on the picture.
 */
export function stoichiometry(b: StoichiometryBarBrief) {
  const tidy = (v: number) => Number(v.toFixed(9));
  const [a, c] = b.reactants;
  const [ra, rc] = [a.moles / a.coefficient, c.moles / c.coefficient];
  const extent = Math.min(ra, rc);
  const exact = Math.abs(ra - rc) <= 1e-12 * Math.max(ra, rc);
  const [limiting, other] = ra <= rc ? [a, c] : [c, a];
  return {
    limiting: exact ? null : limiting.formula,
    excess: exact
      ? null
      : { formula: other.formula, moles: tidy(other.moles - extent * other.coefficient) },
    products: b.products.map((p) => ({ formula: p.formula, moles: tidy(extent * p.coefficient) })),
  };
}

const H = 200;
const TEXT = TEXT_SIZE["qf-text"]!;
const SMALL = TEXT_SIZE["qf-small"]!;
const ROWS = [52, 98];
const BAR_H = 28;
const AXIS_Y = 142;
/** A bar's amount is written this far past its end. */
const AFTER = 6;
/** The most one reactant's amount may be of the other's, so the smaller bar still reads. */
const MOST_RATIO = 8;

const amountOf = (v: number) => `${label(v)} mol`;

/** The scale's step and end: 2 to 5 steps of 1, 2, 2.5 or 5 times a power of ten, every tick written exactly. */
function scaleOf(max: number) {
  for (let p = -3; p <= 4; p++)
    for (const m of [1, 2, 2.5, 5]) {
      const step = Number((m * 10 ** p).toPrecision(6));
      const n = Math.max(2, Math.ceil(max / step - 1e-9));
      const ticks = Array.from({ length: n + 1 }, (_, i) => Number((i * step).toPrecision(9)));
      if (n <= 5 && ticks.every((v) => printsExactly(v))) return ticks;
    }
  return null;
}

function layout(b: StoichiometryBarBrief) {
  const parts: Part[] = [];
  const ticks = scaleOf(Math.max(...b.reactants.map((r) => r.moles)))!;
  const top = ticks[ticks.length - 1];
  const x0 = Math.max(48, 20 + Math.max(...b.reactants.map((r) => textWidth(r.formula, TEXT))));
  const longest = Math.max(
    ...b.reactants.map((r) => textWidth(amountOf(r.moles), TEXT)),
    textWidth(label(top), SMALL) / 2,
  );
  const per = (352 - AFTER - longest - x0) / top;
  const x = (v: number) => x0 + v * per;
  // The equation on one line, as three texts so a long one keeps each under 28 characters.
  const [left, right] = [sideOf(b.reactants), sideOf(b.products)];
  const [wl, wa, wr] = [left, "→", right].map((s) => textWidth(s, TEXT));
  const start = 180 - (wl + wa + wr + 16) / 2;
  parts.push(
    {
      what: "equation's left side",
      el: "text",
      cls: "qf-text",
      pts: [[start, 30]],
      anchor: "start",
      lines: [left],
    },
    {
      what: "equation's arrow",
      el: "text",
      cls: "qf-text",
      pts: [[start + wl + 8 + wa / 2, 30]],
      anchor: "middle",
      lines: ["→"],
    },
    {
      what: "equation's right side",
      el: "text",
      cls: "qf-text",
      pts: [[start + wl + wa + 16, 30]],
      anchor: "start",
      lines: [right],
    },
  );
  b.reactants.forEach((r, i) => {
    const y = ROWS[i];
    const mid = y + BAR_H / 2;
    parts.push(
      {
        what: `${r.formula} bar`,
        el: "rect",
        cls: "qf-bar",
        pts: [
          [x0, y],
          [x(r.moles), y + BAR_H],
        ],
      },
      {
        what: `${r.formula} name`,
        el: "text",
        cls: "qf-text",
        pts: [[x0 - 8, mid + centred(r.formula, "qf-text").drop]],
        anchor: "end",
        lines: [r.formula],
      },
      {
        what: `${r.formula} amount`,
        el: "text",
        cls: "qf-text",
        pts: [[x(r.moles) + AFTER, mid + centred(amountOf(r.moles), "qf-text").drop]],
        anchor: "start",
        lines: [amountOf(r.moles)],
      },
    );
  });
  parts.push(
    {
      what: "bars' base line",
      el: "line",
      cls: "qf-line",
      pts: [
        [x0, ROWS[0] - 6],
        [x0, AXIS_Y],
      ],
    },
    {
      what: "mole scale",
      el: "line",
      cls: "qf-line",
      pts: [
        [x0, AXIS_Y],
        [x(top), AXIS_Y],
      ],
    },
  );
  for (const v of ticks)
    parts.push(
      {
        what: `tick at ${label(v)}`,
        el: "line",
        cls: "qf-line",
        pts: [
          [x(v), AXIS_Y],
          [x(v), AXIS_Y + 6],
        ],
      },
      {
        what: `number at ${label(v)}`,
        el: "text",
        cls: "qf-small",
        pts: [[x(v), AXIS_Y + 22]],
        anchor: "middle",
        lines: [label(v)],
      },
    );
  return parts;
}

/** A reactant or product as the brief gives it, tidied, or what is wrong with it. */
function readSpecies(v: unknown, withMoles: boolean, what: string) {
  const o = (v ?? {}) as Record<string, unknown>;
  if (typeof o.formula !== "string") return `needs a formula for each ${what}`;
  const formula = asFormula(o.formula);
  if (!atomsOf(formula))
    return `has "${o.formula}", which is not a formula (element symbols, counts and brackets only)`;
  if (
    !Number.isInteger(o.coefficient) ||
    (o.coefficient as number) < 1 ||
    (o.coefficient as number) > 12
  )
    return `needs each ${what}'s coefficient a whole number from 1 to 12`;
  if (!withMoles) return { formula, coefficient: o.coefficient as number };
  if (!printsExactly(o.moles) || o.moles <= 0 || o.moles > 1000 || Number(label(o.moles)) === 0)
    return "needs each reactant's moles above 0, at most 1000, with at most 2 decimal places";
  return { formula, coefficient: o.coefficient as number, moles: o.moles };
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** The parts of a drawn bar chart this kind reads back: its scale and its bars. */
export function readBars(d: Drawing, t: CheckTools) {
  const pieces = t.pieces();
  const ticks = pieces
    .filter((p) => p.cls === "qf-small" && /^\d+(\.\d+)?$/.test(p.text))
    .map((p) => ({ v: Number(p.text), x: p.x }))
    .sort((a, b) => a.v - b.v);
  const bars = d.shapes
    .filter((s) => s.name === "rect" && s.cls === "qf-bar")
    .map((s) => {
      const top = d.segments.find(
        (g) => g.cls === "qf-bar" && t.near(g.seg[0][0], s.at[0]) && t.near(g.seg[0][1], s.at[1]),
      );
      const right = top ? top.seg[1][0] : s.at[0];
      const bottom =
        d.segments.find(
          (g) => g.cls === "qf-bar" && t.near(g.seg[0][0], right) && t.near(g.seg[0][1], s.at[1]),
        )?.seg[1][1] ?? s.at[1];
      const name = pieces.find(
        (p) => p.anchor === "end" && p.y > s.at[1] && p.y < bottom + 4 && p.x < s.at[0],
      );
      const amount = pieces.find(
        (p) =>
          p.anchor === "start" &&
          p.y > s.at[1] &&
          p.y < bottom + 4 &&
          t.near(p.x, right + AFTER, 1),
      );
      return { left: s.at[0], right, name: name?.text, amount: amount?.text, at: s.at as Pt };
    });
  return { ticks, bars };
}

export const stoichiometryBar: FigureKind<StoichiometryBarBrief> = {
  kind: "stoichiometry-bar",
  name: "the amounts of two reactants as bars under their equation",
  guide:
    'reactants: two {formula: "Mg", "HCl", "Ca(OH)₂" (element symbols, counts and brackets; no charges or state symbols); coefficient: a whole number from 1 to 12; moles: the amount at the start, above 0 with at most 2 decimal places}; products: one or two {formula, coefficient}. The equation must balance with these coefficients in their lowest whole numbers, and the larger amount must be at most 8 times the smaller. The website writes the equation on one line ("Mg + 2HCl → MgCl₂ + H₂", each side at most 28 characters) and draws each reactant as a bar to scale with its amount at its end; it writes nothing else, so which reactant is limiting, what is left over and how much product forms are left for the question to ask.',
  read(b, fits) {
    if (!Array.isArray(b.reactants) || b.reactants.length !== 2)
      return { problem: "needs two reactants" };
    if (!Array.isArray(b.products) || b.products.length < 1 || b.products.length > 2)
      return { problem: "needs one or two products" };
    const reactants = b.reactants.map((r) => readSpecies(r, true, "reactant"));
    const products = b.products.map((p) => readSpecies(p, false, "product"));
    const wrong = [...reactants, ...products].find((s) => typeof s === "string");
    if (wrong) return { problem: wrong as string };
    const read = {
      kind: "stoichiometry-bar",
      reactants,
      products,
    } as StoichiometryBarBrief;
    const formulas = [...read.reactants, ...read.products].map((s) => s.formula);
    if (new Set(formulas).size !== formulas.length)
      return { problem: "has the same formula twice" };
    const off = imbalance(read);
    if (off.length)
      return {
        problem: `does not balance: ${off.map(([e, n]) => `${e} ${n > 0 ? "+" : ""}${n}`).join(", ")} (left less right)`,
      };
    if ([...read.reactants, ...read.products].map((s) => s.coefficient).reduce(gcd) !== 1)
      return { problem: "needs the coefficients in their lowest whole numbers" };
    const [m1, m2] = read.reactants.map((r) => r.moles);
    if (Math.max(m1, m2) > MOST_RATIO * Math.min(m1, m2))
      return {
        problem: `has one amount more than ${MOST_RATIO} times the other, too unequal to draw to scale`,
      };
    const problems = fits(read);
    if (problems.length) return { problem: `does not fit: ${problems[0]}` };
    return { brief: read };
  },
  draw(b) {
    const bars = b.reactants.map((r) => `${r.formula} ${amountOf(r.moles)}`).join(" and ");
    return {
      svg: drawParts(H, layout(b)),
      alt: `The equation ${equationOf(b)}, and under it a bar for each reactant's amount at the start, drawn on one mole scale: ${bars}.`,
    };
  },
  check(b, d, t) {
    const out: string[] = [];
    if (d.H !== H) out.push(`The canvas is ${d.H} high; the figure is ${H}`);
    out.push(...partProblems(layout(b), d, t));
    // The equation written at the top balances, read back atom by atom.
    const arrow = t.pieces().find((p) => p.text === "→");
    const top = arrow && {
      text: t
        .pieces()
        .filter((p) => t.near(p.y, arrow.y, 1))
        .sort((p, q) => p.box.x0 - q.box.x0)
        .map((p) => p.text)
        .join(" "),
    };
    if (!top) out.push("The equation's arrow is not written");
    else {
      const sides = top.text.split(" → ").map((s) =>
        s.split(" + ").map((x) => {
          const m = /^(\d*)(.*)$/.exec(x)!;
          return { coefficient: Number(m[1] || 1), formula: m[2] };
        }),
      );
      if (sides.length !== 2 || sides.flat().some((s) => !atomsOf(s.formula)))
        out.push(`The equation "${top.text}" cannot be read`);
      else if (imbalance({ reactants: sides[0] as never, products: sides[1] as never }).length)
        out.push(`The equation "${top.text}" does not balance`);
    }
    // Each bar's length, read on the drawing's own scale, is its reactant's amount.
    const { ticks, bars } = readBars(d, t);
    if (ticks.length < 3 || ticks[0].v !== 0) {
      out.push("The mole scale needs its numbers, from 0");
      return out;
    }
    const last = ticks[ticks.length - 1];
    const per = (last.x - ticks[0].x) / last.v;
    for (const k of ticks)
      if (!t.near(k.x, ticks[0].x + k.v * per, 1))
        out.push(`The scale's number ${k.v} is not evenly placed`);
    if (bars.length !== 2) out.push(`The figure has ${bars.length} bars; it should have 2`);
    for (const bar of bars) {
      const r = b.reactants.find((r) => r.formula === bar.name);
      if (!r) {
        out.push(`The bar at ${t.at(bar.at)} has no reactant's name beside it`);
        continue;
      }
      if (!t.near(bar.left, ticks[0].x, 1)) out.push(`The ${r.formula} bar does not start at 0`);
      const read = (bar.right - ticks[0].x) / per;
      if (Math.abs(read - r.moles) * per > 1)
        out.push(
          `The ${r.formula} bar reads ${t.fmt(read)} mol on the scale; the brief has ${label(r.moles)} mol`,
        );
      if (bar.amount !== amountOf(r.moles))
        out.push(
          `The ${r.formula} bar is marked "${bar.amount ?? "nothing"}"; the brief has ${amountOf(r.moles)}`,
        );
    }
    return out;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "Hydrogen reacts with oxygen to make water. The diagram shows the amounts of hydrogen and oxygen at the start. Which reactant is in excess, and how many moles of it are left when the reaction stops?",
      brief: {
        kind: "stoichiometry-bar",
        reactants: [
          { formula: "H₂", coefficient: 2, moles: 3 },
          { formula: "O₂", coefficient: 1, moles: 2 },
        ],
        products: [{ formula: "H₂O", coefficient: 2 }],
      },
    },
    {
      subject: "chemistry",
      question:
        "In an experiment, nitrogen and hydrogen were mixed in the amounts shown, and 2.4 mol of ammonia was obtained. Calculate the percentage yield of ammonia.",
      brief: {
        kind: "stoichiometry-bar",
        reactants: [
          { formula: "N₂", coefficient: 1, moles: 2 },
          { formula: "H₂", coefficient: 3, moles: 4.5 },
        ],
        products: [{ formula: "NH₃", coefficient: 2 }],
      },
    },
    {
      subject: "chemistry",
      question:
        "A student adds magnesium ribbon to hydrochloric acid. The diagram shows the amount of each reactant. Calculate the volume of hydrogen, in dm³, made at room temperature and pressure. (One mole of any gas occupies 24 dm³.)",
      brief: {
        kind: "stoichiometry-bar",
        reactants: [
          { formula: "Mg", coefficient: 1, moles: 0.15 },
          { formula: "HCl", coefficient: 2, moles: 0.25 },
        ],
        products: [
          { formula: "MgCl₂", coefficient: 1 },
          { formula: "H₂", coefficient: 1 },
        ],
      },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    // Real reactions as [formula, coefficient]: two reactants, then the products.
    const reactions: [string, number][][] = [
      [
        ["H₂", 2],
        ["O₂", 1],
        ["H₂O", 2],
      ],
      [
        ["N₂", 1],
        ["H₂", 3],
        ["NH₃", 2],
      ],
      [
        ["Mg", 1],
        ["HCl", 2],
        ["MgCl₂", 1],
        ["H₂", 1],
      ],
      [
        ["Mg", 2],
        ["O₂", 1],
        ["MgO", 2],
      ],
      [
        ["CH₄", 1],
        ["O₂", 2],
        ["CO₂", 1],
        ["H₂O", 2],
      ],
      [
        ["Ca(OH)₂", 1],
        ["HCl", 2],
        ["CaCl₂", 1],
        ["H₂O", 2],
      ],
      [
        ["Na", 2],
        ["Cl₂", 1],
        ["NaCl", 2],
      ],
      [
        ["Zn", 1],
        ["H₂SO₄", 1],
        ["ZnSO₄", 1],
        ["H₂", 1],
      ],
      [
        ["Al", 2],
        ["Cl₂", 3],
        ["AlCl₃", 2],
      ],
      [
        ["Fe₂O₃", 1],
        ["CO", 3],
        ["Fe", 2],
        ["CO₂", 3],
      ],
      [
        ["C₃H₈", 1],
        ["O₂", 5],
        ["CO₂", 3],
        ["H₂O", 4],
      ],
      [
        ["Fe", 4],
        ["O₂", 3],
        ["Fe₂O₃", 2],
      ],
      [
        ["NaOH", 2],
        ["H₂SO₄", 1],
        ["Na₂SO₄", 1],
        ["H₂O", 2],
      ],
      [
        ["Al(OH)₃", 1],
        ["HCl", 3],
        ["AlCl₃", 1],
        ["H₂O", 3],
      ],
    ];
    const reaction = pick(reactions).map(([formula, coefficient]) => ({ formula, coefficient }));
    // Now and then a coefficient changed, which no longer balances.
    if (r() < 0.08) reaction[Math.floor(r() * reaction.length)].coefficient += 1;
    // An amount, then the other as a share of it: now and then too unequal, or 0.125 mol, which read refuses.
    const first = pick([0.04, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 3, 5, 10, 20, 0.125]);
    const moles = [
      first,
      Number((first * pick([0.5, 0.6, 0.75, 1, 1.2, 1.5, 2, 3, 4, 10])).toFixed(4)),
    ];
    const plainDigits = r() < 0.2;
    const written = (f: string) => (plainDigits ? plain(f) : f);
    return {
      kind: "stoichiometry-bar",
      reactants: reaction
        .slice(0, 2)
        .map((s, i) => ({ ...s, formula: written(s.formula), moles: moles[i] })),
      products: reaction.slice(2).map((s) => ({ ...s, formula: written(s.formula) })),
    };
  },
};
