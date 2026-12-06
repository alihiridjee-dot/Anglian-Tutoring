/**
 * A vector resolved into two components, or a weight on a slope resolved
 * along and across it, drawn to scale by trigonometry. "resolve": one long
 * arrow from low on the left at its angle above the horizontal, its size
 * beside it and its angle in the arc, with its horizontal and vertical
 * components as arrows along the axes and dashed lines from its tip. "slope":
 * a block on a slope, its weight straight down, the weight's components along
 * and into the slope with dashed lines from its tip, and the normal reaction
 * R. A component is never printed as a number: the question asks for it, so
 * it is a bold letter, or left unlabelled.
 */
import { CANVAS_WIDTH, TEXT_SIZE, textWidth } from "../figure";
import type { Box, Pt } from "../figureCheck";
import { label } from "../figureSvg";
import { isAskedLetter, printsExactly } from "./checked";
import type { FigureKind } from "./kind";
import { crossesBox } from "./linework";
import { dashes } from "./marks";
import { drawParts, partProblems, type Part } from "./parts";

/** Each quantity a vector may be, and its unit. */
const SYMBOLS = {
  F: "N",
  W: "N",
  T: "N",
  R: "N",
  N: "N",
  v: "m/s",
  u: "m/s",
  s: "m",
  a: "m/s²",
} as const;
type Symbol = keyof typeof SYMBOLS;

export type ResolveBrief = {
  kind: "vector-diagram";
  setup: "resolve";
  symbol: Symbol;
  size: number;
  /** Above the horizontal, in degrees: 20 to 70. */
  angle: number;
  /** {} or a letter for each component the question asks for. */
  letters: { horizontal?: string; vertical?: string };
};

export type SlopeBrief = {
  kind: "vector-diagram";
  setup: "slope";
  /** In newtons. */
  weight: number;
  /** The slope's angle to the horizontal, in degrees: 20 to 45. */
  angle: number;
  letters: { parallel?: string; perpendicular?: string };
};

export type VectorBrief = ResolveBrief | SlopeBrief;

const TEXT = TEXT_SIZE["qf-text"]!;
const rad = (deg: number) => (deg * Math.PI) / 180;
const add = (p: Pt, d: Pt, k = 1): Pt => [p[0] + d[0] * k, p[1] + d[1] * k];
const sizeText = (v: number, unit: string) => `${label(v)} ${unit}`;

type Layout = { H: number; parts: Part[]; problem?: string };

/** A text's box as the checker draws it, grown by a little room. */
function boxOf(text: string, [x, y]: Pt, anchor: "start" | "middle" | "end", room = 3): Box {
  const w = textWidth(text, TEXT);
  const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  const below = /[gjpqy,;()]/.test(text) ? 0.25 * TEXT : 0.05 * TEXT;
  return { x0: x0 - room, y0: y - 0.8 * TEXT - room, x1: x0 + w + room, y1: y + below + room };
}

/**
 * Texts placed one by one, each at the first of its spots whose box clears
 * every line drawn so far, every text placed so far and the canvas edge.
 */
function placer(H: number, parts: Part[]) {
  const boxes: Box[] = [];
  const segs = () =>
    parts.flatMap((p) =>
      p.el === "line" || p.el === "polyline" || p.el === "polygon"
        ? (p.el === "polygon" ? [...p.pts, p.pts[0]] : p.pts)
            .slice(1)
            .map((q, i, all) => [i === 0 ? p.pts[0] : all[i - 1], q] as [Pt, Pt])
        : [],
    );
  const clear = (b: Box) =>
    b.x0 >= 2 &&
    b.x1 <= CANVAS_WIDTH - 2 &&
    b.y0 >= 2 &&
    b.y1 <= H - 2 &&
    !segs().some((s) => crossesBox(s, b)) &&
    !boxes.some((o) => o.x0 < b.x1 && b.x0 < o.x1 && o.y0 < b.y1 && b.y0 < o.y1);
  return (
    what: string,
    text: string,
    cls: "qf-text" | "qf-strong",
    spots: [Pt, "start" | "middle" | "end"][],
  ): boolean => {
    for (const [at, anchor] of spots) {
      const b = boxOf(text, at, anchor);
      if (!clear(b)) continue;
      boxes.push(b);
      parts.push({ what, el: "text", cls, pts: [at], anchor, lines: [text] });
      return true;
    }
    return false;
  };
}

/** Spots around a point, nearest first: right, left, below, above and the corners. */
const around = ([x, y]: Pt, d: number): [Pt, "start" | "middle" | "end"][] => [
  [[x + d, y + 5], "start"],
  [[x - d, y + 5], "end"],
  [[x, y + d + 12], "middle"],
  [[x, y - d], "middle"],
  [[x + d * 0.7, y - d * 0.7], "start"],
  [[x - d * 0.7, y - d * 0.7], "end"],
  [[x + d * 0.7, y + d * 0.7 + 10], "start"],
  [[x - d * 0.7, y + d * 0.7 + 10], "end"],
];

/** Dashed line parts from a to b. */
function dashed(what: string, a: Pt, b: Pt): Part[] {
  const d = dashes(a, b, 6, 5);
  const out: Part[] = [];
  for (let i = 0; i + 1 < d.length; i += 2)
    if (Math.hypot(d[i + 1][0] - d[i][0], d[i + 1][1] - d[i][1]) > 1)
      out.push({
        what: `${what} dash ${i / 2 + 1}`,
        el: "line",
        cls: "qf-thin",
        pts: [d[i], d[i + 1]],
      });
  return out;
}

/** An arc from angle a0 to a1 (degrees, anticlockwise on paper) about a point. */
const arc = (c: Pt, r: number, a0: number, a1: number): Pt[] =>
  Array.from({ length: 13 }, (_, i) => {
    const a = rad(a0 + ((a1 - a0) * i) / 12);
    return [c[0] + r * Math.cos(a), c[1] - r * Math.sin(a)] as Pt;
  });

const ORIGIN = { x: 56, below: 44 } as const;
const RESOLVE_H = 240;

/** Where the resolved vector starts and ends. */
function resolveEnds(b: ResolveBrief): [Pt, Pt] {
  const o: Pt = [ORIGIN.x, RESOLVE_H - ORIGIN.below];
  const a = rad(b.angle);
  const len = Math.min((300 - o[0]) / Math.cos(a), (o[1] - 26) / Math.sin(a));
  return [o, [o[0] + len * Math.cos(a), o[1] - len * Math.sin(a)]];
}

function layoutResolve(b: ResolveBrief): Layout {
  const H = RESOLVE_H;
  const [o, tip] = resolveEnds(b);
  const hx: Pt = [tip[0], o[1]];
  const vy: Pt = [o[0], tip[1]];
  const parts: Part[] = [
    { what: "horizontal component", el: "line", cls: "qf-line", pts: [o, hx], heads: "end" },
    { what: "vertical component", el: "line", cls: "qf-line", pts: [o, vy], heads: "end" },
    ...dashed("line down from the tip", tip, hx),
    ...dashed("line across from the tip", tip, vy),
    { what: `${b.symbol} arrow`, el: "line", cls: "qf-data", pts: [o, tip], heads: "end" },
    { what: "angle arc", el: "polyline", cls: "qf-line", pts: arc(o, 30, 0, b.angle) },
  ];
  const place = placer(H, parts);
  const a = rad(b.angle);
  const dir: Pt = [Math.cos(a), -Math.sin(a)];
  const up: Pt = [-Math.sin(a), -Math.cos(a)];
  const len = Math.hypot(tip[0] - o[0], tip[1] - o[1]);
  // The size beside the arrow, above it if there is room, else below it.
  const sizeSpots: [Pt, "start" | "middle" | "end"][] = [];
  for (const k of [0.55, 0.7, 0.4, 0.8])
    for (const side of [1, -1])
      for (const anchor of ["middle", side > 0 ? "end" : "start"] as const) {
        const p = add(add(o, dir, len * k), up, side * 16);
        sizeSpots.push([[p[0], p[1] + 5], anchor]);
      }
  // A steep arrow leaves no room beside it: then by its tip.
  sizeSpots.push([[tip[0] + 10, tip[1] + 10], "start"], [[tip[0] + 10, tip[1] + 24], "start"]);
  const ok = [
    place("size", sizeText(b.size, SYMBOLS[b.symbol]), "qf-text", sizeSpots),
    // The angle inside its arc, along the line halfway between the arrow and the horizontal.
    place(
      "angle",
      `${label(b.angle)}°`,
      "qf-text",
      [36, 42, 48, 56, 64, 72, 82, 92].map((r) => {
        const p = add(o, [Math.cos(a / 2), -Math.sin(a / 2)], r);
        return [[p[0] + 10, p[1] + 6], "start"] as [Pt, "start"];
      }),
    ),
    !b.letters.horizontal ||
      place("horizontal component's letter", b.letters.horizontal, "qf-strong", [
        [[(o[0] + hx[0]) / 2, o[1] + 22], "middle"],
      ]),
    !b.letters.vertical ||
      place("vertical component's letter", b.letters.vertical, "qf-strong", [
        [[o[0] - 12, (o[1] + vy[1]) / 2 + 6], "end"],
      ]),
  ];
  const missing = ["the size", "the angle", "a letter", "a letter", "a letter"].filter(
    (_, i) => ok[i] === false,
  );
  return { H, parts, ...(missing.length ? { problem: `has no room to write ${missing[0]}` } : {}) };
}

const SLOPE = { x0: 24, x1: 336, rise: 170, block: 32 } as const;
const SLOPE_H = 240;

/** The slope's corners, the block's centre and the weight arrow's length. */
function slopeGeometry(b: SlopeBrief) {
  const a = rad(b.angle);
  const by = SLOPE_H - 20;
  const rise = Math.min((SLOPE.x1 - SLOPE.x0) * Math.tan(a), SLOPE.rise);
  const foot: Pt = [SLOPE.x1 - rise / Math.tan(a), by];
  const top: Pt = [SLOPE.x1, by - rise];
  const along: Pt = [Math.cos(a), -Math.sin(a)];
  const out: Pt = [-Math.sin(a), -Math.cos(a)];
  const length = Math.hypot(top[0] - foot[0], top[1] - foot[1]);
  const base = add(foot, along, length * 0.6);
  const centre = add(base, out, SLOPE.block / 2);
  const w = Math.min(90, by - centre[1] - 36);
  return { a, by, foot, top, along, out, base, centre, w };
}

function layoutSlope(b: SlopeBrief): Layout {
  const H = SLOPE_H;
  const g = slopeGeometry(b);
  const { a, centre: c, along, out, w } = g;
  const half = SLOPE.block / 2;
  const block = [
    add(add(g.base, along, -half), out, 0),
    add(add(g.base, along, half), out, 0),
    add(add(g.base, along, half), out, SLOPE.block),
    add(add(g.base, along, -half), out, SLOPE.block),
  ];
  const weightTip = add(c, [0, 1], w);
  const parTip = add(c, along, -w * Math.sin(a));
  const perpTip = add(c, out, -w * Math.cos(a));
  const rTip = add(c, out, w * Math.cos(a));
  const parts: Part[] = [
    { what: "slope", el: "polygon", cls: "qf-line", pts: [g.foot, [SLOPE.x1, g.by], g.top] },
    { what: "block", el: "polygon", cls: "qf-line", pts: block },
    { what: "angle arc", el: "polyline", cls: "qf-line", pts: arc(g.foot, 30, 0, b.angle) },
    ...dashed("line from the weight's tip along the slope", weightTip, perpTip),
    ...dashed("line from the weight's tip across the slope", weightTip, parTip),
    { what: "weight arrow", el: "line", cls: "qf-data", pts: [c, weightTip], heads: "end" },
    {
      what: "component along the slope",
      el: "line",
      cls: "qf-line",
      pts: [c, parTip],
      heads: "end",
    },
    {
      what: "component into the slope",
      el: "line",
      cls: "qf-line",
      pts: [c, perpTip],
      heads: "end",
    },
    { what: "normal reaction", el: "line", cls: "qf-line", pts: [c, rTip], heads: "end" },
  ];
  const place = placer(H, parts);
  const ok = [
    // The angle first: it has the least room, in the corner at the foot of the slope.
    place(
      "angle",
      `${label(b.angle)}°`,
      "qf-text",
      [36, 42, 48, 56, 64, 72, 82, 92].map((r) => {
        const p = add(g.foot, [Math.cos(a / 2), -Math.sin(a / 2)], r);
        return [[p[0] + 4, p[1] + 6], "start"] as [Pt, "start"];
      }),
    ),
    place("weight", sizeText(b.weight, "N"), "qf-text", [
      ...[0.6, 0.8, 0.4, 0.95].flatMap((k) => [
        [[c[0] + 10, c[1] + w * k + 5], "start"] as [Pt, "start"],
        [[c[0] - 10, c[1] + w * k + 5], "end"] as [Pt, "end"],
      ]),
      [[weightTip[0], weightTip[1] + 22], "middle"] as [Pt, "middle"],
      ...around(weightTip, 12),
    ]),
    place("normal reaction's name", "R", "qf-text", around(rTip, 10)),
    !b.letters.parallel ||
      place(
        "letter of the component along the slope",
        b.letters.parallel,
        "qf-strong",
        around(parTip, 10),
      ),
    !b.letters.perpendicular ||
      place(
        "letter of the component into the slope",
        b.letters.perpendicular,
        "qf-strong",
        around(perpTip, 10),
      ),
  ];
  const missing = ["the angle", "the weight", "R", "a letter", "a letter"].filter(
    (_, i) => ok[i] === false,
  );
  return { H, parts, ...(missing.length ? { problem: `has no room to write ${missing[0]}` } : {}) };
}

const layout = (b: VectorBrief) => (b.setup === "resolve" ? layoutResolve(b) : layoutSlope(b));

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
const oneDecimal = (v: number) => Math.abs(v * 10 - Math.round(v * 10)) < 1e-9;

/** The letters object, checked against the keys it may hold. */
function readLetters(raw: unknown, keys: string[]): Record<string, string> | string {
  const letters = (raw ?? {}) as Record<string, unknown>;
  if (typeof letters !== "object" || Array.isArray(letters)) return "needs letters, {} for none";
  for (const [k, v] of Object.entries(letters))
    if (!keys.includes(k) || !isAskedLetter(v))
      return `letters may name ${keys.join(" and ")}, each with one letter`;
  const vs = Object.values(letters);
  if (new Set(vs).size !== vs.length) return "gives two components the same letter";
  return letters as Record<string, string>;
}

/** The angle a drawn segment makes above the horizontal, in degrees, read off its ends. */
const angleOf = (a: Pt, b: Pt) => (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI;
const lengthOf = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export const vectorDiagram: FigureKind<VectorBrief> = {
  kind: "vector-diagram",
  name: "a vector resolved into components",
  guide:
    'drawn to scale. setup "resolve": symbol: "F", "W", "T", "R" or "N" (in N), "v" or "u" (in m/s), "s" (in m) or "a" (in m/s²); size: above 0, at most 2 decimal places; angle: above the horizontal, 20 to 70 degrees, at most 1 decimal place; letters: {} or a letter for each component the question asks for ({"horizontal": "x", "vertical": "y"}). Or setup "slope": a block on a slope; weight: in N, above 0, at most 2 decimal places; angle: the slope\'s, 20 to 45 degrees; letters: {} or {"parallel": "x", "perpendicular": "y"} for the weight\'s components along and into the slope. The website writes the size and the angle, never a component\'s value.',
  read(b, fits) {
    let brief: VectorBrief;
    if (b.setup === "resolve") {
      if (typeof b.symbol !== "string" || !(b.symbol in SYMBOLS))
        return { problem: 'symbol must be one of "F", "W", "T", "R", "N", "v", "u", "s", "a"' };
      if (!isNum(b.size) || !printsExactly(b.size))
        return { problem: "size must be above 0, with at most 2 decimal places" };
      if (!isNum(b.angle) || b.angle < 20 || b.angle > 70 || !oneDecimal(b.angle))
        return { problem: "angle must be 20 to 70 degrees, with at most 1 decimal place" };
      const letters = readLetters(b.letters, ["horizontal", "vertical"]);
      if (typeof letters === "string") return { problem: letters };
      brief = {
        kind: "vector-diagram",
        setup: "resolve",
        symbol: b.symbol as Symbol,
        size: b.size,
        angle: b.angle,
        letters,
      };
    } else if (b.setup === "slope") {
      if (!isNum(b.weight) || !printsExactly(b.weight))
        return { problem: "weight must be above 0, with at most 2 decimal places" };
      if (!isNum(b.angle) || b.angle < 20 || b.angle > 45 || !oneDecimal(b.angle))
        return { problem: "slope angle must be 20 to 45 degrees, with at most 1 decimal place" };
      const letters = readLetters(b.letters, ["parallel", "perpendicular"]);
      if (typeof letters === "string") return { problem: letters };
      brief = { kind: "vector-diagram", setup: "slope", weight: b.weight, angle: b.angle, letters };
    } else return { problem: 'setup must be "resolve" or "slope"' };
    const laid = layout(brief);
    if (laid.problem) return { problem: laid.problem };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const { H, parts } = layout(b);
    const asked = (l: string | undefined, what: string) => (l ? `${what} marked ${l}` : what);
    const alt =
      b.setup === "resolve"
        ? `An arrow for ${b.symbol}, ${sizeText(b.size, SYMBOLS[b.symbol])} at ${label(b.angle)}° above the horizontal, with dashed lines from its tip to its ${asked(b.letters.horizontal, "horizontal component")} and its ${asked(b.letters.vertical, "vertical component")}.`
        : `A block on a slope at ${label(b.angle)}° to the horizontal. Its weight, ${sizeText(b.weight, "N")}, points straight down, with dashed lines to its ${asked(b.letters.parallel, "component down the slope")} and its ${asked(b.letters.perpendicular, "component into the slope")}; the normal reaction R points out of the slope.`;
    return { svg: drawParts(H, parts), alt };
  },
  check(b, d, t) {
    const out = partProblems(layout(b).parts, d, t);
    const data = d.segments.filter((s) => s.cls === "qf-data");
    if (data.length !== 1) {
      out.push("The figure must draw one qf-data arrow");
      return out;
    }
    const [from, to] = data[0].seg;
    const arrows = d.arrows.filter(
      (a) =>
        a.end && !a.start && t.near(a.from[0], from[0], 0.6) && t.near(a.from[1], from[1], 0.6),
    );
    const ratio = (a: (typeof arrows)[number]) => lengthOf(a.from, a.to) / lengthOf(from, to);
    if (b.setup === "resolve") {
      // The arrow's angle, read off its two ends.
      const theta = angleOf(from, to);
      if (Math.abs(theta - b.angle) > 0.1)
        out.push(
          `The ${b.symbol} arrow is drawn at ${t.fmt(theta)}° above the horizontal; the brief has ${label(b.angle)}°`,
        );
      const h = arrows.find((a) => t.near(a.to[1], from[1], 0.6) && a.to[0] > from[0] + 1);
      const v = arrows.find((a) => t.near(a.to[0], from[0], 0.6) && a.to[1] < from[1] - 1);
      const a = rad(b.angle);
      if (!h || Math.abs(ratio(h) - Math.cos(a)) > 0.005)
        out.push(
          `The horizontal component must be drawn ${t.fmt(Math.cos(a))} of the arrow's length, along the horizontal`,
        );
      if (!v || Math.abs(ratio(v) - Math.sin(a)) > 0.005)
        out.push(
          `The vertical component must be drawn ${t.fmt(Math.sin(a))} of the arrow's length, straight up`,
        );
      return out;
    }
    // The slope's angle, read off its sloping side; the weight straight down.
    const slope = d.segments
      .filter(
        (s) =>
          s.cls === "qf-line" &&
          Math.abs(s.seg[0][1] - s.seg[1][1]) > 1 &&
          Math.abs(s.seg[0][0] - s.seg[1][0]) > 1,
      )
      .sort((p, q) => lengthOf(...q.seg) - lengthOf(...p.seg))[0];
    const theta = slope
      ? Math.abs(
          angleOf(
            ...((slope.seg[0][0] < slope.seg[1][0]
              ? [slope.seg[0], slope.seg[1]]
              : [slope.seg[1], slope.seg[0]]) as [Pt, Pt]),
          ),
        )
      : NaN;
    if (!(Math.abs(theta - b.angle) <= 0.1))
      out.push(
        `The slope is drawn at ${t.fmt(theta)}° to the horizontal; the brief has ${label(b.angle)}°`,
      );
    if (!t.near(from[0], to[0], 0.5) || to[1] <= from[1])
      out.push("The weight must point straight down");
    const a = rad(b.angle);
    // Each component's length against the weight's, and its direction against the slope's.
    const tilt = (p: (typeof arrows)[number]) => angleOf(p.from, p.to);
    const par = arrows.find(
      (p) => Math.abs(Math.abs(tilt(p)) - (180 - theta)) < 0.5 && p.to[1] > p.from[1],
    );
    const perp = arrows.find((p) => Math.abs(tilt(p) + (90 - theta)) < 0.5);
    const normal = arrows.find((p) => Math.abs(tilt(p) - (90 + theta)) < 0.5);
    if (!normal || !perp || Math.abs(ratio(normal) - ratio(perp)) > 0.005)
      out.push(
        "The normal reaction R must point square out of the slope, as long as the component into it",
      );
    if (!par || Math.abs(ratio(par) - Math.sin(a)) > 0.005)
      out.push(
        `The component along the slope must point down it, ${t.fmt(Math.sin(a))} of the weight's length`,
      );
    if (!perp || Math.abs(ratio(perp) - Math.cos(a)) > 0.005)
      out.push(
        `The component into the slope must point square into it, ${t.fmt(Math.cos(a))} of the weight's length`,
      );
    return out;
  },
  samples: [
    {
      subject: "physics",
      question:
        "A force of 50 N acts at 35° above the horizontal, as shown. Calculate its horizontal component x and its vertical component y.",
      brief: {
        kind: "vector-diagram",
        setup: "resolve",
        symbol: "F",
        size: 50,
        angle: 35,
        letters: { horizontal: "x", vertical: "y" },
      },
    },
    {
      subject: "physics",
      question:
        "A ball is kicked at 12 m/s at 40° above the horizontal. Calculate the vertical component of its velocity, v.",
      brief: {
        kind: "vector-diagram",
        setup: "resolve",
        symbol: "v",
        size: 12,
        angle: 40,
        letters: { vertical: "v" },
      },
    },
    {
      subject: "physics",
      question:
        "A crate of weight 80 N rests on a ramp at 30° to the horizontal. Calculate the component of its weight down the ramp, P.",
      brief: {
        kind: "vector-diagram",
        setup: "slope",
        weight: 80,
        angle: 30,
        letters: { parallel: "P" },
      },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const letters = (keys: [string, string]) => {
      const out: Record<string, string> = {};
      if (r() < 0.6) out[keys[0]] = pick(["x", "P", "A"]);
      if (r() < 0.6) out[keys[1]] = pick(["y", "Q", "B"]);
      return out;
    };
    if (r() < 0.6)
      return {
        kind: "vector-diagram",
        setup: "resolve",
        symbol: pick(Object.keys(SYMBOLS)),
        size: pick([0.5, 2.4, 8, 12, 25, 50, 120, 350, 1500]),
        angle: 20 + Math.floor(r() * 51) + (r() < 0.2 ? 0.5 : 0),
        letters: letters(["horizontal", "vertical"]),
      };
    return {
      kind: "vector-diagram",
      setup: "slope",
      weight: pick([4.5, 20, 49, 80, 150, 600]),
      angle: 20 + Math.floor(r() * 26),
      letters: letters(["parallel", "perpendicular"]),
    };
  },
};
