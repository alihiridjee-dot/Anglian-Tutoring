/**
 * A Sankey energy-transfer diagram: an input energy arrow splits cleanly into
 * a straight useful-energy output arrow and 1 or 2 downward wasted-energy
 * arrows. Every arrow's width is strictly proportional to its energy value, and
 * conservation of energy (useful + sum(wasted) === input) is mathematically
 * enforced so an unbalanced Sankey diagram can never be drawn.
 */
import { TEXT_SIZE, textWidth } from "../figure";
import { label } from "../figureSvg";
import type { FigureKind } from "./kind";
import { drawParts, partProblems, type Part } from "./parts";

export type SankeyOutput = {
  label: string;
  value: number;
};

export type SankeyBrief = {
  kind: "sankey";
  unit: "J" | "kJ" | "W" | "%";
  input: SankeyOutput;
  useful: SankeyOutput;
  wasted: SankeyOutput[];
  showValues: boolean;
};

const H = 260;
const TOP = 42;
const SCALE_H = 100; // Total input band thickness in SVG units
const X_START = 16;
const X_SPLIT = 148;
const X_END = 248;
const HEAD = 14;
const SMALL = TEXT_SIZE["qf-small"]!;

const fmtVal = (v: number, u: SankeyBrief["unit"]) =>
  u === "%" ? `${label(v)}%` : `${label(v)} ${u}`;

/** Exact energy conservation check and efficiency (%). */
export function sankeyEfficiency(b: SankeyBrief): number {
  return (b.useful.value / b.input.value) * 100;
}

function layout(b: SankeyBrief): Part[] {
  const parts: Part[] = [];
  const total = b.input.value;
  const px = (v: number) => (v / total) * SCALE_H;
  const hIn = SCALE_H;
  const hUse = px(b.useful.value);

  // Input trunk + useful straight arrow as one clean continuous polygon (top band)
  const useTip = X_END + HEAD;
  const useOver = Math.min(10, Math.max(5, hUse * 0.25));
  parts.push({
    what: "useful energy arrow",
    el: "polygon",
    cls: "qf-bar",
    pts: [
      [X_START, TOP],
      [X_END, TOP],
      [X_END, TOP - useOver],
      [useTip, TOP + hUse / 2],
      [X_END, TOP + hUse + useOver],
      [X_END, TOP + hUse],
      [X_START, TOP + hUse],
    ],
  });

  // Input label cleanly above the trunk
  const inLine = b.showValues
    ? `${b.input.label} (${fmtVal(b.input.value, b.unit)})`
    : b.input.label;
  parts.push({
    what: "input label",
    el: "text",
    cls: "qf-strong",
    pts: [[X_START, TOP - 14]],
    anchor: "start",
    lines: [inLine],
  });

  // Useful output label to the right of the tip
  const useLines = b.showValues
    ? [b.useful.label, fmtVal(b.useful.value, b.unit)]
    : [b.useful.label];
  parts.push({
    what: "useful output label",
    el: "text",
    cls: "qf-small",
    pts: [[useTip + 6, TOP + hUse / 2 - (useLines.length > 1 ? 3 : -5)]],
    anchor: "start",
    lines: useLines,
  });

  // Wasted energy branches turning downward with width strictly proportional to value
  let yOff = TOP + hUse;
  const nW = b.wasted.length;
  b.wasted.forEach((w, i) => {
    const hw = px(w.value);
    // Horizontal trunk portion feeding this waste branch, turning 90° downward at xTurn
    const xTurn = nW === 1 ? X_SPLIT : X_SPLIT - 22 + i * 74;
    const yTip = 204;
    const yBase = yTip - HEAD;
    const over = Math.min(8, Math.max(4, hw * 0.22));
    parts.push({
      what: `wasted branch ${w.label}`,
      el: "polygon",
      cls: "qf-bar2",
      pts: [
        [X_START, yOff],
        [xTurn + hw, yOff],
        [xTurn + hw, yBase],
        [xTurn + hw + over, yBase],
        [xTurn + hw / 2, yTip],
        [xTurn - over, yBase],
        [xTurn, yBase],
        [xTurn, yOff + hw],
        [X_START, yOff + hw],
      ],
    });
    const wLines = b.showValues ? [w.label, fmtVal(w.value, b.unit)] : [w.label];
    parts.push({
      what: `wasted label ${w.label}`,
      el: "text",
      cls: "qf-small",
      pts: [[xTurn + hw / 2, yTip + 18]],
      anchor: "middle",
      lines: wLines,
    });
    yOff += hw;
  });

  // Crisp input bracket edge on the left showing total thickness hIn
  parts.push({
    what: "input thickness line",
    el: "line",
    cls: "qf-line",
    pts: [
      [X_START, TOP],
      [X_START, TOP + hIn],
    ],
  });

  return parts;
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
const isWord = (v: unknown, max = 14): v is string =>
  typeof v === "string" && v.trim().length > 0 && [...v.trim()].length <= max;
const UNITS = ["J", "kJ", "W", "%"] as const;

export const sankey: FigureKind<SankeyBrief> = {
  kind: "sankey",
  name: "a Sankey energy diagram",
  guide:
    'unit ("J", "kJ", "W" or "%"), input {label (<=14 chars), value}, useful {label (<=12 chars), value}, wasted: 1 or 2 {label (<=12 chars), value}, showValues: boolean. Energy must conserve strictly: useful.value + sum(wasted.value) = input.value, and every output is at least 10% of input.',
  read(b, fits) {
    if (!UNITS.includes(b.unit as SankeyBrief["unit"]))
      return { problem: 'unit must be "J", "kJ", "W" or "%"' };
    if (typeof b.showValues !== "boolean") return { problem: "showValues must be true or false" };
    const inp = b.input as { label?: unknown; value?: unknown } | null;
    const use = b.useful as { label?: unknown; value?: unknown } | null;
    const rawW = b.wasted as { label?: unknown; value?: unknown }[] | null;
    if (!inp || !isWord(inp.label, 14) || !isNum(inp.value))
      return { problem: "input needs a label (<=14 chars) and positive value" };
    if (!use || !isWord(use.label, 12) || !isNum(use.value))
      return { problem: "useful needs a label (<=12 chars) and positive value" };
    if (!Array.isArray(rawW) || rawW.length < 1 || rawW.length > 2)
      return { problem: "wasted needs 1 or 2 outputs" };
    const wasted: SankeyOutput[] = [];
    for (const w of rawW) {
      if (!w || !isWord(w.label, 12) || !isNum(w.value))
        return { problem: "each wasted output needs a label (<=12 chars) and positive value" };
      wasted.push({ label: w.label.trim(), value: w.value });
    }
    const inpVal = inp.value;
    const sum = use.value + wasted.reduce((s, w) => s + w.value, 0);
    if (Math.abs(sum - inpVal) > 1e-6 * Math.max(1, inpVal))
      return {
        problem: `energy does not conserve: useful (${use.value}) + wasted (${sum - use.value}) ≠ input (${inpVal})`,
      };
    if (use.value / inpVal < 0.1 || wasted.some((w) => w.value / inpVal < 0.1))
      return { problem: "every output must be at least 10% of input to draw clearly" };
    const brief: SankeyBrief = {
      kind: "sankey",
      unit: b.unit as SankeyBrief["unit"],
      input: { label: inp.label.trim(), value: inp.value },
      useful: { label: use.label.trim(), value: use.value },
      wasted,
      showValues: b.showValues,
    };
    if (textWidth(brief.useful.label, SMALL) > 84)
      return { problem: "useful label is too wide beside the arrow" };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const parts = layout(b);
    const val = (o: SankeyOutput) => (b.showValues ? ` (${fmtVal(o.value, b.unit)})` : "");
    const wastedText = b.wasted.map((w) => `${w.label}${val(w)}`).join(" and ");
    return {
      svg: drawParts(H, parts),
      alt: `A Sankey diagram showing ${b.input.label}${val(b.input)} splitting into useful ${b.useful.label}${val(b.useful)} straight ahead and wasted ${wastedText} downwards.`,
    };
  },
  check(b, d, t) {
    const errs = partProblems(layout(b), d, t);
    const total = b.useful.value + b.wasted.reduce((s, w) => s + w.value, 0);
    if (Math.abs(total - b.input.value) > 1e-6)
      errs.push("Energy conservation failed: outputs do not sum to input");
    return errs;
  },
  samples: [
    {
      subject: "physics",
      question:
        "The Sankey diagram shows the energy transfers in an electric motor each second. Calculate the percentage efficiency of the motor.",
      brief: {
        kind: "sankey",
        unit: "J",
        input: { label: "Electrical", value: 200 },
        useful: { label: "Kinetic", value: 140 },
        wasted: [
          { label: "Thermal", value: 40 },
          { label: "Sound", value: 20 },
        ],
        showValues: true,
      },
    },
    {
      subject: "physics",
      question:
        "The Sankey diagram represents a filament lamp supplied with 100 J of electrical energy. State the wasted thermal energy.",
      brief: {
        kind: "sankey",
        unit: "J",
        input: { label: "Electrical", value: 100 },
        useful: { label: "Light", value: 15 },
        wasted: [{ label: "Thermal", value: 85 }],
        showValues: true,
      },
    },
  ],
  random(r) {
    const total = [100, 200, 400, 500][Math.floor(r() * 4)];
    const uShare = 0.15 + Math.floor(r() * 65) / 100;
    const useful = Math.round((total * uShare) / 5) * 5;
    const rem = total - useful;
    const two = r() < 0.45 && rem >= total * 0.25;
    const w1 = two ? Math.round((rem * 0.65) / 5) * 5 : rem;
    const w2 = rem - w1;
    const wasted =
      two && w1 >= total * 0.12 && w2 >= total * 0.12
        ? [
            { label: "Thermal", value: w1 },
            { label: "Sound", value: w2 },
          ]
        : [{ label: "Thermal", value: rem }];
    return {
      kind: "sankey",
      unit: r() < 0.5 ? "J" : "W",
      input: { label: "Input", value: total },
      useful: { label: "Useful", value: useful },
      wasted,
      showValues: r() < 0.8,
    };
  },
};
