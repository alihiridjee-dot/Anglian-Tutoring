/**
 * A Sankey energy diagram, drawn to scale: the input band enters from the
 * left and splits into the useful output, straight on to an arrowhead on the
 * right, and 1 or 2 wasted outputs, each turning down to an arrowhead of its
 * own. Every band's width is its share of the input, and the outputs add up
 * to the input exactly. The bands nest: the lowest wasted band turns down
 * first, so no band crosses another. Each band is named in words only (an
 * energy store or plain words, never a number) and its value is printed
 * exactly, or as a letter when the question asks for it.
 */
import { TEXT_SIZE, textWidth } from "../figure";
import type { Drawing, Pt } from "../figureCheck";
import { label } from "../figureSvg";
import { isAskedLetter, printsExactly } from "./checked";
import type { FigureKind } from "./kind";
import { canvasHeight, crossing, same } from "./linework";
import { drawParts, partProblems, type Part } from "./parts";

export type SankeyBand = {
  /** An energy store or transfer in words: "electrical", "thermal", "kinetic". */
  name: string;
  value: number;
  /** A letter the question asks for, written in bold instead of the value. */
  letter?: string;
};

export type SankeyBrief = {
  kind: "sankey";
  unit: "J" | "kJ" | "W" | "%";
  input: SankeyBand;
  useful: SankeyBand;
  wasted: SankeyBand[];
  showValues: boolean;
};

/** The names the guide offers; any other name must be plain words. */
const STORES = [
  "electrical",
  "chemical",
  "kinetic",
  "thermal",
  "light",
  "sound",
  "elastic",
  "gravitational",
  "nuclear",
  "magnetic",
  "useful",
  "wasted",
] as const;
/** Words a name may not be, since they state a share of the input. */
const BANNED = /\b(efficiency|efficient|percent|per cent|half|quarter|third|most|least)\b/i;
const NAME = /^[A-Za-z]+(?: [A-Za-z]+)?$/;

const X0 = 12;
/** The input band's width: every other band is its share of this. */
const S = 100;
const HEAD = 16;
const OVER = 6;
/** How far each wasted column runs below the trunk before its head. */
const DROP = 44;
const TEXT = TEXT_SIZE["qf-text"]!;

const bandsOf = (b: SankeyBrief) => [b.input, b.useful, ...b.wasted];
const valueText = (b: SankeyBrief, v: number) =>
  b.unit === "%" ? `${label(v)}%` : `${label(v)} ${b.unit}`;
/** A band's label, line by line: its name over its value or letter, or its name alone. */
const linesOf = (b: SankeyBrief, band: SankeyBand) =>
  b.showValues ? [band.name, band.letter ?? valueText(b, band.value)] : [band.name];
const widthOf = (lines: string[]) => Math.max(...lines.map((l) => textWidth(l, TEXT)));

/** Every position, from the brief. */
function geometry(b: SankeyBrief) {
  const px = (v: number) => (v / b.input.value) * S;
  const inLines = linesOf(b, b.input);
  const top = 34 + 20 * (inLines.length - 1);
  const hU = px(b.useful.value);
  // Rows top to bottom: useful, then the wasted bands in order.
  let y = top + hU;
  const rows = b.wasted.map((w) => {
    const row = { w, h: px(w.value), yT: y, lines: linesOf(b, w) };
    y += row.h;
    return { ...row, width: widthOf(row.lines), left: 0 };
  });
  // Columns: the lowest band turns down first, then each band above it, further right.
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    const below = rows[i + 1];
    let left = Math.max(X0 + 40, 4 + r.width / 2 - r.h / 2);
    if (below) {
      left = Math.max(left, below.left + below.h + 2 * OVER + 10);
      const gap = (r.width + below.width) / 2 + 12;
      left = Math.max(left, below.left + below.h / 2 + gap - r.h / 2);
    }
    r.left = left;
  }
  const useLines = linesOf(b, b.useful);
  const useWidth = widthOf(useLines);
  const xU = 352 - useWidth - 6 - HEAD;
  const yTip = top + S + DROP;
  const lines = Math.max(...rows.map((r) => r.lines.length));
  const H = canvasHeight(yTip + 20 + 20 * (lines - 1) + 4);
  return { top, hU, rows, xU, useLines, useWidth, yTip, H, inLines };
}

/** A band's name, and under it its value, or in bold the letter that stands for it. */
function labelParts(
  b: SankeyBrief,
  band: SankeyBand,
  [x, y]: Pt,
  anchor: "start" | "middle",
  what: string,
): Part[] {
  const parts: Part[] = [
    { what: `${what} name`, el: "text", cls: "qf-text", pts: [[x, y]], anchor, lines: [band.name] },
  ];
  if (b.showValues)
    parts.push({
      what: `${what} value`,
      el: "text",
      cls: band.letter ? "qf-strong" : "qf-text",
      pts: [[x, y + 20]],
      anchor,
      lines: [band.letter ?? valueText(b, band.value)],
    });
  return parts;
}

function layout(b: SankeyBrief): { H: number; parts: Part[] } {
  const g = geometry(b);
  const yBase = g.yTip - HEAD;
  const xT = g.xU + HEAD;
  const parts: Part[] = [
    {
      what: `${b.useful.name} (useful) band`,
      el: "polygon",
      cls: "qf-bar",
      pts: [
        [X0, g.top],
        [g.xU, g.top],
        [g.xU, g.top - OVER],
        [xT, g.top + g.hU / 2],
        [g.xU, g.top + g.hU + OVER],
        [g.xU, g.top + g.hU],
        [X0, g.top + g.hU],
      ],
    },
    ...labelParts(b, b.input, [X0, 22], "start", "input"),
    ...labelParts(
      b,
      b.useful,
      [xT + 6, g.top + g.hU / 2 + 5 - 10 * (g.useLines.length - 1)],
      "start",
      "useful output",
    ),
  ];
  for (const r of g.rows) {
    const [L, h] = [r.left, r.h];
    parts.push(
      {
        what: `${r.w.name} (wasted) band`,
        el: "polygon",
        cls: "qf-box",
        pts: [
          [X0, r.yT],
          [L + h, r.yT],
          [L + h, yBase],
          [L + h + OVER, yBase],
          [L + h / 2, g.yTip],
          [L - OVER, yBase],
          [L, yBase],
          [L, r.yT + h],
          [X0, r.yT + h],
        ],
      },
      ...labelParts(b, r.w, [L + h / 2, g.yTip + 20], "middle", r.w.name),
    );
  }
  return { H: g.H, parts };
}

/** The closed outlines drawn in these styles, read back from their pieces of line in order. */
function outlines(d: Drawing, classes: string[]) {
  const out: { cls: string; pts: Pt[] }[] = [];
  let open: { cls: string; pts: Pt[] } | null = null;
  for (const s of d.segments) {
    if (!classes.includes(s.cls)) {
      open = null;
      continue;
    }
    if (open && open.cls === s.cls && same(open.pts[open.pts.length - 1], s.seg[0]))
      open.pts.push(s.seg[1]);
    else out.push((open = { cls: s.cls, pts: [s.seg[0], s.seg[1]] }));
    if (open.pts.length > 2 && same(open.pts[open.pts.length - 1], open.pts[0])) open = null;
  }
  return out;
}

/** The band's width where it leaves the left edge: its vertical side at the smallest x. */
function trunkOf(pts: Pt[]) {
  const x = Math.min(...pts.map((p) => p[0]));
  const ys = pts.filter((p) => Math.abs(p[0] - x) <= 0.6).map((p) => p[1]);
  return { x, y0: Math.min(...ys), y1: Math.max(...ys) };
}

/** A wasted band's width where it turns down: the gap between its two long vertical sides. */
function columnOf(pts: Pt[], trunkX: number) {
  const sides: { x: number; len: number }[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [a, c] = [pts[i - 1], pts[i]];
    if (Math.abs(a[0] - c[0]) <= 0.6 && Math.abs(a[0] - trunkX) > 0.6)
      sides.push({ x: a[0], len: Math.abs(a[1] - c[1]) });
  }
  const long = sides.filter((s) => s.len > OVER + 1);
  if (long.length !== 2) return null;
  return Math.abs(long[0].x - long[1].x);
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
const UNITS = ["J", "kJ", "W", "%"] as const;
const cents = (v: number) => Math.round(v * 100);

/** One band read from the brief, or what is wrong with it. */
function readBand(raw: unknown, what: string): SankeyBand | string {
  const o = raw as Record<string, unknown> | null;
  if (!o || typeof o !== "object") return `needs ${what} {name, value}`;
  const name = typeof o.name === "string" ? o.name.trim().replace(/\s+/g, " ") : "";
  if (!NAME.test(name) || [...name].length > 14 || BANNED.test(name))
    return `needs ${what}'s name in words only: an energy store such as "thermal", or one or two plain words, at most 14 letters, no numbers`;
  if (!isNum(o.value) || !printsExactly(o.value))
    return `needs ${what}'s value above 0, with at most 2 decimal places`;
  if (o.letter !== undefined && o.letter !== null && !isAskedLetter(o.letter))
    return `has a letter for ${what} that is not one letter`;
  return { name, value: o.value, ...(isAskedLetter(o.letter) ? { letter: o.letter } : {}) };
}

export const sankey: FigureKind<SankeyBrief> = {
  kind: "sankey",
  name: "a Sankey energy diagram",
  guide:
    'drawn to scale. unit: "J", "kJ", "W" or "%" (with "%" the input is 100); input, useful and wasted (1 or 2) bands, each {name: words only, an energy store ("electrical", "chemical", "kinetic", "thermal", "light", "sound", "elastic", "gravitational", "nuclear", "magnetic") or one or two plain words, no numbers; value: above 0, at most 2 decimal places; letter: optional, one letter written in bold instead of the value the question asks for, on one band at most}; useful + wasted must equal input exactly, each output at least a tenth of it; showValues: false names the bands only. The website never writes the efficiency.',
  read(b, fits) {
    if (!UNITS.includes(b.unit as SankeyBrief["unit"]))
      return { problem: 'unit must be "J", "kJ", "W" or "%"' };
    if (typeof b.showValues !== "boolean") return { problem: "showValues must be true or false" };
    const input = readBand(b.input, "input");
    if (typeof input === "string") return { problem: input };
    const useful = readBand(b.useful, "useful");
    if (typeof useful === "string") return { problem: useful };
    if (!Array.isArray(b.wasted) || b.wasted.length < 1 || b.wasted.length > 2)
      return { problem: "wasted needs 1 or 2 outputs" };
    const wasted: SankeyBand[] = [];
    for (const w of b.wasted) {
      const band = readBand(w, "each wasted output");
      if (typeof band === "string") return { problem: band };
      wasted.push(band);
    }
    const brief: SankeyBrief = {
      kind: "sankey",
      unit: b.unit as SankeyBrief["unit"],
      input,
      useful,
      wasted,
      showValues: b.showValues,
    };
    const bands = bandsOf(brief);
    if (brief.unit === "%" && input.value !== 100)
      return { problem: 'with unit "%" the input must be 100' };
    const sum = cents(useful.value) + wasted.reduce((s, w) => s + cents(w.value), 0);
    if (sum !== cents(input.value))
      return {
        problem: `energy does not add up: useful + wasted is ${label(sum / 100)}, the input ${label(input.value)}`,
      };
    if ([useful, ...wasted].some((o) => o.value / input.value < 0.1))
      return { problem: "every output must be at least a tenth of the input to draw clearly" };
    const lettered = bands.filter((o) => o.letter);
    if (lettered.length > 1)
      return { problem: "hides more than one value: give one letter at most" };
    if (lettered.length && !brief.showValues)
      return { problem: "gives a letter with showValues false: no values are written to hide" };
    const names = bands.map((o) => o.name.toLowerCase());
    if (new Set(names.slice(1)).size !== names.length - 1)
      return { problem: "names two outputs alike" };
    const g = geometry(brief);
    const last = g.rows[0];
    if (g.xU < last.left + last.h + 30)
      return { problem: "has labels too wide to fit: use shorter names" };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const { H, parts } = layout(b);
    const val = (o: SankeyBand) => (b.showValues ? ` (${o.letter ?? valueText(b, o.value)})` : "");
    const wastedText = b.wasted.map((w) => `${w.name}${val(w)}`).join(" and ");
    return {
      svg: drawParts(H, parts),
      alt: `A Sankey diagram drawn to scale: ${b.input.name}${val(b.input)} in from the left, splitting into ${b.useful.name}${val(b.useful)} straight on as the useful output, and ${wastedText} wasted, turning down.`,
    };
  },
  check(b, d, t) {
    const out = partProblems(layout(b).parts, d, t);
    // Each band's width, read off its outline, is its share of the input.
    const shapes = outlines(d, ["qf-bar", "qf-box"]);
    const useful = shapes.filter((s) => s.cls === "qf-bar");
    const wasted = shapes.filter((s) => s.cls === "qf-box");
    if (useful.length !== 1 || wasted.length !== b.wasted.length) {
      out.push(
        `The diagram must have one useful band (qf-bar) and ${b.wasted.length} wasted band${b.wasted.length > 1 ? "s" : ""} (qf-box)`,
      );
      return out;
    }
    const trunks = [...useful, ...wasted].map((s) => trunkOf(s.pts));
    const inWidth = Math.max(...trunks.map((r) => r.y1)) - Math.min(...trunks.map((r) => r.y0));
    const stacked = trunks.reduce((s, r) => s + r.y1 - r.y0, 0);
    if (Math.abs(stacked - inWidth) > 1)
      out.push("The bands must stack edge to edge into the input band, with no gap or overlap");
    [b.useful, ...b.wasted].forEach((o, i) => {
      const width = trunks[i].y1 - trunks[i].y0;
      const share = o.value / b.input.value;
      if (Math.abs(width / inWidth - share) > 0.01)
        out.push(
          `The ${o.name} band is ${t.fmt(width)} wide, ${t.fmt((width / inWidth) * 100)}% of the input band; it must be ${t.fmt(share * 100)}%`,
        );
      if (i > 0) {
        const column = columnOf(wasted[i - 1].pts, trunks[i].x);
        if (column === null || Math.abs(column - width) > 0.6)
          out.push(`The ${o.name} band must keep its width where it turns down`);
      }
    });
    // No band crosses through another.
    const sides = (pts: Pt[]) => pts.slice(1).map((p, i) => [pts[i], p] as [Pt, Pt]);
    for (let i = 0; i < shapes.length; i++)
      for (let j = i + 1; j < shapes.length; j++)
        if (sides(shapes[i].pts).some((s) => sides(shapes[j].pts).some((u) => crossing(s, u))))
          out.push("Two bands cross each other: each band must turn down clear of the others");
    return out;
  },
  samples: [
    {
      subject: "physics",
      question:
        "The Sankey diagram shows the energy transfers in an electric motor each second. Calculate the efficiency of the motor.",
      brief: {
        kind: "sankey",
        unit: "J",
        input: { name: "electrical", value: 200 },
        useful: { name: "kinetic", value: 140 },
        wasted: [
          { name: "thermal", value: 40 },
          { name: "sound", value: 20 },
        ],
        showValues: true,
      },
    },
    {
      subject: "physics",
      question:
        "The Sankey diagram shows the energy transferred by a filament lamp in one second. Calculate the energy E wasted as thermal energy.",
      brief: {
        kind: "sankey",
        unit: "J",
        input: { name: "electrical", value: 60 },
        useful: { name: "light", value: 9 },
        wasted: [{ name: "thermal", value: 51, letter: "E" }],
        showValues: true,
      },
    },
    {
      subject: "physics",
      question:
        "A kettle has an efficiency of 0.85. The Sankey diagram shows the power transferred by the kettle. Calculate the useful power output P.",
      brief: {
        kind: "sankey",
        unit: "W",
        input: { name: "electrical", value: 2000 },
        useful: { name: "thermal", value: 1700, letter: "P" },
        wasted: [{ name: "surroundings", value: 300 }],
        showValues: true,
      },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const unit = pick(UNITS);
    const total = unit === "%" ? 100 : pick([20, 60, 100, 200, 500, 1000, 2000, 0.6, 2.4]);
    const step = total / 20;
    // Outputs in twentieths of the input, each at least two.
    const two = r() < 0.5;
    const uSteps = 2 + Math.floor(r() * (two ? 15 : 17));
    const rest = 20 - uSteps;
    const w1 = two && rest >= 4 ? 2 + Math.floor(r() * (rest - 3)) : rest;
    const values = (w1 === rest ? [uSteps, rest] : [uSteps, w1, rest - w1]).map((k) =>
      Number((k * step).toFixed(2)),
    );
    const names = [...STORES].sort(() => r() - 0.5);
    const letterAt = r() < 0.4 ? Math.floor(r() * values.length) + (r() < 0.2 ? -1 : 0) : -2;
    const band = (i: number, value: number) => ({
      name: names[i + 1],
      value,
      ...(letterAt === i ? { letter: pick(["E", "P", "X", "Q"]) } : {}),
    });
    return {
      kind: "sankey",
      unit,
      input: { name: names[0], value: total, ...(letterAt === -1 ? { letter: "E" } : {}) },
      useful: band(0, values[0]),
      wasted: values.slice(1).map((v, i) => band(i + 1, v)),
      showValues: r() < 0.85,
    };
  },
};
