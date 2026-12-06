/**
 * A parametric equation curve: the brief names a certified mathematical model
 * (exponential decay/growth, inverse/inverse-square, Michaelis–Menten enzyme
 * kinetics, Hill oxygen dissociation, logistic population growth, normalised
 * Maxwell–Boltzmann energy distribution, SHM cosine wave, or linear relation)
 * and its parameters. Code evaluates the exact equation at 64 points across the
 * axes so no curve is ever hand-sketched by approximation, and the checker
 * verifies every plotted polyline directly against the equation.
 */
import { CANVAS_WIDTH, PLOT, TEXT_SIZE, plotX, plotY, textWidth, type Axis } from "../figure";
import type { Pt } from "../figureCheck";
import { GRAPH_HEIGHT, frame, label, line, num, polyline, svgOf, text, ticks } from "../figureSvg";
import type { FigureKind } from "./kind";

export type CurveModel =
  | { fn: "exponential"; a: number; k: number; c?: number }
  | { fn: "inverse"; k: number; power?: 1 | 2 }
  | { fn: "michaelis-menten"; vmax: number; km: number }
  | { fn: "hill"; p50: number; n: number; max?: number }
  | { fn: "logistic"; k: number; n0: number; r: number }
  | { fn: "boltzmann"; temp: number; scale?: number }
  | { fn: "shm"; a: number; omega: number; phi?: number; c?: number }
  | { fn: "linear"; m: number; c: number };

export type CurveSeries = {
  name: string;
  model: CurveModel;
};

export type MathCurveBrief = {
  kind: "math-curve";
  x: Axis;
  y: Axis;
  curves: CurveSeries[];
  marker?: { x: number; label: string };
};

const H = GRAPH_HEIGHT;
const SAMPLES = 64;
const SMALL = TEXT_SIZE["qf-small"]!;
const TEXT = TEXT_SIZE["qf-text"]!;

/** Exact mathematical value of a certified science equation at x, or NaN if undefined. */
export function evalCurveModel(m: CurveModel, x: number): number {
  switch (m.fn) {
    case "exponential":
      return m.a * Math.exp(m.k * x) + (m.c ?? 0);
    case "inverse": {
      if (x <= 0) return NaN;
      const p = m.power ?? 1;
      return m.k / x ** p;
    }
    case "michaelis-menten":
      return x < 0 || m.km + x === 0 ? NaN : (m.vmax * x) / (m.km + x);
    case "hill": {
      if (x < 0) return NaN;
      const top = m.max ?? 100;
      const xn = x ** m.n;
      const pn = m.p50 ** m.n;
      return (top * xn) / (pn + xn);
    }
    case "logistic": {
      if (m.n0 <= 0 || m.k <= 0) return NaN;
      return m.k / (1 + ((m.k - m.n0) / m.n0) * Math.exp(-m.r * x));
    }
    case "boltzmann": {
      if (x < 0 || m.temp <= 0) return NaN;
      // Normalised Maxwell–Boltzmann distribution: total integral from 0 to ∞ is strictly 1.
      const k = 2 / (Math.sqrt(Math.PI) * m.temp ** 1.5);
      return (m.scale ?? 1) * k * Math.sqrt(x) * Math.exp(-x / m.temp);
    }
    case "shm":
      return m.a * Math.cos(m.omega * x + (m.phi ?? 0)) + (m.c ?? 0);
    case "linear":
      return m.m * x + m.c;
  }
}

/** Sampled screen coordinates of one equation curve clipped cleanly to the plot area. */
export function sampleCurvePoints(b: MathCurveBrief, m: CurveModel): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const x = b.x.min + ((b.x.max - b.x.min) * i) / SAMPLES;
    const y = evalCurveModel(m, x);
    if (!Number.isFinite(y)) continue;
    if (y < b.y.min - 1e-6 || y > b.y.max + 1e-6) continue;
    const clampedY = Math.max(b.y.min, Math.min(b.y.max, y));
    pts.push([plotX(x, b.x), plotY(clampedY, b.y, H)]);
  }
  return pts;
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isText = (v: unknown, max = 28): v is string =>
  typeof v === "string" && v.trim().length > 0 && [...v.trim()].length <= max;

function readAxis(a: unknown, name: string, isX: boolean): Axis | string {
  const ax = a as Axis | null;
  if (!ax || !isText(ax.title)) return `${name} axis needs a title of at most 28 characters`;
  if (![ax.min, ax.max, ax.step].every(isNum) || ax.max <= ax.min || ax.step <= 0)
    return `${name} axis needs min < max and a positive step`;
  const steps = (ax.max - ax.min) / ax.step;
  if (Math.abs(steps - Math.round(steps)) > 1e-6 || Math.round(steps) < 2 || Math.round(steps) > 12)
    return `${name} axis must run from min to max in 2 to 12 whole steps`;
  const widest = Math.max(...ticks(ax).map((v) => textWidth(label(v), SMALL)));
  if (widest > (isX ? 28 : 46)) return `${name} axis numbers are too long to fit`;
  return { title: ax.title.trim(), min: ax.min, max: ax.max, step: ax.step };
}

function readModel(raw: unknown): CurveModel | string {
  const m = raw as Record<string, unknown> | null;
  if (!m || typeof m !== "object") return "curve model must be an object";
  switch (m.fn) {
    case "exponential":
      if (!isNum(m.a) || !isNum(m.k) || (m.c !== undefined && !isNum(m.c)))
        return "exponential needs numeric a, k and optional c";
      return { fn: "exponential", a: m.a, k: m.k, ...(m.c !== undefined ? { c: m.c } : {}) };
    case "inverse":
      if (!isNum(m.k) || m.k <= 0 || (m.power !== undefined && m.power !== 1 && m.power !== 2))
        return "inverse needs k > 0 and power 1 or 2";
      return { fn: "inverse", k: m.k, ...(m.power !== undefined ? { power: m.power } : {}) };
    case "michaelis-menten":
      if (!isNum(m.vmax) || m.vmax <= 0 || !isNum(m.km) || m.km <= 0)
        return "michaelis-menten needs vmax > 0 and km > 0";
      return { fn: "michaelis-menten", vmax: m.vmax, km: m.km };
    case "hill":
      if (
        !isNum(m.p50) ||
        m.p50 <= 0 ||
        !isNum(m.n) ||
        m.n < 1 ||
        m.n > 6 ||
        (m.max !== undefined && (!isNum(m.max) || m.max <= 0))
      )
        return "hill needs p50 > 0 and n between 1 and 6";
      return {
        fn: "hill",
        p50: m.p50,
        n: m.n,
        ...(m.max !== undefined ? { max: m.max } : {}),
      };
    case "logistic":
      if (
        !isNum(m.k) ||
        m.k <= 0 ||
        !isNum(m.n0) ||
        m.n0 <= 0 ||
        m.n0 >= m.k ||
        !isNum(m.r) ||
        m.r <= 0
      )
        return "logistic needs 0 < n0 < k and r > 0";
      return { fn: "logistic", k: m.k, n0: m.n0, r: m.r };
    case "boltzmann":
      if (
        !isNum(m.temp) ||
        m.temp <= 0 ||
        (m.scale !== undefined && (!isNum(m.scale) || m.scale <= 0))
      )
        return "boltzmann needs temp > 0 and optional scale > 0";
      return {
        fn: "boltzmann",
        temp: m.temp,
        ...(m.scale !== undefined ? { scale: m.scale } : {}),
      };
    case "shm":
      if (
        !isNum(m.a) ||
        m.a === 0 ||
        !isNum(m.omega) ||
        m.omega <= 0 ||
        (m.phi !== undefined && !isNum(m.phi)) ||
        (m.c !== undefined && !isNum(m.c))
      )
        return "shm needs non-zero a, omega > 0, and optional phi, c";
      return {
        fn: "shm",
        a: m.a,
        omega: m.omega,
        ...(m.phi !== undefined ? { phi: m.phi } : {}),
        ...(m.c !== undefined ? { c: m.c } : {}),
      };
    case "linear":
      if (!isNum(m.m) || !isNum(m.c)) return "linear needs numeric m and c";
      return { fn: "linear", m: m.m, c: m.c };
    default:
      return "unknown curve model fn";
  }
}

type Box = { x0: number; y0: number; x1: number; y1: number };

function segBoxes(pts: Pt[]): Box[] {
  const out: Box[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [[ax, ay], [bx, by]] = [pts[i - 1], pts[i]];
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 8));
    for (let s = 0; s <= steps; s++) {
      const x = ax + ((bx - ax) * s) / steps;
      const y = ay + ((by - ay) * s) / steps;
      out.push({ x0: x - 4, y0: y - 4, x1: x + 4, y1: y + 4 });
    }
  }
  return out;
}

function keySvg(names: [string, string], taken: Box[], yTitle: string): string | null {
  const w = 12 + 24 + 8 + Math.max(...names.map((n) => textWidth(n, TEXT))) + 10;
  const h = 52;
  const bottom = H - PLOT.bottomGap;
  const corners: [number, number][] = [
    [PLOT.right - 8 - w, PLOT.top + 4],
    [PLOT.left + 8, PLOT.top + 4],
    [PLOT.right - 8 - w, bottom - 8 - h],
    [PLOT.left + 8, bottom - 8 - h],
  ];
  for (const [x, y] of corners) {
    const box = { x0: x - 4, y0: y - 4, x1: x + w + 4, y1: y + h + 4 };
    if (taken.some((t) => t.x0 < box.x1 && box.x0 < t.x1 && t.y0 < box.y1 && box.y0 < t.y1))
      continue;
    return [
      `<rect class="qf-box" x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${h}" rx="6"/>`,
      line("qf-data", x + 12, y + 16, x + 36, y + 16),
      text("qf-text", x + 44, y + 21, "start", [names[0]]),
      line("qf-data2", x + 12, y + 38, x + 36, y + 38),
      text("qf-text", x + 44, y + 43, "start", [names[1]]),
    ].join("");
  }
  const entry = (i: 0 | 1) => 24 + 6 + textWidth(names[i], TEXT);
  const first = CANVAS_WIDTH - 8 - entry(0) - 12 - entry(1);
  if (first < 16 + textWidth(yTitle, TEXT) + 10) return null;
  const second = first + entry(0) + 12;
  return [
    line("qf-data", first, 17, first + 24, 17),
    text("qf-text", first + 30, 22, "start", [names[0]]),
    line("qf-data2", second, 17, second + 24, 17),
    text("qf-text", second + 30, 22, "start", [names[1]]),
  ].join("");
}

export const mathCurve: FigureKind<MathCurveBrief> = {
  kind: "math-curve",
  name: "an equation curve",
  guide:
    'x and y axes ({title, min, max, step}); curves: 1 or 2 {name (<=14 chars), model}, where model.fn is "exponential" {a, k, c?}, "inverse" {k, power: 1|2}, "michaelis-menten" {vmax, km}, "hill" {p50, n, max?}, "logistic" {k, n0, r}, "boltzmann" {temp, scale?}, "shm" {a, omega, phi?, c?}, or "linear" {m, c}; optional marker {x, label (<=10 chars)} drawn as a vertical reference line. Code computes the exact mathematical curve.',
  read(b, fits) {
    const x = readAxis(b.x, "x", true);
    if (typeof x === "string") return { problem: x };
    const y = readAxis(b.y, "y", false);
    if (typeof y === "string") return { problem: y };
    const rawCurves = b.curves as { name?: unknown; model?: unknown }[];
    if (!Array.isArray(rawCurves) || rawCurves.length < 1 || rawCurves.length > 2)
      return { problem: "needs 1 or 2 curves" };
    const curves: CurveSeries[] = [];
    for (const c of rawCurves) {
      if (!isText(c?.name, 14))
        return { problem: "each curve needs a name of at most 14 characters" };
      const model = readModel(c.model);
      if (typeof model === "string") return { problem: model };
      curves.push({ name: c.name.trim(), model });
    }
    if (curves.length === 2 && curves[0].name === curves[1].name)
      return { problem: "the two curves must have different names" };
    let marker: MathCurveBrief["marker"];
    if (b.marker !== undefined) {
      const mk = b.marker as { x?: unknown; label?: unknown } | null;
      if (!mk || !isNum(mk.x) || !isText(mk.label, 10))
        return { problem: "marker needs numeric x and label of at most 10 characters" };
      if (mk.x <= x.min + (x.max - x.min) * 0.08 || mk.x >= x.max - (x.max - x.min) * 0.08)
        return { problem: "marker x must sit clearly inside the x axis" };
      marker = { x: mk.x, label: mk.label.trim() };
    }
    const brief: MathCurveBrief = {
      kind: "math-curve",
      x,
      y,
      curves,
      ...(marker ? { marker } : {}),
    };
    for (const c of curves) {
      const pts = sampleCurvePoints(brief, c.model);
      if (pts.length < 12)
        return { problem: `curve "${c.name}" has too few points inside the chosen axes` };
    }
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const bottom = H - PLOT.bottomGap;
    const body = frame(H, b.x, b.y, b.x.title);
    const taken: Box[] = [];
    b.curves.forEach((c, i) => {
      const pts = sampleCurvePoints(b, c.model);
      taken.push(...segBoxes(pts));
      body.push(polyline(i ? "qf-data2" : "qf-data", pts));
    });
    if (b.marker) {
      const mx = plotX(b.marker.x, b.x);
      body.push(line("qf-line", mx, PLOT.top, mx, bottom));
      const rightSide = mx < (PLOT.left + PLOT.right) / 2;
      const lx = rightSide ? mx + 6 : mx - 6;
      const anchor = rightSide ? "start" : "end";
      body.push(text("qf-strong", lx, PLOT.top + 16, anchor, [b.marker.label]));
      const tw = textWidth(b.marker.label, TEXT);
      taken.push({
        x0: rightSide ? lx - 2 : lx - tw - 2,
        y0: PLOT.top,
        x1: rightSide ? lx + tw + 2 : lx + 2,
        y1: PLOT.top + 24,
      });
      taken.push({ x0: mx - 4, y0: PLOT.top, x1: mx + 4, y1: bottom });
    }
    if (b.curves.length === 2) {
      const key = keySvg([b.curves[0].name, b.curves[1].name], taken, b.y.title);
      if (key) body.push(key);
    }
    const names = b.curves.map((c) => `${c.name} (${c.model.fn})`).join(" and ");
    const mkNote = b.marker
      ? ` A vertical reference line is marked ${b.marker.label} at ${label(b.marker.x)}.`
      : "";
    return {
      svg: svgOf(H, body),
      alt: `A mathematical curve of ${b.y.title} against ${b.x.title}, plotting ${names}.${mkNote}`,
    };
  },
  check(b, d, t) {
    const out: string[] = [];
    const classes = ["qf-data", "qf-data2"] as const;
    b.curves.forEach((c, i) => {
      const expected = sampleCurvePoints(b, c.model);
      const drawn = d.dataLines.find((cv) => cv.cls === classes[i] && cv.pts.length > 2);
      if (!drawn) {
        out.push(`Curve "${c.name}" (${classes[i]}) is missing`);
        return;
      }
      if (drawn.pts.length !== expected.length) {
        out.push(`Curve "${c.name}" has ${drawn.pts.length} points; expected ${expected.length}`);
        return;
      }
      for (let k = 0; k < expected.length; k++) {
        if (
          !t.near(drawn.pts[k][0], expected[k][0], 0.6) ||
          !t.near(drawn.pts[k][1], expected[k][1], 0.6)
        ) {
          out.push(`Curve "${c.name}" deviates from its equation at sample ${k}`);
          break;
        }
      }
    });
    if (b.curves.length === 2) {
      for (const c of b.curves)
        if (!t.pieces().some((p) => p.text === c.name))
          out.push(`Key label "${c.name}" could not be placed clear of the curves`);
    }
    if (b.marker) {
      const mx = plotX(b.marker.x, b.x);
      if (!t.hasLine([mx, PLOT.top], [mx, H - PLOT.bottomGap]))
        out.push(`Marker line "${b.marker.label}" is missing at x = ${b.marker.x}`);
    }
    return out;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "The Maxwell–Boltzmann distribution shows molecular energies at two temperatures, T₁ and T₂, with activation energy Ea marked. Explain why the reaction is faster at T₂.",
      brief: {
        kind: "math-curve",
        x: { title: "kinetic energy", min: 0, max: 10, step: 2 },
        y: { title: "fraction", min: 0, max: 0.4, step: 0.1 },
        curves: [
          { name: "T₁", model: { fn: "boltzmann", temp: 1.8 } },
          { name: "T₂", model: { fn: "boltzmann", temp: 2.8 } },
        ],
        marker: { x: 6.5, label: "Ea" },
      },
    },
    {
      subject: "biology",
      question:
        "The curves show oxygen saturation of adult haemoglobin and fetal haemoglobin against partial pressure of oxygen. Explain the advantage of fetal haemoglobin's position.",
      brief: {
        kind: "math-curve",
        x: { title: "pO₂ in kPa", min: 0, max: 14, step: 2 },
        y: { title: "O₂ saturation (%)", min: 0, max: 100, step: 20 },
        curves: [
          { name: "adult Hb", model: { fn: "hill", p50: 3.6, n: 2.8 } },
          { name: "fetal Hb", model: { fn: "hill", p50: 2.4, n: 2.8 } },
        ],
      },
    },
    {
      subject: "physics",
      question:
        "A capacitor discharges through a fixed resistor. Use the exponential discharge curve to determine the time constant τ = RC.",
      brief: {
        kind: "math-curve",
        x: { title: "time in s", min: 0, max: 20, step: 4 },
        y: { title: "p.d. in V", min: 0, max: 12, step: 2 },
        curves: [{ name: "V(t)", model: { fn: "exponential", a: 12, k: -0.25 } }],
      },
    },
  ],
  random(r) {
    const pick = Math.floor(r() * 5);
    if (pick === 0) {
      const a = 6 + Math.floor(r() * 7);
      const k = -(0.12 + r() * 0.25);
      return {
        kind: "math-curve",
        x: { title: "time in s", min: 0, max: 20, step: 4 },
        y: { title: "p.d. in V", min: 0, max: 12, step: 2 },
        curves: [{ name: "V(t)", model: { fn: "exponential", a, k: Number(k.toFixed(2)) } }],
      };
    }
    if (pick === 1) {
      const p1 = Number((3.0 + r() * 2.0).toFixed(1));
      const p2 = Number((1.8 + r() * 1.0).toFixed(1));
      return {
        kind: "math-curve",
        x: { title: "pO₂ in kPa", min: 0, max: 14, step: 2 },
        y: { title: "saturation (%)", min: 0, max: 100, step: 20 },
        curves: [
          { name: "adult", model: { fn: "hill", p50: p1, n: 2.8 } },
          ...(r() < 0.6 ? [{ name: "fetal", model: { fn: "hill", p50: p2, n: 2.8 } }] : []),
        ],
      };
    }
    if (pick === 2) {
      const vmax = 60 + Math.floor(r() * 40);
      const km = 1 + Math.floor(r() * 4);
      return {
        kind: "math-curve",
        x: { title: "[S] in mmol/dm³", min: 0, max: 12, step: 2 },
        y: { title: "rate", min: 0, max: 100, step: 20 },
        curves: [{ name: "enzyme", model: { fn: "michaelis-menten", vmax, km } }],
      };
    }
    if (pick === 3) {
      const t1 = Number((1.6 + r() * 0.7).toFixed(1));
      const t2 = Number((2.5 + r() * 0.9).toFixed(1));
      return {
        kind: "math-curve",
        x: { title: "energy", min: 0, max: 10, step: 2 },
        y: { title: "fraction", min: 0, max: 0.4, step: 0.1 },
        curves: [
          { name: "T₁", model: { fn: "boltzmann", temp: t1 } },
          ...(r() < 0.7 ? [{ name: "T₂", model: { fn: "boltzmann", temp: t2 } }] : []),
        ],
      };
    }
    const cap = 70 + Math.floor(r() * 30);
    const rate = Number((0.4 + r() * 0.5).toFixed(2));
    return {
      kind: "math-curve",
      x: { title: "time in days", min: 0, max: 20, step: 4 },
      y: { title: "population", min: 0, max: 100, step: 20 },
      curves: [{ name: "N(t)", model: { fn: "logistic", k: cap, n0: 4, r: rate } }],
    };
  },
};
