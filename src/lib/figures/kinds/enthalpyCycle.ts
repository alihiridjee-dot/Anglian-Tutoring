/**
 * A Hess's law enthalpy cycle: Reactants → Products across the top, linked via
 * an intermediate (elements for ΔHf cycles, or combustion products for ΔHc
 * cycles) at the bottom. Every arrow's direction ("down" = from top species to
 * intermediate, "up" = from intermediate to top species) is tracked so when all
 * three enthalpy values are given, Hess's law conservation (ΔHr = route via
 * intermediate) is strictly verified.
 */
import { ARROW_DEFS, TEXT_SIZE, textWidth } from "../figure";
import { label, svgOf, wrap } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type CycleArrow = {
  /** Direction relative to the top/bottom node: "down" = top→intermediate, "up" = intermediate→top. */
  direction: "down" | "up";
  /** Enthalpy in kJ mol⁻¹, or null if the student must calculate it. */
  value: number | null;
  /** Short label, e.g. "ΔHf" or "ΔH₁". */
  label: string;
};

export type EnthalpyCycleBrief = {
  kind: "enthalpy-cycle";
  reactants: string;
  products: string;
  intermediate: string;
  /** Top arrow from reactants → products. `value` is null when asked for. */
  main: { value: number | null; label: string };
  left: CycleArrow;
  right: CycleArrow;
};

const H = 260;
const TOP_Y = 58;
const BOT_Y = 214;
const LEFT_X = 76;
const RIGHT_X = 284;
const MID_X = 180;
const TEXT = TEXT_SIZE["qf-text"]!;

/**
 * Exact Hess's law ΔHr computed from the two side arrows (in kJ mol⁻¹).
 * Going Reactants → Intermediate → Products:
 * - left "down" adds +left.value; left "up" adds −left.value
 * - right "up" adds +right.value; right "down" adds −right.value
 */
export function hessDeltaH(
  left: Pick<CycleArrow, "direction" | "value">,
  right: Pick<CycleArrow, "direction" | "value">,
): number | null {
  if (left.value === null || right.value === null) return null;
  const step1 = left.direction === "down" ? left.value : -left.value;
  const step2 = right.direction === "up" ? right.value : -right.value;
  return step1 + step2;
}

const fmtH = (lbl: string, val: number | null) =>
  val === null ? lbl : `${val > 0 ? "+" : ""}${label(val)} kJ`;

function layout(b: EnthalpyCycleBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];

  // Species boxes at top-left, top-right, and bottom-centre
  const drawNode = (textStr: string, cx: number, cy: number, maxW: number, name: string) => {
    const lines = wrap(textStr, maxW, TEXT) ?? [textStr];
    const step = 22;
    const startY = cy - ((lines.length - 1) * step) / 2 + 5.5;
    lines.forEach((ln, idx) =>
      words.push({
        text: ln,
        cls: "qf-strong",
        x: cx,
        y: startY + idx * step,
        anchor: "middle",
        name,
      }),
    );
  };

  drawNode(b.reactants, LEFT_X, TOP_Y, 118, "reactants");
  drawNode(b.products, RIGHT_X, TOP_Y, 118, "products");
  drawNode(b.intermediate, MID_X, BOT_Y, 180, "intermediate");

  // Top arrow: reactants → products
  marks.push({
    name: "main reaction arrow",
    tag: "line",
    cls: "qf-data",
    pts: [
      [138, TOP_Y],
      [220, TOP_Y],
    ],
    head: "end",
  });
  words.push({
    text: fmtH(b.main.label, b.main.value),
    cls: "qf-strong",
    x: MID_X,
    y: TOP_Y - 14,
    anchor: "middle",
    name: "main enthalpy label",
  });

  // Left diagonal arrow between reactants (LEFT_X, TOP_Y+24) and intermediate (MID_X-24, BOT_Y-24)
  const lTop: [number, number] = [LEFT_X + 10, TOP_Y + 26];
  const lBot: [number, number] = [MID_X - 24, BOT_Y - 26];
  marks.push({
    name: "left cycle arrow",
    tag: "line",
    cls: "qf-line",
    pts: b.left.direction === "down" ? [lTop, lBot] : [lBot, lTop],
    head: "end",
  });
  words.push({
    text: fmtH(b.left.label, b.left.value),
    cls: "qf-small",
    x: (lTop[0] + lBot[0]) / 2 - 14,
    y: (lTop[1] + lBot[1]) / 2 + 5,
    anchor: "end",
    name: "left enthalpy label",
  });

  // Right diagonal arrow between products (RIGHT_X-10, TOP_Y+26) and intermediate (MID_X+24, BOT_Y-26)
  const rTop: [number, number] = [RIGHT_X - 10, TOP_Y + 26];
  const rBot: [number, number] = [MID_X + 24, BOT_Y - 26];
  marks.push({
    name: "right cycle arrow",
    tag: "line",
    cls: "qf-line",
    pts: b.right.direction === "down" ? [rTop, rBot] : [rBot, rTop],
    head: "end",
  });
  words.push({
    text: fmtH(b.right.label, b.right.value),
    cls: "qf-small",
    x: (rTop[0] + rBot[0]) / 2 + 14,
    y: (rTop[1] + rBot[1]) / 2 + 5,
    anchor: "start",
    name: "right enthalpy label",
  });

  return { marks, words };
}

const isNumOrNull = (v: unknown): v is number | null =>
  v === null || (typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= 9999);
const isText = (v: unknown, max = 22): v is string =>
  typeof v === "string" && v.trim().length > 0 && [...v.trim()].length <= max;

export const enthalpyCycle: FigureKind<EnthalpyCycleBrief> = {
  kind: "enthalpy-cycle",
  name: "a Hess's law enthalpy cycle",
  guide:
    'reactants, products, intermediate (short chemical strings); main {value: number|null, label}; left and right {direction: "down"|"up", value: number|null, label}. When all three values are numeric, Hess\'s law conservation is strictly enforced.',
  read(b, fits) {
    if (!isText(b.reactants, 18) || !isText(b.products, 18) || !isText(b.intermediate, 24))
      return { problem: "reactants, products and intermediate need concise chemical labels" };
    const main = b.main as { value?: unknown; label?: unknown } | null;
    const left = b.left as { direction?: unknown; value?: unknown; label?: unknown } | null;
    const right = b.right as { direction?: unknown; value?: unknown; label?: unknown } | null;
    if (!main || !isNumOrNull(main.value) || !isText(main.label, 8))
      return { problem: "main arrow needs a short label and numeric value or null" };
    for (const [side, arr] of [
      ["left", left],
      ["right", right],
    ] as const) {
      if (
        !arr ||
        (arr.direction !== "down" && arr.direction !== "up") ||
        !isNumOrNull(arr.value) ||
        !isText(arr.label, 8)
      )
        return { problem: `${side} arrow needs direction ("down"|"up"), label, and value or null` };
    }
    const brief: EnthalpyCycleBrief = {
      kind: "enthalpy-cycle",
      reactants: b.reactants.trim(),
      products: b.products.trim(),
      intermediate: b.intermediate.trim(),
      main: { value: main.value, label: main.label.trim() },
      left: {
        direction: left!.direction as "down" | "up",
        value: left!.value as number | null,
        label: (left!.label as string).trim(),
      },
      right: {
        direction: right!.direction as "down" | "up",
        value: right!.value as number | null,
        label: (right!.label as string).trim(),
      },
    };
    // Enforce exact Hess's Law conservation whenever all three numbers are present
    const expected = hessDeltaH(brief.left, brief.right);
    if (
      brief.main.value !== null &&
      expected !== null &&
      Math.abs(brief.main.value - expected) > 0.5
    )
      return {
        problem: `Hess's law violated: main ΔH is ${brief.main.value} kJ, but the side arrows give ${expected} kJ`,
      };
    if (textWidth(fmtH(brief.left.label, brief.left.value), TEXT_SIZE["qf-small"]!) > 96)
      return { problem: "left enthalpy label is too wide" };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const body = [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)];
    return {
      svg: svgOf(H, body),
      alt: `A Hess's law enthalpy cycle from ${b.reactants} to ${b.products} (${fmtH(b.main.label, b.main.value)}) via ${b.intermediate}, with side arrows ${fmtH(b.left.label, b.left.value)} (${b.left.direction}) and ${fmtH(b.right.label, b.right.value)} (${b.right.direction}).`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    const errs = heldToLayout(marks, words, d, t, "enthalpy cycle");
    const expected = hessDeltaH(b.left, b.right);
    if (b.main.value !== null && expected !== null && Math.abs(b.main.value - expected) > 0.5)
      errs.push("Hess's law energy conservation does not hold");
    return errs;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "Use the enthalpy of formation cycle to calculate the enthalpy change of reaction, ΔHr, for the thermal decomposition of calcium carbonate.",
      brief: {
        kind: "enthalpy-cycle",
        reactants: "CaCO₃(s)",
        products: "CaO(s) + CO₂(g)",
        intermediate: "Ca(s) + C(s) + 1.5O₂(g)",
        main: { value: null, label: "ΔHr" },
        left: { direction: "up", value: -1207, label: "ΔHf₁" },
        right: { direction: "up", value: -1029, label: "ΔHf₂" },
      },
    },
    {
      subject: "chemistry",
      question:
        "The combustion enthalpy cycle shows the hydrogenation of ethene. Verify ΔHr using Hess's law.",
      brief: {
        kind: "enthalpy-cycle",
        reactants: "C₂H₄ + H₂",
        products: "C₂H₆(g)",
        intermediate: "2CO₂(g) + 3H₂O(l)",
        main: { value: -137, label: "ΔHr" },
        left: { direction: "down", value: -1697, label: "ΔHc₁" },
        right: { direction: "down", value: -1560, label: "ΔHc₂" },
      },
    },
  ],
  random(r) {
    const dir: "down" | "up" = r() < 0.5 ? "down" : "up";
    const v1 = -(200 + Math.floor(r() * 1400));
    const v2 = -(200 + Math.floor(r() * 1400));
    const left = { direction: dir, value: v1, label: "ΔH₁" };
    const right = { direction: dir, value: v2, label: "ΔH₂" };
    const mainVal = r() < 0.5 ? null : hessDeltaH(left, right);
    return {
      kind: "enthalpy-cycle",
      reactants: "A + B",
      products: "C + D",
      intermediate: dir === "up" ? "Elements" : "Oxides",
      main: { value: mainVal, label: "ΔHr" },
      left,
      right,
    };
  },
};
