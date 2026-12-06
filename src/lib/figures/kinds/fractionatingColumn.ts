/**
 * Industrial fractional distillation column for crude oil.
 * Strictly enforces monotonically increasing boiling points from cool top
 * (short chains, low viscosity) to hot base (long chains, high viscosity).
 */
import { ARROW_DEFS } from "../figure";
import { svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type FractionEntry = {
  name: string;
  /** Representative condensation boiling point (°C); strictly increases top to bottom. */
  bpC: number;
};

export type FractionatingColumnBrief = {
  kind: "fractionating-column";
  /** 4–6 fractions ordered strictly from top (coolest) to bottom (hottest). */
  fractions: FractionEntry[];
};

/** Verifies boiling points increase strictly monotonically from top to bottom. */
export function verifyFractionOrder(fractions: FractionEntry[]): boolean {
  if (fractions.length < 3) return false;
  for (let i = 1; i < fractions.length; i++) {
    if (!(fractions[i].bpC > fractions[i - 1].bpC)) return false;
  }
  return true;
}

const H = 260;
const COL_X0 = 118;
const COL_X1 = 178;
const COL_Y0 = 24;
const COL_Y1 = 232;

function layout(b: FractionatingColumnBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];

  // Column outer shell
  marks.push({
    name: "fractionating tower",
    tag: "polygon",
    cls: "qf-box",
    pts: [
      [COL_X0, COL_Y0],
      [COL_X1, COL_Y0],
      [COL_X1, COL_Y1],
      [COL_X0, COL_Y1],
    ],
  });

  // Left-side temperature / chain-length gradient arrow (bottom hot -> top cool)
  marks.push({
    name: "temperature gradient arrow",
    tag: "line",
    cls: "qf-data",
    pts: [
      [100, 194],
      [100, 44],
    ],
    head: "end",
  });
  words.push({ text: "Cooler", cls: "qf-strong", x: 88, y: 48, anchor: "end" });
  words.push({ text: "Short chains", cls: "qf-small", x: 88, y: 66, anchor: "end" });
  words.push({ text: "Hotter", cls: "qf-strong", x: 88, y: 176, anchor: "end" });
  words.push({ text: "Long chains", cls: "qf-small", x: 88, y: 194, anchor: "end" });

  // Heated crude oil vapour inlet at base
  marks.push({
    name: "crude oil vapour inlet",
    tag: "line",
    cls: "qf-data2",
    pts: [
      [82, 220],
      [COL_X0, 220],
    ],
    head: "end",
  });
  words.push({ text: "Crude oil", cls: "qf-small", x: 76, y: 224, anchor: "end" });

  // Trays and right-side takeoff pipes evenly spaced top to bottom
  const n = b.fractions.length;
  const yStart = 42;
  const yEnd = 214;
  const step = n > 1 ? (yEnd - yStart) / (n - 1) : 0;

  b.fractions.forEach((f, i) => {
    const y = yStart + i * step;
    if (i > 0) {
      const trayY = y - step * 0.5;
      marks.push({
        name: `tray ${i}`,
        tag: "line",
        cls: "qf-thin",
        pts: [
          [COL_X0 + 6, trayY],
          [COL_X1 - 6, trayY],
        ],
      });
    }
    marks.push({
      name: `${f.name} takeoff pipe`,
      tag: "line",
      cls: "qf-line",
      pts: [
        [COL_X1, y],
        [COL_X1 + 26, y],
      ],
      head: "end",
    });
    words.push({
      text: `${f.name} (${f.bpC} °C)`,
      cls: "qf-small",
      x: COL_X1 + 32,
      y: y + 4,
      anchor: "start",
    });
  });

  return { marks, words };
}

export const fractionatingColumn: FigureKind<FractionatingColumnBrief> = {
  kind: "fractionating-column",
  name: "a fractional distillation column",
  guide: `  fractionating-column:
    {"kind":"fractionating-column","fractions":[{"name":"Refinery gas","bpC":25},{"name":"Petrol","bpC":70},{"name":"Kerosene","bpC":180},{"name":"Diesel","bpC":260},{"name":"Fuel oil","bpC":300},{"name":"Bitumen","bpC":350}]}
    Crude oil fractional distillation tower with 4–6 fractions. Code enforces strictly increasing boiling points from cool top to hot base.`,
  read(raw) {
    const b = raw as Partial<FractionatingColumnBrief>;
    if (!Array.isArray(b.fractions) || b.fractions.length < 4 || b.fractions.length > 6)
      return { problem: "fractions must contain 4–6 entries" };
    const clean: FractionEntry[] = [];
    for (const f of b.fractions) {
      if (!f || typeof f.name !== "string" || !f.name.trim() || f.name.trim().length > 13)
        return { problem: "each fraction name must be 1–13 chars" };
      if (typeof f.bpC !== "number" || f.bpC < -50 || f.bpC > 600)
        return { problem: "each bpC must be between -50 and 600 °C" };
      clean.push({ name: f.name.trim(), bpC: Math.round(f.bpC) });
    }
    if (!verifyFractionOrder(clean))
      return { problem: "fraction boiling points must increase strictly from top to bottom" };
    return { brief: { kind: "fractionating-column", fractions: clean } };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const list = b.fractions.map((f) => `${f.name} (${f.bpC} °C)`).join(", ");
    return {
      svg: svgOf(H, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `Fractional distillation column with temperature decreasing upward and fractions collected top to bottom: ${list}.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    const errs = heldToLayout(marks, words, d, t, "fractionating column");
    if (!verifyFractionOrder(b.fractions))
      errs.push("Boiling points must increase strictly from top to bottom");
    return errs;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "Explain how fractional distillation separates crude oil into fractions in the column shown, and compare the boiling point and viscosity of petrol with bitumen.",
      brief: {
        kind: "fractionating-column",
        fractions: [
          { name: "Refinery gas", bpC: 25 },
          { name: "Petrol", bpC: 70 },
          { name: "Kerosene", bpC: 180 },
          { name: "Diesel", bpC: 260 },
          { name: "Fuel oil", bpC: 300 },
          { name: "Bitumen", bpC: 350 },
        ],
      },
    },
  ],
  random(rng) {
    const presets: FractionatingColumnBrief[] = [
      {
        kind: "fractionating-column",
        fractions: [
          { name: "Refinery gas", bpC: 25 },
          { name: "Petrol", bpC: 70 },
          { name: "Kerosene", bpC: 180 },
          { name: "Diesel", bpC: 260 },
          { name: "Fuel oil", bpC: 300 },
          { name: "Bitumen", bpC: 350 },
        ],
      },
      {
        kind: "fractionating-column",
        fractions: [
          { name: "LPG gas", bpC: 20 },
          { name: "Naphtha", bpC: 110 },
          { name: "Diesel", bpC: 250 },
          { name: "Bitumen", bpC: 350 },
        ],
      },
    ];
    return presets[Math.floor(rng() * presets.length)];
  },
};
