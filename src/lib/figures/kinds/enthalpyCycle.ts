/**
 * A Hess's law enthalpy cycle: the reactants and products across the top with
 * the reaction's arrow between them, and the elements (a formation cycle) or
 * the combustion products (a combustion cycle) at the bottom. The three
 * corners are read as formulae and their atoms balanced; the side arrows'
 * directions follow from the kind of cycle (up from the elements, down to the
 * combustion products), and every value is a number with its sign or a
 * letter the question asks for. When all three are given they obey Hess's law.
 */
import { ARROW_DEFS, TEXT_SIZE, textWidth } from "../figure";
import type { Pt } from "../figureCheck";
import { label, svgOf } from "../figureSvg";
import { isAskedLetter, printsExactly } from "./checked";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

/** A value in kJ mol⁻¹, or the letter the question asks for. */
type Value = number | string;

export type EnthalpyCycleBrief = {
  kind: "enthalpy-cycle";
  cycle: "formation" | "combustion";
  /** Each corner as formulae with coefficients and state symbols: "CaO(s) + CO₂(g)". */
  reactants: string;
  products: string;
  /** The elements (formation) or the combustion products (combustion). */
  bottom: string;
  /** The reaction's enthalpy change, reactants to products. */
  main: Value;
  /** The left arrow's: the reactants' enthalpy of formation or of combustion. */
  left: Value;
  /** The right arrow's: the products'. */
  right: Value;
};

const H = 240;
const TOP = 64;
const BOTTOM = H - 22;
const TEXT = TEXT_SIZE["qf-text"]!;
const UNIT = "kJ mol⁻¹";

// ── Formulae ────────────────────────────────────────────────────────────────

const ELEMENTS = (
  "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr " +
  "Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm " +
  "Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn"
).split(" ");
const DIATOMIC: Record<string, string> = {
  H: "g",
  N: "g",
  O: "g",
  F: "g",
  Cl: "g",
  Br: "l",
  I: "s",
};
const GASES = ["He", "Ne", "Ar", "Kr", "Xe", "Rn"];
/** An element as it is in its standard state: O₂(g), Br₂(l), C(s), Hg(l). */
const standard = (el: string) =>
  DIATOMIC[el]
    ? `${el}₂(${DIATOMIC[el]})`
    : `${el}(${GASES.includes(el) ? "g" : el === "Hg" ? "l" : "s"})`;
/** What a compound burns to, here: carbon dioxide, liquid water, sulfur dioxide and nitrogen. */
const BURNT = ["CO₂(g)", "H₂O(l)", "SO₂(g)", "N₂(g)"];

const SUB = "₀₁₂₃₄₅₆₇₈₉";
const plain = (s: string) => s.replace(/[₀-₉]/g, (c) => String(SUB.indexOf(c)));
type Term = { coef: number; written: string; formula: string; atoms: Map<string, number> };
type Side = { written: string; terms: Term[]; atoms: Map<string, number> };

/** A formula's atoms, groups in brackets multiplied out: Ca(OH)2 → Ca 1, O 2, H 2. */
function atomsOf(f: string): Map<string, number> | null {
  const stack: Map<string, number>[] = [new Map()];
  const add = (m: Map<string, number>, el: string, n: number) => m.set(el, (m.get(el) ?? 0) + n);
  let i = 0;
  while (i < f.length) {
    const rest = f.slice(i);
    const el = /^([A-Z][a-z]?)(\d*)/.exec(rest);
    if (el) {
      if (!ELEMENTS.includes(el[1])) return null;
      add(stack[stack.length - 1], el[1], el[2] ? Number(el[2]) : 1);
      i += el[0].length;
    } else if (rest[0] === "(") {
      stack.push(new Map());
      i++;
    } else {
      const close = /^\)(\d*)/.exec(rest);
      if (!close || stack.length < 2) return null;
      const group = stack.pop()!;
      for (const [k, v] of group)
        add(stack[stack.length - 1], k, v * (close[1] ? Number(close[1]) : 1));
      i += close[0].length;
    }
  }
  return stack.length === 1 && stack[0].size ? stack[0] : null;
}

/** One corner read: terms joined by "+", each "2CO₂(g)" or "1.5O₂(g)"; null when it is not chemistry. */
export function readSide(v: unknown): Side | null {
  if (typeof v !== "string" || !v.trim()) return null;
  const terms: Term[] = [];
  for (const raw of plain(v).split("+")) {
    const m = /^\s*(\d+(?:\.\d+)?)?\s*([A-Za-z()\d]+)\((s|l|g|aq)\)\s*$/.exec(raw);
    if (!m) return null;
    const coef = m[1] ? Number(m[1]) : 1;
    if (!(coef > 0) || !printsExactly(coef)) return null;
    const atoms = atomsOf(m[2]);
    if (!atoms) return null;
    const formula = `${m[2].replace(/\d/g, (c) => SUB[Number(c)])}(${m[3]})`;
    terms.push({ coef, formula, written: `${m[1] ? label(coef) : ""}${formula}`, atoms });
  }
  const atoms = new Map<string, number>();
  for (const t of terms)
    for (const [k, n] of t.atoms) atoms.set(k, (atoms.get(k) ?? 0) + n * t.coef);
  return { written: terms.map((t) => t.written).join(" + "), terms, atoms };
}

/** The elements two sides differ in, leaving out any in `except`. */
function unbalanced(a: Side, b: Side, except: string[] = []): string[] {
  const all = new Set([...a.atoms.keys(), ...b.atoms.keys()]);
  return [...all].filter(
    (el) =>
      !except.includes(el) && Math.abs((a.atoms.get(el) ?? 0) - (b.atoms.get(el) ?? 0)) > 1e-9,
  );
}

// ── Values ──────────────────────────────────────────────────────────────────

/** A value as printed, with its sign: "+178", "−1207". */
const signed = (v: number) => `${v > 0 ? "+" : ""}${label(v)}`;
const isValue = (v: unknown): v is Value =>
  isAskedLetter(v) || (printsExactly(v) && v !== 0 && Math.abs(v) < 100000);

/**
 * The reaction's enthalpy change from the two side arrows by Hess's law. A
 * formation cycle goes reactants → elements (−left) → products (+right); a
 * combustion cycle goes reactants → combustion products (+left) → products (−right).
 */
export function hessDeltaH(cycle: EnthalpyCycleBrief["cycle"], left: number, right: number) {
  return cycle === "formation" ? right - left : left - right;
}

// ── Layout ──────────────────────────────────────────────────────────────────

const width = (s: string) => textWidth(s, TEXT);
/** The x where a line from a to b crosses height y. */
const xAt = (a: Pt, b: Pt, y: number) => a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);

function layout(b: EnthalpyCycleBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const asked = (v: Value) => typeof v === "string";
  const [wr, wp, wb] = [b.reactants, b.products, b.bottom].map(width);
  words.push(
    { text: b.reactants, cls: "qf-text", x: 12, y: TOP, anchor: "start", name: "reactants" },
    { text: b.products, cls: "qf-text", x: 348, y: TOP, anchor: "end", name: "products" },
    { text: b.bottom, cls: "qf-text", x: 180, y: BOTTOM, anchor: "middle", name: "bottom corner" },
  );
  // The reaction's arrow, between the two top corners, its value above it.
  const [m0, m1] = [12 + wr + 10, 348 - wp - 10];
  marks.push({
    name: "reaction arrow",
    tag: "line",
    cls: asked(b.main) ? "qf-data" : "qf-line",
    pts: [
      [m0, TOP - 5],
      [m1, TOP - 5],
    ],
    head: "end",
  });
  words.push({
    text: asked(b.main) ? (b.main as string) : `${signed(b.main as number)} ${UNIT}`,
    cls: asked(b.main) ? "qf-strong" : "qf-text",
    x: (m0 + m1) / 2,
    y: TOP - 24,
    anchor: "middle",
    name: "reaction's value",
  });
  // The side arrows, from under each top corner to the bottom corner's ends.
  const up = b.cycle === "formation";
  const sides: [Value, Pt, Pt, "left" | "right"][] = [
    [b.left, [12 + wr / 2, TOP + 12], [Math.min(180 - wb / 2 + 14, 125), BOTTOM - 20], "left"],
    [b.right, [348 - wp / 2, TOP + 12], [Math.max(180 + wb / 2 - 14, 235), BOTTOM - 20], "right"],
  ];
  // Each value beside its arrow, the number over the unit: inside the cycle when both fit
  // there, else each outside its arrow where the canvas has room.
  const placed = sides.map(([v, top, bottom]) => {
    const lines = asked(v) ? [v as string] : [signed(v as number), UNIT];
    const y0 = (top[1] + bottom[1]) / 2 - 4 - 9 * lines.length;
    const xs = [xAt(top, bottom, y0), xAt(top, bottom, y0 + 18 * lines.length + 4)];
    return { lines, y0, xs, w: Math.max(...lines.map(width)) };
  });
  const [pl, pr] = placed;
  const both = Math.max(...pl.xs) + 10 + pl.w + 4 <= Math.min(...pr.xs) - 10 - pr.w;
  const within = [
    both || Math.min(...pl.xs) - 10 - pl.w < 4,
    both || Math.max(...pr.xs) + 10 + pr.w > 356,
  ];
  for (const [i, [v, top, bottom, side]] of sides.entries()) {
    const inside = within[i];
    marks.push({
      name: `${side} arrow`,
      tag: "line",
      cls: asked(v) ? "qf-data" : "qf-line",
      pts: up ? [bottom, top] : [top, bottom],
      head: "end",
    });
    const { lines, y0, xs } = placed[i];
    // Inside, the left value starts right of its arrow; outside, it ends left of it.
    const right = (side === "left") === inside;
    lines.forEach((text, k) =>
      words.push({
        text,
        cls: asked(v) ? "qf-strong" : "qf-text",
        x: right ? Math.max(...xs) + 10 : Math.min(...xs) - 10,
        y: y0 + 13 + 18 * k,
        anchor: right ? "start" : "end",
        name: `${side} arrow's value`,
      }),
    );
  }
  return { marks, words };
}

/** A value as the drawing writes it: its sign and number, with its unit on the same line or the next. */
const NUMBER = /^([+−])([\d.]+)(?: kJ mol⁻¹)?$/;

/** The writing of a value, as words and the alt text say it. */
const said = (v: Value) => (typeof v === "string" ? v : `${signed(v)} ${UNIT}`);

export const enthalpyCycle: FigureKind<EnthalpyCycleBrief> = {
  kind: "enthalpy-cycle",
  name: "a Hess's law enthalpy cycle",
  guide:
    'cycle: "formation" (the elements at the bottom, the side arrows pointing up from them) or "combustion" (the combustion products at the bottom, the side arrows pointing down to them); reactants, products, bottom: formulae with coefficients and state symbols joined by " + " ("CaO(s) + CO₂(g)", "1.5O₂(g)"), at most 28 characters, whose atoms balance (a formation bottom is the elements in their standard states; a combustion bottom is CO₂(g), H₂O(l), SO₂(g) or N₂(g), balancing every element but oxygen); main, left, right: each arrow\'s value in kJ mol⁻¹ with its sign (left is the reactants\' enthalpy of formation or combustion, right the products\'), or one letter for the value the question asks for. Values all given must obey Hess\'s law exactly.',
  read(b, fits) {
    if (b.cycle !== "formation" && b.cycle !== "combustion")
      return { problem: 'needs cycle "formation" or "combustion"' };
    const [r, p, bottom] = [b.reactants, b.products, b.bottom].map(readSide);
    if (!r || !p || !bottom)
      return {
        problem:
          'needs reactants, products and bottom as formulae with state symbols joined by " + ", such as "CaO(s) + CO₂(g)"',
      };
    if ([r, p, bottom].some((s) => [...s.written].length > 28))
      return { problem: "has a corner longer than 28 characters" };
    if (unbalanced(r, p).length)
      return { problem: `does not balance in ${unbalanced(r, p).join(", ")}` };
    if (r.written === p.written) return { problem: "has the same reactants and products" };
    if (b.cycle === "formation") {
      if (
        bottom.terms.some(
          (t) => t.atoms.size !== 1 || t.formula !== standard([...t.atoms.keys()][0]),
        )
      )
        return {
          problem:
            "needs the elements at the bottom in their standard states, such as O₂(g) and C(s)",
        };
      if (unbalanced(r, bottom).length)
        return {
          problem: `has elements that do not balance the reactants in ${unbalanced(r, bottom).join(", ")}`,
        };
    } else {
      if (bottom.terms.some((t) => !BURNT.includes(t.formula)))
        return {
          problem: "needs the combustion products at the bottom: CO₂(g), H₂O(l), SO₂(g) or N₂(g)",
        };
      for (const side of [r, p])
        if (unbalanced(side, bottom, ["O"]).length)
          return {
            problem: `has combustion products that do not balance in ${unbalanced(side, bottom, ["O"]).join(", ")}`,
          };
    }
    const [main, left, right] = [b.main, b.left, b.right].map((v) =>
      typeof v === "string" ? v.trim() : v,
    );
    if (![main, left, right].every(isValue))
      return {
        problem:
          "needs main, left and right each a value in kJ mol⁻¹ (not 0, at most 2 decimal places) or one letter",
      };
    const letters = [main, left, right].filter((v) => typeof v === "string");
    if (new Set(letters).size !== letters.length)
      return { problem: "gives two values the same letter" };
    if (typeof main === "number" && typeof left === "number" && typeof right === "number") {
      const want = hessDeltaH(b.cycle, left, right);
      if (Math.abs(main - want) > 1e-6)
        return {
          problem: `breaks Hess's law: the side arrows give ${signed(want)} kJ mol⁻¹, not ${signed(main)}`,
        };
    }
    const brief: EnthalpyCycleBrief = {
      kind: "enthalpy-cycle",
      cycle: b.cycle,
      reactants: r.written,
      products: p.written,
      bottom: bottom.written,
      main: main as Value,
      left: left as Value,
      right: right as Value,
    };
    if (348 - width(p.written) - 10 - (12 + width(r.written) + 10) < 40)
      return {
        problem: "has reactants and products too long to fit side by side with an arrow between",
      };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const way = b.cycle === "formation" ? "up from" : "down to";
    return {
      svg: svgOf(H, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `An enthalpy cycle: ${b.reactants} to ${b.products} across the top, marked ${said(b.main)}; arrows point ${way} ${b.bottom} at the bottom, marked ${said(b.left)} on the left and ${said(b.right)} on the right.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    const out = heldToLayout(marks, words, d, t, "enthalpy cycle");
    if (d.H !== H) out.push(`The canvas is ${d.H} high; the cycle is ${H}`);
    // Read off the drawing: the three arrows, which way each points, and the value beside each.
    const arrows = d.arrows.filter((a) => a.end && !a.start);
    const across = arrows.filter((a) => Math.abs(a.to[1] - a.from[1]) < 1);
    const sides = arrows
      .filter((a) => Math.abs(a.to[1] - a.from[1]) >= 1)
      .sort((p, q) => p.from[0] + p.to[0] - q.from[0] - q.to[0]);
    if (across.length !== 1 || sides.length !== 2)
      return [...out, "The cycle needs one arrow across the top and one down each side"];
    const main = across[0];
    if (main.to[0] < main.from[0])
      out.push("The reaction arrow points from the products to the reactants");
    const goesUp = sides.map((a) => a.to[1] < a.from[1]);
    const want = b.cycle === "formation";
    sides.forEach((_, i) => {
      if (goesUp[i] !== want)
        out.push(
          `The ${i ? "right" : "left"} arrow points ${goesUp[i] ? "up" : "down"}; in a ${b.cycle} cycle it points ${want ? "up from the elements" : "down to the combustion products"}`,
        );
    });
    const valueBeside = (a: (typeof arrows)[number]) => {
      const mid: Pt = [(a.from[0] + a.to[0]) / 2, (a.from[1] + a.to[1]) / 2];
      const near = t
        .pieces()
        .map((p) => ({ p, gap: Math.hypot(p.x - mid[0], p.y - mid[1]) }))
        .filter(({ p }) => NUMBER.test(p.text) || isAskedLetter(p.text))
        .sort((x, y) => x.gap - y.gap)[0];
      const m = near && NUMBER.exec(near.p.text);
      return m ? (m[1] === "−" ? -1 : 1) * Number(m[2]) : null;
    };
    const [top, l, r] = [main, sides[0], sides[1]].map(valueBeside);
    if (top !== null && l !== null && r !== null) {
      // Hess's law along the arrows as drawn: reactants → bottom → products.
      const route = (goesUp[0] ? -l : l) + (goesUp[1] ? r : -r);
      if (Math.abs(route - top) > 1e-6)
        out.push(
          `The arrows as drawn give ${signed(route)} ${UNIT} for the reaction; it is marked ${signed(top)} ${UNIT}`,
        );
    }
    return out;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "Use the enthalpy cycle and the enthalpies of formation shown to calculate the enthalpy change, x, for the thermal decomposition of calcium carbonate.",
      brief: {
        kind: "enthalpy-cycle",
        cycle: "formation",
        reactants: "CaCO₃(s)",
        products: "CaO(s) + CO₂(g)",
        bottom: "Ca(s) + C(s) + 1.5O₂(g)",
        main: "x",
        left: -1207,
        right: -1029,
      },
    },
    {
      subject: "chemistry",
      question:
        "The enthalpy cycle is for the hydrogenation of ethene. Use the enthalpies of combustion shown to calculate the enthalpy change of reaction, x.",
      brief: {
        kind: "enthalpy-cycle",
        cycle: "combustion",
        reactants: "C₂H₄(g) + H₂(g)",
        products: "C₂H₆(g)",
        bottom: "2CO₂(g) + 3H₂O(l)",
        main: "x",
        left: -1697,
        right: -1560,
      },
    },
    {
      subject: "chemistry",
      question:
        "The enthalpy of formation of methane cannot be measured directly. Use the cycle to calculate the enthalpy of combustion of methane, y.",
      brief: {
        kind: "enthalpy-cycle",
        cycle: "combustion",
        reactants: "C(s) + 2H₂(g)",
        products: "CH₄(g)",
        bottom: "CO₂(g) + 2H₂O(l)",
        main: -75,
        left: -965,
        right: "y",
      },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    // Real reactions: [reactants, products, elements, combustion products or null].
    const reaction = pick([
      ["CaCO₃(s)", "CaO(s) + CO₂(g)", "Ca(s) + C(s) + 1.5O₂(g)", null],
      ["MgCO₃(s)", "MgO(s) + CO₂(g)", "Mg(s) + C(s) + 1.5O₂(g)", null],
      ["C₂H₄(g) + H₂(g)", "C₂H₆(g)", "2C(s) + 3H₂(g)", "2CO₂(g) + 3H₂O(l)"],
      ["C(s) + 2H₂(g)", "CH₄(g)", null, "CO₂(g) + 2H₂O(l)"],
      ["C₂H₄(g) + H₂O(g)", "C₂H₅OH(l)", "2C(s) + 3H₂(g) + 0.5O₂(g)", "2CO₂(g) + 3H₂O(l)"],
      ["Fe₂O₃(s) + 3CO(g)", "2Fe(s) + 3CO₂(g)", "2Fe(s) + 3C(s) + 3O₂(g)", null],
      ["2C(s) + 3H₂(g)", "C₂H₆(g)", null, "2CO₂(g) + 3H₂O(l)"],
      ["CH₄(g) + 0.5O₂(g)", "CH₃OH(l)", null, "CO₂(g) + 2H₂O(l)"],
    ] as const);
    const cycle =
      reaction[3] === null
        ? "formation"
        : reaction[2] === null
          ? "combustion"
          : pick(["formation", "combustion"] as const);
    const value = () => -((r() < 0.5 ? Math.floor(r() * 30000) / 10 : Math.floor(r() * 3000)) + 1);
    const [left, right] = [value(), value()];
    const values: Value[] = [hessDeltaH(cycle, left, right), left, right].map((v) =>
      Number(v.toFixed(2)),
    );
    const hide = Math.floor(r() * 4);
    if (hide < 3) values[hide] = pick(["x", "y", "z"]);
    return {
      kind: "enthalpy-cycle",
      cycle,
      reactants: reaction[0],
      products: reaction[1],
      bottom: cycle === "formation" ? reaction[2] : reaction[3],
      main: values[0],
      left: values[1],
      right: values[2],
    };
  },
};
