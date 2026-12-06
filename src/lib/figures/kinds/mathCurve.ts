/**
 * A curve drawn from its equation. The brief picks one of eight equations a
 * science course plots (exponential growth or decay, 1/x and 1/x², an
 * enzyme's rate against substrate, oxygen saturation, logistic growth, the
 * spread of molecular energies, simple harmonic motion, a straight line) and
 * gives its numbers; the code works out every point.
 *
 * Nothing on it is typed science. A curve is named by a letter the question
 * uses, never by a word that could sit on the wrong curve. A marker is a
 * letter on a vertical line, and a half-life, time constant, Km or P50 is
 * placed by the code from the equation. Points are added until the line
 * drawn is the curve to within a fraction of a unit, so a fast wave can't
 * come out flat and a peak can't be cut; a curve that leaves the axes is
 * refused, not clipped.
 *
 * The check reads the drawing back with arithmetic of its own: each point's
 * coordinates are turned into values and put through the equation, each
 * axis number is held to where it is written, and a named marker is held to
 * the height the curve as drawn has there.
 */
import { PLOT, TEXT_SIZE, plotX, plotY, textWidth, type Axis } from "../figure";
import type { Pt } from "../figureCheck";
import { GRAPH_HEIGHT, frame, label, line, polyline, svgOf, text, ticks } from "../figureSvg";
import { isAskedLetter, printsExactly } from "./checked";
import type { FigureKind } from "./kind";

/** Where a wave is at x = 0, as the phase its cosine starts from. */
const STARTS = {
  peak: 0,
  "centre-down": Math.PI / 2,
  trough: Math.PI,
  "centre-up": (3 * Math.PI) / 2,
} as const;
type Start = keyof typeof STARTS;

export type CurveModel =
  | { fn: "exponential"; a: number; k: number; c?: number }
  | { fn: "inverse"; k: number; power?: 1 | 2 }
  | { fn: "michaelis-menten"; vmax: number; km: number }
  | { fn: "hill"; p50: number; n: number }
  | { fn: "logistic"; k: number; n0: number; r: number }
  | { fn: "boltzmann"; temp: number }
  | { fn: "shm"; a: number; period: number; start?: Start; c?: number }
  | { fn: "linear"; m: number; c: number };

/** A point on the first curve that the code finds, so it is never marked in the wrong place. */
const ANCHORS = ["half-life", "time-constant", "km", "p50"] as const;
type Anchor = (typeof ANCHORS)[number];

export type MathCurveBrief = {
  kind: "math-curve";
  x: Axis;
  y: Axis;
  /** One curve has no name; two are each named by a letter the question uses. */
  curves: { name?: string; model: CurveModel }[];
  /** A vertical line with a letter: at an x value, or at a named point of the first curve. */
  marker?: { at: number | Anchor; label: string };
  /** No grid and no numbers: a shape to explain, not to read values from. */
  sketch?: true;
};

const TOP = PLOT.top;
const BOTTOM = GRAPH_HEIGHT - PLOT.bottomGap;
const WIDE = PLOT.right - PLOT.left;
const TALL = BOTTOM - TOP;
const TEXT = TEXT_SIZE["qf-text"]!;
const SMALL = TEXT_SIZE["qf-small"]!;
const CLASSES = ["qf-data", "qf-data2"] as const;
/** Neighbouring points are this far apart across the plot, at most. */
const STEP = 2;
/** A line between two points is split until its middle is this close to the curve. */
const TRUE_TO = 0.3;
/** More points than this and the curve is too busy to read. */
const MOST_POINTS = 420;
/** The key's stroke beside each letter. */
const SWATCH = 24;

/** A sketch has no row of numbers under its axis, so its canvas is that much shorter. */
const heightOf = (b: MathCurveBrief) => (b.sketch ? GRAPH_HEIGHT - 20 : GRAPH_HEIGHT);

/** The equation's value at x, or NaN where it has none. */
export function evalCurveModel(m: CurveModel, x: number): number {
  switch (m.fn) {
    case "exponential":
      return m.a * Math.exp(m.k * x) + (m.c ?? 0);
    case "inverse":
      return x > 0 ? m.k / x ** (m.power ?? 1) : NaN;
    case "michaelis-menten":
      return x < 0 ? NaN : (m.vmax * x) / (m.km + x);
    case "hill": {
      if (x < 0) return NaN;
      const xn = x ** m.n;
      return (100 * xn) / (m.p50 ** m.n + xn);
    }
    case "logistic":
      return m.k / (1 + ((m.k - m.n0) / m.n0) * Math.exp(-m.r * x));
    case "boltzmann":
      // The Maxwell–Boltzmann spread of energies: the area under it is 1 at every temperature.
      return x < 0
        ? NaN
        : (2 / (Math.sqrt(Math.PI) * m.temp ** 1.5)) * Math.sqrt(x) * Math.exp(-x / m.temp);
    case "shm":
      return m.a * Math.cos((2 * Math.PI * x) / m.period + STARTS[m.start ?? "peak"]) + (m.c ?? 0);
    case "linear":
      return m.m * x + m.c;
  }
}

/** The x a named marker stands at on a curve, or why that curve has no such point. */
function anchorX(at: Anchor, m: CurveModel): number | string {
  if (at === "half-life" || at === "time-constant")
    return m.fn === "exponential" && m.k < 0
      ? (at === "half-life" ? Math.LN2 : 1) / -m.k
      : `a "${at}" marker needs the first curve to be an exponential with k below 0`;
  if (at === "km")
    return m.fn === "michaelis-menten"
      ? m.km
      : 'a "km" marker needs the first curve to be a michaelis-menten';
  return m.fn === "hill" ? m.p50 : 'a "p50" marker needs the first curve to be a hill';
}
/** The height a curve has at its named point, from what the name means and not from where it is. */
function anchorHeight(at: Anchor, m: CurveModel): number {
  if (m.fn === "exponential") return (m.c ?? 0) + m.a / (at === "half-life" ? 2 : Math.E);
  return m.fn === "michaelis-menten" ? m.vmax / 2 : 50;
}
const markerX = (b: MathCurveBrief) =>
  typeof b.marker!.at === "number"
    ? b.marker!.at
    : (anchorX(b.marker!.at, b.curves[0].model) as number);

/** Where a curve starts: the left of the axis, or for 1/x where it comes down onto the top of the plot. */
const startOf = (b: MathCurveBrief, m: CurveModel) =>
  m.fn === "inverse" ? Math.max(b.x.min, (m.k / b.y.max) ** (1 / (m.power ?? 1))) : b.x.min;

/** A curve's points across the plot: evenly spaced, with more wherever it bends between two. */
function curvePoints(b: MathCurveBrief, m: CurveModel): Pt[] {
  const at = (x: number): Pt => [plotX(x, b.x), plotY(evalCurveModel(m, x), b.y, GRAPH_HEIGHT)];
  const from = startOf(b, m);
  const n = Math.max(2, Math.ceil((plotX(b.x.max, b.x) - plotX(from, b.x)) / STEP));
  const xs = Array.from({ length: n + 1 }, (_, i) => from + ((b.x.max - from) * i) / n);
  const out: Pt[] = [at(xs[0])];
  const fill = (x0: number, x1: number, depth: number) => {
    const mid = (x0 + x1) / 2;
    const [p0, p1, pm] = [at(x0), at(x1), at(mid)];
    if (depth >= 6 || !(Math.abs(pm[1] - (p0[1] + p1[1]) / 2) > TRUE_TO)) return;
    fill(x0, mid, depth + 1);
    out.push(pm);
    fill(mid, x1, depth + 1);
  };
  for (let i = 1; i <= n && out.length <= MOST_POINTS; i++) {
    fill(xs[i - 1], xs[i], 0);
    out.push(at(xs[i]));
  }
  return out;
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function readAxis(a: unknown, name: string, isX: boolean): Axis | string {
  const ax = a as Axis | null;
  const title = typeof ax?.title === "string" ? ax.title.trim() : "";
  if (!ax || !title || [...title].length > 28)
    return `${name} axis needs a title of at most 28 characters`;
  if (![ax.min, ax.max, ax.step].every(isNum) || ax.max <= ax.min || ax.step <= 0)
    return `${name} axis needs min < max and a positive step`;
  const steps = (ax.max - ax.min) / ax.step;
  if (Math.abs(steps - Math.round(steps)) > 1e-6 || Math.round(steps) < 2 || Math.round(steps) > 12)
    return `${name} axis must run from min to max in 2 to 12 whole steps`;
  const axis = { title, min: ax.min, max: ax.max, step: ax.step };
  if (!ticks(axis).every(printsExactly))
    return `${name} axis numbers need at most 2 decimal places`;
  const widest = Math.max(...ticks(axis).map((v) => textWidth(label(v), SMALL)));
  if (widest > (isX ? 28 : 46)) return `${name} axis numbers are too long to fit`;
  return axis;
}

function readModel(raw: unknown): CurveModel | string {
  const m = raw as Record<string, unknown> | null;
  if (!m || typeof m !== "object") return "each curve needs a model";
  const optional = (v: unknown): v is number | undefined => v === undefined || isNum(v);
  switch (m.fn) {
    case "exponential":
      if (!isNum(m.a) || m.a === 0 || !isNum(m.k) || m.k === 0 || !optional(m.c))
        return "exponential needs a and k, neither 0, and an optional c";
      return { fn: "exponential", a: m.a, k: m.k, ...(m.c ? { c: m.c } : {}) };
    case "inverse":
      if (!isNum(m.k) || m.k <= 0 || (m.power !== undefined && m.power !== 1 && m.power !== 2))
        return "inverse needs k above 0 and power 1 or 2";
      return { fn: "inverse", k: m.k, ...(m.power === 2 ? { power: 2 } : {}) };
    case "michaelis-menten":
      if (!isNum(m.vmax) || m.vmax <= 0 || !isNum(m.km) || m.km <= 0)
        return "michaelis-menten needs vmax and km above 0";
      return { fn: "michaelis-menten", vmax: m.vmax, km: m.km };
    case "hill":
      if (!isNum(m.p50) || m.p50 <= 0 || !isNum(m.n) || m.n < 1 || m.n > 6)
        return "hill needs p50 above 0 and n from 1 to 6";
      return { fn: "hill", p50: m.p50, n: m.n };
    case "logistic":
      if (!isNum(m.k) || !isNum(m.n0) || m.n0 <= 0 || m.n0 >= m.k || !isNum(m.r) || m.r <= 0)
        return "logistic needs 0 < n0 < k and r above 0";
      return { fn: "logistic", k: m.k, n0: m.n0, r: m.r };
    case "boltzmann":
      if (!isNum(m.temp) || m.temp <= 0) return "boltzmann needs temp above 0";
      return { fn: "boltzmann", temp: m.temp };
    case "shm": {
      const start = m.start ?? "peak";
      if (
        !isNum(m.a) ||
        m.a <= 0 ||
        !isNum(m.period) ||
        m.period <= 0 ||
        !optional(m.c) ||
        typeof start !== "string" ||
        !Object.hasOwn(STARTS, start)
      )
        return 'shm needs a and period above 0, an optional c, and start "peak", "centre-up", "trough" or "centre-down"';
      return {
        fn: "shm",
        a: m.a,
        period: m.period,
        ...(start !== "peak" ? { start: start as Start } : {}),
        ...(m.c ? { c: m.c } : {}),
      };
    }
    case "linear":
      if (!isNum(m.m) || !isNum(m.c)) return "linear needs m and c";
      return { fn: "linear", m: m.m, c: m.c };
    default:
      return 'a model\'s fn is "exponential", "inverse", "michaelis-menten", "hill", "logistic", "boltzmann", "shm" or "linear"';
  }
}

/** Why a curve can't be shown truly on these axes, if it can't. */
function curveProblem(b: MathCurveBrief, m: CurveModel): string | null {
  const fromZero = ["inverse", "michaelis-menten", "hill", "boltzmann"];
  if (fromZero.includes(m.fn) && b.x.min < 0)
    return `a ${m.fn} curve needs an x axis that starts at 0 or above`;
  const from = startOf(b, m);
  if (!(from - b.x.min <= 0.5 * (b.x.max - b.x.min)))
    return "a curve only comes onto these axes past halfway along: choose axes that hold more of it";
  const slack = 1e-9 * (b.y.max - b.y.min);
  let [low, high] = [Infinity, -Infinity];
  for (let i = 0; i <= 560; i++) {
    const x = from + ((b.x.max - from) * i) / 560;
    const y = evalCurveModel(m, x);
    if (!Number.isFinite(y) || y < b.y.min - slack || y > b.y.max + slack)
      return `a curve leaves the y axis at x = ${label(x)}: choose axes that hold all of it from x min to x max`;
    [low, high] = [Math.min(low, y), Math.max(high, y)];
  }
  if (m.fn !== "linear" && high - low < 0.15 * (b.y.max - b.y.min))
    return "a curve is nearly flat on these axes: choose a y axis it fills";
  if (m.fn === "shm") {
    const cycles = (b.x.max - b.x.min) / m.period;
    if (cycles < 0.5 || cycles > 6)
      return "an shm curve shows from half a cycle to 6 cycles: choose the x axis or the period to suit";
  }
  if (curvePoints(b, m).length > MOST_POINTS)
    return "a curve changes too fast to draw on these axes";
  return null;
}

/** Where each of two curves' key starts on the top row: a stroke and its letter, ending at the plot's right. */
function keySpots(b: MathCurveBrief): [number, number] {
  const widths = b.curves.map((c) => SWATCH + 6 + textWidth(c.name!, TEXT));
  const second = PLOT.right - widths[1];
  return [second - 14 - widths[0], second];
}

/** Where the marker's letter goes: beside its line, in the first place no curve passes. */
function markerSpot(b: MathCurveBrief, mx: number, curves: Pt[]) {
  const w = textWidth(b.marker!.label, TEXT);
  const sides =
    mx < (PLOT.left + PLOT.right) / 2 ? (["start", "end"] as const) : (["end", "start"] as const);
  const spots = [TOP + 18, BOTTOM - 10, (TOP + BOTTOM) / 2].flatMap((y) =>
    sides.map((anchor) => ({ x: anchor === "start" ? mx + 6 : mx - 6, y, anchor })),
  );
  const clear = (s: (typeof spots)[number]) => {
    const x0 = s.anchor === "start" ? s.x : s.x - w;
    if (x0 < PLOT.left + 4 || x0 + w > PLOT.right - 2) return false;
    return !curves.some(
      ([px, py]) => px > x0 - 6 && px < x0 + w + 6 && py > s.y - 0.8 * TEXT - 6 && py < s.y + 10,
    );
  };
  return spots.find(clear) ?? spots[0];
}

/** A subscript's digit, or −1: T₁ and T₂ say which curve is the cooler. */
const subscript = (name: string) => "₀₁₂₃₄₅₆₇₈₉".indexOf([...name][1] ?? " ");

export const mathCurve: FigureKind<MathCurveBrief> = {
  kind: "math-curve",
  name: "a curve drawn from its equation",
  guide:
    'a smooth curve the website plots from its equation. x and y: axes ({title, min, max, step}); curves: 1 or 2 {name, model}, where model is {fn: "exponential", a, k, c?} (a·e^(kx) + c), {fn: "inverse", k, power: 1 or 2} (k/x or k/x²), {fn: "michaelis-menten", vmax, km}, {fn: "hill", p50, n} (percentage saturation, levelling off at 100), {fn: "logistic", k, n0, r} (growth from n0 to the limit k), {fn: "boltzmann", temp} (the spread of molecular energies; temp in the x axis\'s units, and every curve has the same area), {fn: "shm", a, period, start?: "peak", "centre-up", "trough" or "centre-down" at x = 0, c?} or {fn: "linear", m, c}. Every curve stays on the axes from x min to x max (1/x starts where it comes onto them) and fills at least a sixth of the y axis; an shm curve shows half a cycle to 6 cycles. One curve takes no name; two each take a letter the question uses ("A" and "B", or "T₁" and "T₂" with T₁ the cooler), never a word. marker (optional): {at, label} draws a vertical line: at is an x value, or "half-life" or "time-constant" (an exponential with k below 0), "km" or "p50", which the website works out for the first curve; label is one letter the question uses, or "Ea" on a boltzmann. sketch: true leaves the grid and the numbers off, for a shape to explain and not to read. Axis numbers have at most 2 decimal places.',
  read(b, fits) {
    const x = readAxis(b.x, "x", true);
    if (typeof x === "string") return { problem: x };
    const y = readAxis(b.y, "y", false);
    if (typeof y === "string") return { problem: y };
    const raw = b.curves as { name?: unknown; model?: unknown }[];
    if (!Array.isArray(raw) || raw.length < 1 || raw.length > 2)
      return { problem: "needs 1 or 2 curves" };
    const curves: MathCurveBrief["curves"] = [];
    for (const c of raw) {
      const model = readModel(c?.model);
      if (typeof model === "string") return { problem: model };
      const name = typeof c.name === "string" ? c.name.trim() : c.name;
      if (raw.length === 2 && !isAskedLetter(name))
        return {
          problem:
            'two curves each need a name that is a letter the question uses ("A", "B", "T₁", "T₂"), never a word',
        };
      // A single curve's name is dropped: the question says what it is.
      curves.push(raw.length === 2 ? { name: name as string, model } : { model });
    }
    if (curves.length === 2) {
      const [a, c] = curves;
      if (a.name === c.name) return { problem: "the two curves need different names" };
      if (JSON.stringify(a.model) === JSON.stringify(c.model))
        return { problem: "the two curves are the same curve" };
      const [i, j] = [subscript(a.name!), subscript(c.name!)];
      if (
        a.model.fn === "boltzmann" &&
        c.model.fn === "boltzmann" &&
        [...a.name!][0] === [...c.name!][0] &&
        i >= 0 &&
        j >= 0 &&
        (i - j) * (a.model.temp - c.model.temp) <= 0
      )
        return { problem: "the lower subscript names the cooler curve: give it the lower temp" };
    }
    if (b.sketch !== undefined && typeof b.sketch !== "boolean")
      return { problem: "sketch is true or left out" };
    let marker: MathCurveBrief["marker"];
    if (b.marker !== undefined && b.marker !== null) {
      const mk = b.marker as { at?: unknown; label?: unknown };
      const named = ANCHORS.find((a) => a === mk.at);
      const at = named ? anchorX(named, curves[0].model) : mk.at;
      if (typeof at === "string" && named) return { problem: at };
      if (!isNum(at))
        return {
          problem: 'marker needs at: an x value, or "half-life", "time-constant", "km" or "p50"',
        };
      const letter = typeof mk.label === "string" ? mk.label.trim() : mk.label;
      const isEa = letter === "Ea";
      if (
        !isAskedLetter(letter) ||
        (isEa && (named !== undefined || curves.some((c) => c.model.fn !== "boltzmann")))
      )
        return { problem: 'marker label is one letter the question uses, or "Ea" on a boltzmann' };
      if (curves.some((c) => c.name === letter))
        return { problem: "the marker and a curve share a letter" };
      const edge = 0.08 * (x.max - x.min);
      if (at <= x.min + edge || at >= x.max - edge)
        return {
          problem: named
            ? `the ${named} (x = ${label(at)}) must sit clearly inside the x axis`
            : "marker at must sit clearly inside the x axis",
        };
      marker = { at: named ?? at, label: letter };
    }
    const brief: MathCurveBrief = {
      kind: "math-curve",
      x,
      y,
      curves,
      ...(marker ? { marker } : {}),
      ...(b.sketch === true ? { sketch: true } : {}),
    };
    for (const c of curves) {
      const problem = curveProblem(brief, c.model);
      if (problem) return { problem };
    }
    if (curves.length === 2 && keySpots(brief)[0] < 16 + textWidth(y.title, TEXT) + 12)
      return { problem: "the y axis title is too long to leave room for the two curves' letters" };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const H = heightOf(b);
    const body = b.sketch
      ? [
          line("qf-line", PLOT.left, BOTTOM, PLOT.right, BOTTOM),
          line("qf-line", PLOT.left, TOP, PLOT.left, BOTTOM),
          text("qf-text", 204, H - 14, "middle", [b.x.title]),
          text("qf-text", 16, 22, "start", [b.y.title]),
        ]
      : frame(H, b.x, b.y, b.x.title);
    const curves = b.curves.map((c) => curvePoints(b, c.model));
    curves.forEach((pts, i) => body.push(polyline(CLASSES[i], pts)));
    if (b.marker) {
      const mx = plotX(markerX(b), b.x);
      const spot = markerSpot(b, mx, curves.flat());
      body.push(line("qf-line", mx, TOP, mx, BOTTOM));
      body.push(text("qf-strong", spot.x, spot.y, spot.anchor, [b.marker.label]));
    }
    if (b.curves.length === 2)
      keySpots(b).forEach((x, i) =>
        body.push(
          line(CLASSES[i], x, 17, x + SWATCH, 17),
          text("qf-text", x + SWATCH + 6, 22, "start", [b.curves[i].name!]),
        ),
      );
    // Only what is drawn: never the equation, a marker's place or a value the question may ask for.
    const lines =
      b.curves.length === 2
        ? `two curves, ${b.curves[0].name} and ${b.curves[1].name}`
        : "one curve";
    return {
      svg: svgOf(H, body),
      alt: `A graph of ${b.y.title} against ${b.x.title} with ${lines}.${b.marker ? ` A vertical line is marked ${b.marker.label}.` : ""}${b.sketch ? " The axes carry no numbers." : ""}`,
    };
  },
  check(b, d, t) {
    const out: string[] = [];
    const H = heightOf(b);
    if (d.H !== H) out.push(`The canvas is ${d.H} high; this graph needs ${H}`);
    // The drawing read back into values, with arithmetic of its own.
    const [xSpan, ySpan] = [b.x.max - b.x.min, b.y.max - b.y.min];
    const xAt = (px: number) => b.x.min + ((px - PLOT.left) / WIDE) * xSpan;
    const yAt = (py: number) => b.y.min + ((BOTTOM - py) / TALL) * ySpan;
    const down = (v: number) => BOTTOM - ((v - b.y.min) / ySpan) * TALL;
    const across = (v: number) => PLOT.left + ((v - b.x.min) / xSpan) * WIDE;
    /**
     * How far a point may sit from its equation's height: the 0.6 every
     * drawing is allowed, and as far as the curve moves in the hundredth of a
     * unit that writing x to 2 decimal places can shift it.
     */
    const allowed = (m: CurveModel, px: number) => {
      const [lo, mid, hi] = [-0.01, 0, 0.01].map((e) => down(evalCurveModel(m, xAt(px + e))));
      const moves = [lo, hi].filter(Number.isFinite).map((v) => Math.abs(v - mid));
      return 0.6 + Math.max(0, ...moves);
    };

    if (d.dataLines.length !== b.curves.length)
      out.push(
        `${d.dataLines.length} curves are drawn; the brief has ${b.curves.length === 1 ? "one" : "two"}`,
      );
    b.curves.forEach((c, i) => {
      const which = b.curves.length > 1 ? `Curve ${c.name}` : "The curve";
      const drawn = d.dataLines.filter((l) => l.cls === CLASSES[i]);
      if (drawn.length !== 1) {
        out.push(`${which} is not drawn once as a ${CLASSES[i]} line`);
        return;
      }
      const pts = drawn[0].pts;
      const [first, last] = [pts[0], pts[pts.length - 1]];
      // It runs the whole axis: only 1/x may start further in, where it comes down from the plot's top.
      const fromTop = c.model.fn === "inverse" && t.near(first[1], TOP);
      if (!t.near(first[0], PLOT.left) && !fromTop)
        out.push(`${which} starts at ${t.at(first)}, not at the left of the axis`);
      if (!t.near(last[0], PLOT.right))
        out.push(`${which} stops at ${t.at(last)}, short of the right of the axis`);
      const off = (px: number, py: number) => Math.abs(py - down(evalCurveModel(c.model, xAt(px))));
      for (let k = 0; k < pts.length; k++) {
        const [px, py] = pts[k];
        if (!(off(px, py) <= allowed(c.model, px))) {
          out.push(`${which} is off its equation at ${t.at(pts[k])}`);
          break;
        }
        if (k === 0) continue;
        const [ox, oy] = pts[k - 1];
        if (px < ox - 0.011 || px - ox > STEP + 0.6) {
          out.push(`${which} jumps between ${t.at(pts[k - 1])} and ${t.at(pts[k])}`);
          break;
        }
        const [mx, my] = [(ox + px) / 2, (oy + py) / 2];
        if (!(off(mx, my) <= allowed(c.model, mx) + 0.4)) {
          out.push(`${which} cuts a corner of its equation near ${t.at([mx, my])}`);
          break;
        }
      }
    });

    // Every text is one the brief has, where the graph puts it, and nothing else is written.
    const pieces = t.pieces();
    const held = new Set<number>();
    const hold = (what: string, is: (p: (typeof pieces)[number]) => boolean) => {
      const k = pieces.findIndex((p, i) => !held.has(i) && is(p));
      if (k < 0) out.push(`${what} is missing or out of place`);
      else held.add(k);
      return pieces[k];
    };
    hold(
      `The x axis title "${b.x.title}"`,
      (p) =>
        p.text === b.x.title &&
        p.cls === "qf-text" &&
        p.anchor === "middle" &&
        t.near(p.x, 204, 1) &&
        t.near(p.y, H - 14, 1),
    );
    hold(
      `The y axis title "${b.y.title}"`,
      (p) =>
        p.text === b.y.title &&
        p.cls === "qf-text" &&
        p.anchor === "start" &&
        t.near(p.x, 16, 1) &&
        t.near(p.y, 22, 1),
    );
    // An axis number is held to the value its own place has on the axis.
    let [along, up] = [0, 0];
    pieces.forEach((p, i) => {
      if (p.cls !== "qf-small") return;
      held.add(i);
      const v = Number(p.text.replace("−", "-"));
      if (b.sketch || !Number.isFinite(v)) out.push(`Text "${p.text}" is not part of the graph`);
      else if (p.anchor === "middle" && t.near(p.y, H - 38, 1) && Math.abs(across(v) - p.x) <= 0.3)
        along++;
      else if (
        p.anchor === "end" &&
        t.near(p.x, PLOT.left - 8, 1) &&
        Math.abs(down(v) - (p.y - 5)) <= 0.3
      )
        up++;
      else
        out.push(
          `The number ${p.text} at ${t.at([p.x, p.y])} is not where the axis has that value`,
        );
    });
    if (!b.sketch && (along < 2 || up < 2))
      out.push("An axis has fewer than two numbers, so its scale can't be read");

    // The grid stands on the axes' steps, the two axes are drawn, and the marker is the only other line.
    const onStep = (v: number, a: Axis) =>
      Math.abs((v - a.min) / a.step - Math.round((v - a.min) / a.step)) <=
      (0.3 / a.step) * ((a.max - a.min) / (a === b.x ? WIDE : TALL));
    for (const s of d.segments.filter((s) => s.cls === "qf-thin")) {
      const [[x1, y1], [x2, y2]] = s.seg;
      const upright = Math.abs(x1 - x2) < 0.01;
      if (b.sketch || !(upright ? onStep(xAt(x1), b.x) : onStep(yAt(y1), b.y) && y1 === y2))
        out.push(`A grid line at ${t.at(s.seg[0])} is not on a step of its axis`);
    }
    if (
      !t.hasLine([PLOT.left, BOTTOM], [PLOT.right, BOTTOM]) ||
      !t.hasLine([PLOT.left, TOP], [PLOT.left, BOTTOM])
    )
      out.push("An axis line is missing");
    const count = (name: string, cls: string) =>
      d.shapes.filter((s) => s.name === name && s.cls === cls).length;
    for (const s of d.shapes) {
      const lineOf = ["qf-thin", "qf-line", ...CLASSES].includes(s.cls) && s.name === "line";
      const curve = s.name === "polyline" && (s.cls === "qf-data" || s.cls === "qf-data2");
      if (!lineOf && !curve) out.push(`${t.tagOf(s)} at ${t.at(s.at)} is not part of the graph`);
    }
    if (count("line", "qf-line") !== (b.marker ? 3 : 2))
      out.push("A line is drawn that is not an axis or the marker");

    if (b.marker) {
      const m = b.curves[0].model;
      const { at } = b.marker;
      const uprights = d.segments.filter(
        (s) =>
          s.cls === "qf-line" &&
          Math.abs(s.seg[0][0] - s.seg[1][0]) < 0.01 &&
          !t.near(s.seg[0][0], PLOT.left),
      );
      const mx = uprights[0]?.seg[0][0];
      if (uprights.length !== 1 || !t.hasLine([mx, TOP], [mx, BOTTOM]))
        out.push("The marker's line is not drawn once, the height of the plot");
      else {
        if (!t.near(mx, across(markerX(b))))
          out.push(
            `The marker stands at x = ${t.fmt(xAt(mx))}, not at ${typeof at === "number" ? at : `the ${at}`}`,
          );
        if (typeof at !== "number") {
          // A named marker is held to what its name means, read off the curve as it is drawn.
          const pts = d.dataLines.find((l) => l.cls === CLASSES[0])?.pts ?? [];
          const k = pts.findIndex((p, i) => i > 0 && p[0] >= mx);
          const want = anchorHeight(at, m);
          const py =
            k > 0
              ? pts[k - 1][1] +
                ((mx - pts[k - 1][0]) / (pts[k][0] - pts[k - 1][0] || 1)) *
                  (pts[k][1] - pts[k - 1][1])
              : NaN;
          if (!(Math.abs(py - down(want)) <= 1.2))
            out.push(
              `The ${at} marker stands where the curve is at ${t.fmt(yAt(py))}, not at ${t.fmt(want)}`,
            );
        }
        hold(
          `The marker's letter ${b.marker.label}`,
          (p) => p.text === b.marker!.label && p.cls === "qf-strong" && Math.abs(p.x - mx) <= 6.5,
        );
      }
    }

    // Two curves: each letter sits beside a stroke of its own curve's colour, and one curve has no key.
    b.curves.forEach((c, i) => {
      if (b.curves.length < 2) return;
      const letter = hold(
        `Curve ${c.name}'s letter in the key`,
        (p) =>
          p.text === c.name && p.cls === "qf-text" && p.anchor === "start" && t.near(p.y, 22, 1),
      );
      const stroke = d.segments.some(
        ({ seg: [[x1, y1], [x2, y2]], cls }) =>
          cls === CLASSES[i] &&
          t.near(y1, 17) &&
          t.near(y2, 17) &&
          t.near(Math.abs(x2 - x1), SWATCH, 1) &&
          letter !== undefined &&
          t.near(Math.max(x1, x2) + 6, letter.x, 1),
      );
      if (letter && !stroke)
        out.push(`Curve ${c.name}'s letter is not beside a ${CLASSES[i]} stroke`);
    });
    for (const cls of CLASSES)
      if (count("line", cls) !== (b.curves.length === 2 ? 1 : 0))
        out.push(`The key's ${cls} stroke is not drawn once, or is drawn without a second curve`);
    pieces.forEach((p, i) => {
      if (!held.has(i)) out.push(`Text "${p.text}" is not part of the graph`);
    });
    return out;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "The graph shows how the energies of the molecules in a gas are spread out at two temperatures. The line Ea marks the activation energy of a reaction. Which curve, T₁ or T₂, is at the higher temperature? Use the graph to explain why the reaction is faster at that temperature.",
      brief: {
        kind: "math-curve",
        sketch: true,
        x: { title: "energy", min: 0, max: 10, step: 2 },
        y: { title: "number of molecules", min: 0, max: 0.3, step: 0.1 },
        curves: [
          { name: "T₁", model: { fn: "boltzmann", temp: 1.8 } },
          { name: "T₂", model: { fn: "boltzmann", temp: 2.8 } },
        ],
        marker: { at: 6.5, label: "Ea" },
      },
    },
    {
      subject: "biology",
      question:
        "The graph shows how saturated haemoglobin is with oxygen at different partial pressures of oxygen. One curve is for adult haemoglobin and the other is for fetal haemoglobin. Which curve, A or B, is fetal haemoglobin? Explain why this difference matters for the fetus.",
      brief: {
        kind: "math-curve",
        x: { title: "pO₂ in kPa", min: 0, max: 14, step: 2 },
        y: { title: "saturation in %", min: 0, max: 100, step: 20 },
        curves: [
          { name: "A", model: { fn: "hill", p50: 3.6, n: 2.8 } },
          { name: "B", model: { fn: "hill", p50: 2.4, n: 2.8 } },
        ],
      },
    },
    {
      subject: "physics",
      question:
        "A capacitor discharges through a resistor. The graph shows the p.d. across the capacitor against time. Use the graph to find the time constant of the circuit.",
      brief: {
        kind: "math-curve",
        x: { title: "time in s", min: 0, max: 20, step: 4 },
        y: { title: "p.d. in V", min: 0, max: 12, step: 2 },
        curves: [{ model: { fn: "exponential", a: 12, k: -0.25 } }],
      },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const between = (lo: number, hi: number, dp = 1) => Number((lo + r() * (hi - lo)).toFixed(dp));
    const sketch = r() < 0.3 ? { sketch: true } : {};
    const letter = () => pick(["T", "t", "x", "K", "P", "τ"]);
    const time = { title: "time in s", min: 0, max: 20, step: 4 };
    switch (Math.floor(r() * 8)) {
      case 0: {
        const decay = r() < 0.7;
        return {
          kind: "math-curve",
          ...sketch,
          x: time,
          y: { title: "p.d. in V", min: 0, max: 12, step: 2 },
          curves: [
            {
              model: {
                fn: "exponential",
                a: decay ? 4 + Math.floor(r() * 9) : between(0.5, 2),
                k: decay ? -between(0.05, 0.6, 2) : between(0.05, 0.16, 2),
                ...(r() < 0.2 ? { c: 1 } : {}),
              },
            },
          ],
          ...(r() < 0.6
            ? {
                marker: {
                  at: pick(["half-life", "time-constant", between(1, 19)]),
                  label: letter(),
                },
              }
            : {}),
        };
      }
      case 1:
        return {
          kind: "math-curve",
          ...sketch,
          x: { title: "distance in m", min: pick([0, 0, 1]), max: 10, step: 1 },
          y: { title: "force in N", min: 0, max: 100, step: 20 },
          curves: [{ model: { fn: "inverse", k: between(2, 400), power: pick([1, 2]) } }],
          ...(r() < 0.3 ? { marker: { at: between(1, 9), label: letter() } } : {}),
        };
      case 2:
        return {
          kind: "math-curve",
          ...sketch,
          x: { title: "[S] in mmol/dm³", min: 0, max: 12, step: 2 },
          y: { title: "rate", min: 0, max: 100, step: 20 },
          curves: [
            { model: { fn: "michaelis-menten", vmax: between(30, 120, 0), km: between(0.3, 6) } },
          ],
          ...(r() < 0.5
            ? { marker: { at: pick(["km", "p50", between(1, 11)]), label: letter() } }
            : {}),
        };
      case 3: {
        const two = r() < 0.5;
        const curve = (name: string) => ({
          ...(two ? { name } : {}),
          model: { fn: "hill", p50: between(1.5, 6), n: between(1, 4) },
        });
        return {
          kind: "math-curve",
          ...sketch,
          x: { title: "pO₂ in kPa", min: 0, max: 14, step: 2 },
          y: {
            title: pick(["saturation in %", "percentage saturation of Hb"]),
            min: 0,
            max: 100,
            step: 20,
          },
          curves: two ? [curve("A"), curve(pick(["B", "B", "A", "fetal"]))] : [curve("")],
          ...(r() < 0.4 ? { marker: { at: "p50", label: letter() } } : {}),
        };
      }
      case 4:
        return {
          kind: "math-curve",
          ...sketch,
          x: { title: "time in days", min: 0, max: 20, step: 4 },
          y: { title: "population", min: 0, max: 100, step: 20 },
          curves: [
            {
              model: {
                fn: "logistic",
                k: between(40, 120, 0),
                n0: between(1, 10, 0),
                r: between(0.1, 1.2),
              },
            },
          ],
        };
      case 5: {
        const two = r() < 0.6;
        const names = pick([
          ["T₁", "T₂"],
          ["T₁", "T₂"],
          ["A", "B"],
        ]);
        return {
          kind: "math-curve",
          ...sketch,
          x: { title: "energy", min: 0, max: 10, step: 2 },
          y: { title: "number of molecules", min: 0, max: pick([0.3, 0.4, 0.5]), step: 0.1 },
          curves: two
            ? names.map((name) => ({ name, model: { fn: "boltzmann", temp: between(1, 4) } }))
            : [{ model: { fn: "boltzmann", temp: between(1, 4) } }],
          ...(r() < 0.6 ? { marker: { at: between(1, 9), label: pick(["Ea", "Ea", "E"]) } } : {}),
        };
      }
      case 6:
        return {
          kind: "math-curve",
          ...sketch,
          x: time,
          y: { title: "displacement in cm", min: -5, max: 5, step: 1 },
          curves: [
            {
              model: {
                fn: "shm",
                a: between(0.5, 5.5),
                period: between(1, 44),
                start: pick(["peak", "centre-up", "trough", "centre-down"]),
              },
            },
          ],
          ...(r() < 0.3 ? { marker: { at: between(2, 18), label: letter() } } : {}),
        };
      default:
        return {
          kind: "math-curve",
          ...sketch,
          x: time,
          y: { title: "velocity in m/s", min: 0, max: 12, step: 2 },
          curves: [{ model: { fn: "linear", m: between(-0.7, 0.7, 2), c: between(0, 12) } }],
        };
    }
  },
};
