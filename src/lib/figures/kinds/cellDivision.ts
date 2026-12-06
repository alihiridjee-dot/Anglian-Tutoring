/**
 * The mass of DNA in a cell through one cell cycle: flat through G₁, doubling
 * across S, flat through G₂, and halving at the END of each division, when
 * the cell divides (once for mitosis, at the end of meiosis I and again at
 * the end of meiosis II). The stage names run along the time axis; the DNA
 * axis is marked in C (2C, 4C) or in numbers that are multiples of the
 * brief's baseline. The checker reads the line's points back off the axes and
 * holds the doubling to S and each halving to the end of a division.
 */
import type { Pt } from "../figureCheck";
import { label } from "../figureSvg";
import { isAskedLetter, printsExactly } from "./checked";
import type { FigureKind } from "./kind";
import { drawParts, partProblems, type Part } from "./parts";

export type CellDivisionBrief = {
  kind: "cell-division";
  mode: "mitosis" | "meiosis";
  /** How the DNA axis is marked: "C" (2C, 4C) or "numbers" (multiples of baseline). */
  axis: "C" | "numbers";
  /** DNA per cell in G₁, in arbitrary units, when the axis shows numbers. */
  baseline: number | null;
  /** Stage names shown as a letter, by stage key. */
  letters: Record<string, string>;
};

type Stage = { key: string; name: string; t0: number; t1: number };
/** The stages, as fractions of the time axis; a division's DNA halves at its t1. */
export const STAGES: Record<CellDivisionBrief["mode"], Stage[]> = {
  mitosis: [
    { key: "G1", name: "G₁", t0: 0, t1: 0.16 },
    { key: "S", name: "S", t0: 0.16, t1: 0.38 },
    { key: "G2", name: "G₂", t0: 0.38, t1: 0.54 },
    { key: "mitosis", name: "mitosis", t0: 0.54, t1: 0.84 },
    { key: "G1", name: "G₁", t0: 0.84, t1: 1 },
  ],
  meiosis: [
    { key: "G1", name: "G₁", t0: 0, t1: 0.12 },
    { key: "S", name: "S", t0: 0.12, t1: 0.3 },
    { key: "G2", name: "G₂", t0: 0.3, t1: 0.42 },
    { key: "meiosis I", name: "meiosis I", t0: 0.42, t1: 0.66 },
    { key: "meiosis II", name: "meiosis II", t0: 0.66, t1: 0.9 },
  ],
};
const DIVISIONS = ["mitosis", "meiosis I", "meiosis II"];

/** DNA per cell through the cycle, as [time fraction, multiple of G₁'s DNA]. */
export function dnaProfile(mode: CellDivisionBrief["mode"]): [number, number][] {
  const s = STAGES[mode];
  const S = s.find((x) => x.key === "S")!;
  const out: [number, number][] = [
    [0, 1],
    [S.t0, 1],
    [S.t1, 2],
  ];
  let m = 2;
  for (const d of s.filter((x) => DIVISIONS.includes(x.key))) {
    out.push([d.t1, m], [d.t1, m / 2]);
    m /= 2;
  }
  out.push([1, m]);
  return out;
}

const H = 200;
const X0 = 52;
const X1 = 350;
const Y_TOP = 28;
const Y_BOT = 170;
/** The axis runs to 2.25 times G₁'s DNA. */
const Y_MAX = 2.25;
const gx = (t: number) => X0 + t * (X1 - X0);
const gy = (m: number) => Y_BOT - (m / Y_MAX) * (Y_BOT - Y_TOP);

/** The DNA axis's marks: multiples of G₁'s DNA and what each is written as. */
function levels(b: CellDivisionBrief): [number, string][] {
  const ms = b.mode === "meiosis" ? [0.5, 1, 2] : [1, 2];
  if (b.axis === "C") return ms.map((m) => [m, m === 0.5 ? "C" : `${2 * m}C`]);
  return [[0, "0"], ...ms.map((m): [number, string] => [m, label(m * b.baseline!)])];
}

function layout(b: CellDivisionBrief): Part[] {
  const parts: Part[] = [
    {
      what: "DNA axis",
      el: "line",
      cls: "qf-line",
      pts: [
        [X0, Y_TOP],
        [X0, Y_BOT],
      ],
    },
    {
      what: "time axis",
      el: "line",
      cls: "qf-line",
      pts: [
        [X0, Y_BOT],
        [X1, Y_BOT],
      ],
    },
    {
      what: "DNA axis title",
      el: "text",
      cls: "qf-text",
      pts: [[8, 18]],
      anchor: "start",
      lines: [b.axis === "C" ? "DNA per cell" : "DNA per cell / a.u."],
    },
  ];
  for (const [m, text] of levels(b)) {
    if (m > 0)
      parts.push({
        what: `tick at ${text}`,
        el: "line",
        cls: "qf-line",
        pts: [
          [X0 - 5, gy(m)],
          [X0, gy(m)],
        ],
      });
    parts.push({
      what: `DNA axis number ${text}`,
      el: "text",
      cls: "qf-small",
      pts: [[X0 - 8, gy(m) + 5]],
      anchor: "end",
      lines: [text],
    });
  }
  for (const s of STAGES[b.mode]) {
    if (s.t0 > 0)
      parts.push({
        what: `tick where ${s.name} starts`,
        el: "line",
        cls: "qf-line",
        pts: [
          [gx(s.t0), Y_BOT],
          [gx(s.t0), Y_BOT + 5],
        ],
      });
    const letter = b.letters[s.key];
    parts.push({
      what: `name of stage ${s.key}`,
      el: "text",
      cls: letter ? "qf-strong" : "qf-small",
      pts: [[gx((s.t0 + s.t1) / 2), Y_BOT + 20]],
      anchor: "middle",
      lines: [letter ?? s.name],
    });
  }
  if (b.mode === "meiosis")
    parts.push({
      what: "tick where meiosis II ends",
      el: "line",
      cls: "qf-line",
      pts: [
        [gx(0.9), Y_BOT],
        [gx(0.9), Y_BOT + 5],
      ],
    });
  parts.push({
    what: "DNA per cell line",
    el: "polyline",
    cls: "qf-data",
    pts: dnaProfile(b.mode).map(([t, m]): Pt => [gx(t), gy(m)]),
  });
  return parts;
}

/** A DNA axis mark read back as a number: "4C" is 4, "C" is 1, "12.5" is 12.5. */
const valueOf = (s: string) =>
  /^\d*C$/.test(s) ? Number(s.slice(0, -1) || 1) : Number(s.replace("−", "-"));

export const cellDivision: FigureKind<CellDivisionBrief> = {
  kind: "cell-division",
  name: "a graph of DNA per cell through cell division",
  guide:
    'mode: "mitosis" (stages G1, S, G2, mitosis, then G1 again) or "meiosis" (G1, S, G2, meiosis I, meiosis II); axis: "C" to mark the DNA axis 2C and 4C (and C for meiosis), or "numbers" with baseline: the DNA per cell in G1 in arbitrary units, above 0 and at most 100, whose double (and for meiosis whose half) has at most 2 decimal places; letters: {} or a letter for each stage name the question asks for ({"S": "X"}). The website draws the DNA doubling across S and halving at the end of each division.',
  read(raw, fits) {
    if (raw.mode !== "mitosis" && raw.mode !== "meiosis")
      return { problem: 'needs mode "mitosis" or "meiosis"' };
    if (raw.axis !== "C" && raw.axis !== "numbers")
      return { problem: 'needs axis "C" or "numbers"' };
    const mode = raw.mode;
    let baseline: number | null = null;
    if (raw.axis === "numbers") {
      const v = raw.baseline;
      if (typeof v !== "number" || !(v > 0) || v > 100)
        return { problem: "needs a baseline above 0 and at most 100 when the axis shows numbers" };
      if (![v, 2 * v, ...(mode === "meiosis" ? [v / 2] : [])].every(printsExactly))
        return { problem: "needs a baseline whose double and half have at most 2 decimal places" };
      baseline = v;
    } else if (raw.baseline !== undefined && raw.baseline !== null)
      return { problem: 'has a baseline, but the axis is "C": leave baseline out' };
    const letters = (raw.letters ?? {}) as Record<string, unknown>;
    if (!letters || typeof letters !== "object" || Array.isArray(letters))
      return { problem: "needs letters, {} for none" };
    const keys = [...new Set(STAGES[mode].map((s) => s.key))];
    const brief: CellDivisionBrief = {
      kind: "cell-division",
      mode,
      axis: raw.axis,
      baseline,
      letters: {},
    };
    for (const [k, l] of Object.entries(letters)) {
      if (!keys.includes(k))
        return { problem: `has a letter for ${k}; the ${mode} stages are ${keys.join(", ")}` };
      if (!isAskedLetter(l) || l === "S" || l === "C")
        return { problem: "needs one letter (not S or C) for each stage name hidden" };
      if (Object.values(brief.letters).includes(l))
        return { problem: "uses the same letter twice" };
      brief.letters[k] = l;
    }
    const problems = fits(brief);
    return problems.length ? { problem: problems[0] } : { brief };
  },
  draw(b) {
    const names = STAGES[b.mode].map((s) => b.letters[s.key] ?? s.name);
    const marks = levels(b)
      .filter(([m]) => m > 0)
      .map(([, text]) => text);
    const at = (m: number) => levels(b).find(([v]) => v === m)![1];
    const div = STAGES[b.mode].filter((s) => DIVISIONS.includes(s.key));
    const S = b.letters.S ?? "S";
    return {
      svg: drawParts(H, layout(b)),
      alt: `A line graph of DNA per cell against time, the stages ${names.join(", ")} along the time axis and the DNA axis marked ${marks.join(", ")}. The line starts at ${at(1)}, rises to ${at(2)} across ${S}, ${div.map((d, i) => `falls to ${at(2 / 2 ** (i + 1))} at the end of ${b.letters[d.key] ?? d.name}`).join(" and ")}.`,
    };
  },
  check(b, d, t) {
    const out = partProblems(layout(b), d, t);
    // The axes as drawn: the time axis is the longest flat ink line.
    const flat = d.segments
      .filter((s) => s.cls === "qf-line" && Math.abs(s.seg[0][1] - s.seg[1][1]) < 0.5)
      .sort((p, q) => Math.abs(q.seg[1][0] - q.seg[0][0]) - Math.abs(p.seg[1][0] - p.seg[0][0]));
    const lines = d.dataLines.filter((l) => l.cls === "qf-data");
    if (!flat.length || lines.length !== 1)
      return [...out, "The graph has no time axis or no line"];
    const axisY = flat[0].seg[0][1];
    const [xa, xb] = [flat[0].seg[0][0], flat[0].seg[1][0]].sort((p, q) => p - q);
    // The DNA axis's numbers, read off the left of the axis: mass as a straight line in y.
    const marks = t
      .pieces()
      .filter((p) => p.anchor === "end" && p.x < xa && p.y < axisY + 10)
      .map((p) => ({ v: valueOf(p.text), y: p.y - 5 }))
      .filter((p) => Number.isFinite(p.v));
    if (marks.length < 2) return [...out, "The DNA axis has fewer than two marks to read it by"];
    const [m1, m2] = [marks[0], marks[marks.length - 1]];
    const mass = (y: number) => m1.v + ((m2.v - m1.v) * (y - m1.y)) / (m2.y - m1.y);
    for (const m of marks)
      if (Math.abs(mass(m.y) - m.v) > 0.02 * Math.max(Math.abs(m2.v), 1e-9))
        out.push(
          `The DNA axis mark "${t.fmt(m.v)}" is not where an even scale through the other marks puts it`,
        );
    // The stages, read off the time axis: its ticks bound them, its names name them.
    const ticks = d.segments
      .filter(
        (s) =>
          s.cls === "qf-line" &&
          Math.abs(s.seg[0][0] - s.seg[1][0]) < 0.5 &&
          Math.min(s.seg[0][1], s.seg[1][1]) >= axisY - 0.5 &&
          Math.max(s.seg[0][1], s.seg[1][1]) <= axisY + 8,
      )
      .map((s) => s.seg[0][0])
      .sort((p, q) => p - q);
    const edges = [xa, ...ticks];
    const names = t
      .pieces()
      .filter((p) => p.anchor === "middle" && p.y > axisY)
      .sort((p, q) => p.x - q.x);
    const stages = STAGES[b.mode];
    const band = (key: string) => {
      const i = stages.findIndex((s) => s.key === key);
      return { from: edges[i], to: edges[i + 1] ?? xb };
    };
    stages.forEach((s, i) => {
      const want = b.letters[s.key] ?? s.name;
      const [from, to] = [edges[i], edges[i + 1] ?? xb];
      const n = names[i];
      if (!n || n.text !== want || !(n.x > from && n.x < to))
        out.push(
          `Stage ${i + 1} along the time axis should be named "${want}" between its ticks${n ? `; "${n.text}" is there` : ""}`,
        );
    });
    // The line read back as mass against x.
    const pts = lines[0].pts.map(([x, y]) => [x, mass(y)] as Pt);
    const start = pts[0][1];
    const peak = Math.max(...pts.map((p) => p[1]));
    const same = (p: number, q: number) => Math.abs(p - q) <= 0.02 * Math.max(Math.abs(q), 1e-9);
    const g1 = b.axis === "C" ? 2 : b.baseline!;
    if (!same(start, g1))
      out.push(`The line starts at ${t.fmt(start)} on the DNA axis; G₁ holds ${t.fmt(g1)}`);
    if (!same(peak, 2 * start))
      out.push(
        `The line's peak, ${t.fmt(peak)}, is not twice its start, ${t.fmt(start)}: replication doubles the DNA`,
      );
    const S = band("S");
    const ends = stages.filter((s) => DIVISIONS.includes(s.key)).map((s) => band(s.key).to);
    let rise = 0;
    const falls: number[] = [];
    for (let i = 1; i < pts.length; i++) {
      const [[xp, mp], [xq, mq]] = [pts[i - 1], pts[i]];
      if (same(mq, mp)) continue;
      if (mq > mp) {
        rise += mq - mp;
        if (xp < S.from - 0.6 || xq > S.to + 0.6)
          out.push(`The DNA rises outside S, from x ${t.fmt(xp)} to ${t.fmt(xq)}`);
      } else {
        falls.push(xq);
        if (!t.near(xp, xq) || !ends.some((x) => t.near(x, xq)))
          out.push(
            `The DNA falls at x ${t.fmt(xq)}, which is not the end of a division (it halves when the cell divides)`,
          );
        else if (!same(mq, mp / 2))
          out.push(`The DNA falls from ${t.fmt(mp)} to ${t.fmt(mq)}, which is not a halving`);
      }
    }
    if (!same(rise, start)) out.push("The DNA does not double across S");
    if (falls.length !== ends.length)
      out.push(
        `The DNA falls ${falls.length} times; ${b.mode} halves it ${ends.length === 1 ? "once" : "twice"}, at the end of each division`,
      );
    return out;
  },
  samples: [
    {
      subject: "biology",
      question:
        "The graph shows the mass of DNA in a cell during the cell cycle. Name the stage labelled X and describe what happens to the DNA during this stage.",
      brief: { kind: "cell-division", mode: "mitosis", axis: "C", letters: { S: "X" } },
    },
    {
      subject: "biology",
      question:
        "The graph shows the mass of DNA per cell as a cell divides by meiosis. Explain why the mass of DNA per cell at the end of meiosis II is a quarter of the mass at the end of G2.",
      brief: {
        kind: "cell-division",
        mode: "meiosis",
        axis: "numbers",
        baseline: 6,
        letters: {},
      },
    },
    {
      subject: "biology",
      question:
        "The graph shows how the mass of DNA in a cell changes during the cell cycle. Name stage Y and explain why the DNA mass halves at the end of it.",
      brief: {
        kind: "cell-division",
        mode: "mitosis",
        axis: "numbers",
        baseline: 12,
        letters: { mitosis: "Y" },
      },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const mode = pick(["mitosis", "meiosis"] as const);
    const axis = pick(["C", "numbers"] as const);
    // Mostly a clean baseline; now and then one whose half needs 3 decimal places.
    const baseline =
      axis === "numbers" ? pick([1, 2, 3.5, 4, 6, 7.5, 10, 12, 20, 24.5, 0.25, 50, 0.05]) : null;
    const keys = [...new Set(STAGES[mode].map((s) => s.key))];
    const letters: Record<string, string> = {};
    if (r() < 0.4) letters[pick(keys)] = pick(["X", "Y", "P"]);
    if (r() < 0.05) letters.anaphase = "Z";
    return {
      kind: "cell-division",
      mode,
      axis,
      ...(baseline === null ? {} : { baseline }),
      letters,
    };
  },
};
