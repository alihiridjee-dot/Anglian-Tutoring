/**
 * Crude oil separated in a fractionating column: a plain tall column, crude
 * oil piped in near the bottom, and one outlet on the right for each
 * fraction, evenly spaced. The fractions, their order down the column and
 * their boiling ranges are the code's own table; a brief only picks which
 * fractions to show and which to hide behind a letter. The checker reads the
 * labels' heights off the drawing and holds their order to the table's.
 */
import { isAskedLetter } from "./checked";
import type { FigureKind } from "./kind";
import { centred } from "./marks";
import { drawParts, partProblems, type Part } from "./parts";

/**
 * The fractions from the top of the column down: typical boiling ranges in
 * °C (null where a range is open) and chain lengths in carbon atoms. Textbooks
 * differ by a few tens of degrees; these keep one consistent, rising order.
 */
export const FRACTIONS = [
  { key: "refinery-gases", name: "refinery gases", boils: [null, 25], carbons: [1, 4] },
  { key: "petrol", name: "petrol", boils: [25, 75], carbons: [5, 10] },
  { key: "naphtha", name: "naphtha", boils: [75, 150], carbons: [8, 12] },
  { key: "kerosene", name: "kerosene", boils: [150, 240], carbons: [10, 16] },
  { key: "diesel-oil", name: "diesel oil", boils: [240, 300], carbons: [14, 20] },
  { key: "fuel-oil", name: "fuel oil", boils: [300, 350], carbons: [20, 40] },
  { key: "bitumen", name: "bitumen", boils: [350, null], carbons: [40, null] },
] as const;
type Key = (typeof FRACTIONS)[number]["key"];
const KEYS = FRACTIONS.map((f) => f.key) as readonly string[];
/** Other names a writer may use for a fraction. */
const ALIASES: Record<string, Key> = {
  lpg: "refinery-gases",
  "refinery-gas": "refinery-gases",
  gasoline: "petrol",
  "gas-oil": "diesel-oil",
  diesel: "diesel-oil",
};
/** The column's temperature at its top and at its bottom, in °C. */
export const COLUMN_TOP = 25;
export const COLUMN_BOTTOM = 350;

export type FractionatingColumnBrief = {
  kind: "fractionating-column";
  /** 4 to 6 fraction keys, in the table's order once read. */
  fractions: Key[];
  /** A letter in place of each fraction the question asks about. */
  letters: Partial<Record<Key, string>>;
  show: "names" | "names-and-temps";
  /** The column's temperature written at its top and bottom. */
  columnTemps: boolean;
};

const H = 260;
const COL = { x0: 80, x1: 120, y0: 16, y1: 244 };
const OUTLET = 24;
const LABEL_X = COL.x1 + OUTLET + 6;
const [FIRST, LAST] = [36, 196];
const INLET_Y = 224;

const rangeOf = (f: (typeof FRACTIONS)[number]) => {
  const [lo, hi] = f.boils;
  return lo == null ? `under ${hi} °C` : hi == null ? `over ${lo} °C` : `${lo}–${hi} °C`;
};
const fraction = (k: Key) => FRACTIONS.find((f) => f.key === k)!;
/** What is written at a fraction's outlet: its letter, its name, or its name and range. */
const labelOf = (b: FractionatingColumnBrief, k: Key) =>
  b.letters[k] ??
  (b.show === "names" ? fraction(k).name : `${fraction(k).name} ${rangeOf(fraction(k))}`);

function layout(b: FractionatingColumnBrief): Part[] {
  const n = b.fractions.length;
  const parts: Part[] = [
    {
      what: "column",
      el: "rect",
      cls: "qf-line",
      pts: [
        [COL.x0, COL.y0],
        [COL.x1, COL.y1],
      ],
    },
    {
      what: "crude oil inlet",
      el: "line",
      cls: "qf-line",
      heads: "end",
      pts: [
        [12, INLET_Y],
        [COL.x0, INLET_Y],
      ],
    },
    {
      what: "crude oil label",
      el: "text",
      cls: "qf-text",
      pts: [[42, INLET_Y - 12]],
      anchor: "middle",
      lines: ["crude oil"],
    },
  ];
  b.fractions.forEach((k, i) => {
    const y = FIRST + ((LAST - FIRST) * i) / (n - 1);
    const text = labelOf(b, k);
    const cls = b.letters[k] ? "qf-strong" : "qf-text";
    parts.push(
      {
        what: `outlet for ${b.letters[k] ? `fraction ${text}` : fraction(k).name}`,
        el: "line",
        cls: "qf-line",
        heads: "end",
        pts: [
          [COL.x1, y],
          [COL.x1 + OUTLET, y],
        ],
      },
      {
        what: `label at outlet ${i + 1}`,
        el: "text",
        cls,
        pts: [[LABEL_X, y + centred(text, cls).drop]],
        anchor: "start",
        lines: [text],
      },
    );
  });
  if (b.columnTemps)
    for (const [v, y] of [
      [COLUMN_TOP, 36],
      [COLUMN_BOTTOM, 190],
    ])
      parts.push({
        what: `column temperature ${v} °C`,
        el: "text",
        cls: "qf-text",
        pts: [[COL.x0 - 8, y]],
        anchor: "end",
        lines: [`${v} °C`],
      });
  return parts;
}

export const fractionatingColumn: FigureKind<FractionatingColumnBrief> = {
  kind: "fractionating-column",
  name: "a fractionating column for crude oil",
  guide:
    'fractions: 4 to 6 of "refinery-gases", "petrol", "naphtha", "kerosene", "diesel-oil", "fuel-oil", "bitumen" (the website puts them in their real order down the column); letters: {} or a letter for each fraction the question asks about, written at its outlet instead of its name ({"kerosene": "X"}); show: "names" or "names-and-temps" (each named fraction with its typical boiling range); columnTemps: true to write the column\'s temperature at its top and bottom. The website draws the column, the crude oil going in near the bottom and an outlet for each fraction; it writes no chain lengths, uses or trends.',
  read(b) {
    if (!Array.isArray(b.fractions) || b.fractions.length < 4 || b.fractions.length > 6)
      return { problem: "needs 4 to 6 fractions" };
    const keys: Key[] = [];
    for (const raw of b.fractions) {
      if (typeof raw !== "string")
        return { problem: `needs each fraction as its key alone, one of ${KEYS.join(", ")}` };
      const k =
        typeof raw === "string"
          ? raw
              .trim()
              .toLowerCase()
              .replace(/[\s_]+/g, "-")
          : "";
      const key = (ALIASES[k] ?? k) as Key;
      if (!KEYS.includes(key))
        return { problem: `has "${String(raw)}", which is not one of ${KEYS.join(", ")}` };
      if (keys.includes(key)) return { problem: `has ${key} twice` };
      keys.push(key);
    }
    keys.sort((p, q) => KEYS.indexOf(p) - KEYS.indexOf(q));
    const letters = (b.letters ?? {}) as Record<string, unknown>;
    if (typeof letters !== "object" || Array.isArray(letters))
      return { problem: "needs letters, {} for none" };
    const read: FractionatingColumnBrief = {
      kind: "fractionating-column",
      fractions: keys,
      letters: {},
      show: b.show as FractionatingColumnBrief["show"],
      columnTemps: b.columnTemps === true,
    };
    for (const [raw, l] of Object.entries(letters)) {
      const k = (ALIASES[raw] ?? raw) as Key;
      if (!keys.includes(k)) return { problem: `has a letter for ${raw}, which is not shown` };
      if (!isAskedLetter(l) || /[a-z₀-₉]/.test(l))
        return { problem: "needs each letter one capital letter, such as A or X" };
      if (Object.values(read.letters).includes(l)) return { problem: `uses the letter ${l} twice` };
      read.letters[k] = l;
    }
    if (read.show !== "names" && read.show !== "names-and-temps")
      return { problem: 'needs show "names" or "names-and-temps"' };
    if (b.columnTemps != null && typeof b.columnTemps !== "boolean")
      return { problem: "needs columnTemps true or false" };
    return { brief: read };
  },
  draw(b) {
    const list = b.fractions.map((k) =>
      b.letters[k]
        ? `fraction ${b.letters[k]}`
        : b.show === "names"
          ? fraction(k).name
          : `${fraction(k).name} (${rangeOf(fraction(k))})`,
    );
    const temps = b.columnTemps
      ? ` The column is at ${COLUMN_TOP} °C at the top and ${COLUMN_BOTTOM} °C at the bottom.`
      : "";
    return {
      svg: drawParts(H, layout(b)),
      alt: `A fractionating column, with crude oil going in near the bottom and ${b.fractions.length} outlets on the right. From the top down: ${list.join(", ")}.${temps}`,
    };
  },
  check(b, d, t) {
    const out: string[] = [];
    if (d.H !== H) out.push(`The canvas is ${d.H} high; the column is ${H}`);
    out.push(...partProblems(layout(b), d, t));
    // Read the outlets' labels off the drawing, top to bottom, and hold them to the table.
    const byLetter = new Map(Object.entries(b.letters).map(([k, l]) => [l, k as Key]));
    const read = t
      .pieces()
      .filter((p) => p.anchor === "start" && p.x > COL.x1)
      .sort((p, q) => p.y - q.y)
      .map((p) => {
        const k =
          byLetter.get(p.text) ??
          FRACTIONS.find(
            (f) =>
              !b.letters[f.key] &&
              p.text === (b.show === "names" ? f.name : `${f.name} ${rangeOf(f)}`),
          )?.key;
        if (!k)
          out.push(`"${p.text}" is not a fraction in the table, written as the brief shows it`);
        return k;
      })
      .filter((k): k is Key => !!k);
    const order = read.map((k) => KEYS.indexOf(k));
    if (order.some((v, i) => i > 0 && v <= order[i - 1]))
      out.push(
        `The fractions read ${read.join(", ")} down the column; the table's order is ${KEYS.join(", ")}`,
      );
    const missing = b.fractions.filter((k) => !read.includes(k));
    if (missing.length) out.push(`No outlet is labelled for ${missing.join(", ")}`);
    if (b.columnTemps) {
      const at = (v: number) => t.pieces().find((p) => p.text === `${v} °C`);
      const [top, bottom] = [at(COLUMN_TOP), at(COLUMN_BOTTOM)];
      if (!top || !bottom || top.y >= bottom.y)
        out.push(
          `The column must read ${COLUMN_TOP} °C at its top and ${COLUMN_BOTTOM} °C below it`,
        );
    }
    return out;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "The diagram shows a fractionating column used to separate crude oil. Fraction X is used as fuel for aircraft. Name fraction X.",
      brief: {
        kind: "fractionating-column",
        fractions: ["refinery-gases", "petrol", "kerosene", "diesel-oil", "bitumen"],
        letters: { kerosene: "X" },
        show: "names",
        columnTemps: false,
      },
    },
    {
      subject: "chemistry",
      question:
        "Use the diagram to explain why bitumen is collected at the bottom of the column and refinery gases at the top.",
      brief: {
        kind: "fractionating-column",
        fractions: ["refinery-gases", "petrol", "naphtha", "kerosene", "diesel-oil", "bitumen"],
        letters: {},
        show: "names-and-temps",
        columnTemps: true,
      },
    },
    {
      subject: "chemistry",
      question:
        "A, B and C are three fractions from crude oil. Which of these fractions has the highest viscosity? Give a reason for your answer.",
      brief: {
        kind: "fractionating-column",
        fractions: ["refinery-gases", "petrol", "kerosene", "diesel-oil", "fuel-oil"],
        letters: { petrol: "A", kerosene: "B", "fuel-oil": "C" },
        show: "names",
        columnTemps: false,
      },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    // Mostly 4 to 6 fractions, now and then 3 or 7, or a name off the table, which read refuses.
    const n = pick([3, 4, 4, 5, 5, 5, 6, 6, 7]);
    const shuffled = [...KEYS].sort(() => r() - 0.5).slice(0, n);
    if (r() < 0.05) shuffled[0] = "custard";
    const letters: Record<string, string> = {};
    const hidden = pick([0, 0, 1, 1, 2, 3]);
    shuffled.slice(0, hidden).forEach((k, i) => (letters[k] = "ABCX"[i]));
    return {
      kind: "fractionating-column",
      fractions: shuffled,
      letters,
      show: pick(["names", "names-and-temps"]),
      columnTemps: r() < 0.4,
    };
  },
};
