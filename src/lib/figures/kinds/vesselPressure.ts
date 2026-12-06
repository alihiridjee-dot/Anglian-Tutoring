/**
 * Pressures along a capillary, for tissue fluid: the blood's hydrostatic
 * pressure falling in a straight line from the arteriole end to the venule
 * end, and the oncotic pressure of the plasma proteins staying flat. Where
 * hydrostatic is the greater (the arteriole side of the crossing) fluid is
 * pushed out, drawn as a short arrow pointing up between the lines; where
 * oncotic is the greater (the venule side) fluid is drawn back in, an arrow
 * pointing down. The checker finds the crossing from the two lines as drawn.
 */
import type { Pt } from "../figureCheck";
import { label } from "../figureSvg";
import { isAskedLetter, printsExactly } from "./checked";
import type { FigureKind } from "./kind";
import { drawParts, partProblems, type Part } from "./parts";

export type VesselPressureBrief = {
  kind: "vessel-pressure";
  /** Hydrostatic pressure at the arteriole end, kPa. */
  pArteriole: number;
  /** Hydrostatic pressure at the venule end, kPa. */
  pVenule: number;
  /** Oncotic pressure of the plasma proteins, the same all along, kPa. */
  pOncotic: number;
  /** Values written as a letter, for the one the question asks for. */
  letters: Partial<Record<Value, string>>;
};
type Value = "pArteriole" | "pVenule" | "pOncotic";
const VALUES: Value[] = ["pArteriole", "pVenule", "pOncotic"];

/** The ranges a textbook capillary stays in, kPa, and the least net pressure at each end. */
export const RANGES: Record<Value, [number, number]> = {
  pArteriole: [4, 6],
  pVenule: [1, 2.5],
  pOncotic: [3, 3.6],
};
const LEAST_NET = 1;

/** How far along the capillary (0 to 1) hydrostatic falls to oncotic. */
export const crossing = (b: Pick<VesselPressureBrief, Value>) =>
  (b.pArteriole - b.pOncotic) / (b.pArteriole - b.pVenule);

const H = 200;
const X0 = 48;
const X1 = 310;
const Y_BOT = 160;
/** The pressure axis runs from 0 to this many kPa at its top. */
const Y_MAX = 6.5;
const Y_TOP = 30;
const gx = (s: number) => X0 + s * (X1 - X0);
const gy = (p: number) => Y_BOT - (p / Y_MAX) * (Y_BOT - Y_TOP);
/** Where the two arrows stand, as fractions of the capillary's length. */
const OUT_AT = 0.05;
const IN_AT = 0.95;

const written = (b: VesselPressureBrief, v: Value) => b.letters[v] ?? label(b[v]);
const styleOf = (b: VesselPressureBrief, v: Value) => (b.letters[v] ? "qf-strong" : "qf-text");
const hydro = (b: VesselPressureBrief, s: number) => b.pArteriole - s * (b.pArteriole - b.pVenule);

function layout(b: VesselPressureBrief): Part[] {
  const yo = gy(b.pOncotic);
  const [ya, yv] = [gy(b.pArteriole), gy(b.pVenule)];
  const f = crossing(b);
  // "hydrostatic" above its line near the left: the line is highest under the word's left end.
  const hx = X0 + 22;
  const hy = gy(hydro(b, (hx - X0) / (X1 - X0))) - 7;
  // "oncotic" above its line on the right, clear of the crossing, or below it on the left.
  const oncotic: Part =
    f <= 0.55
      ? {
          what: "oncotic line's name",
          el: "text",
          cls: "qf-text",
          pts: [[X1 - 4, yo - 6]],
          anchor: "end",
          lines: ["oncotic"],
        }
      : {
          what: "oncotic line's name",
          el: "text",
          cls: "qf-text",
          pts: [[X0 + 24, yo + 16]],
          anchor: "start",
          lines: ["oncotic"],
        };
  return [
    {
      what: "pressure axis",
      el: "line",
      cls: "qf-line",
      pts: [
        [X0, Y_TOP],
        [X0, Y_BOT],
      ],
    },
    {
      what: "capillary axis",
      el: "line",
      cls: "qf-line",
      pts: [
        [X0, Y_BOT],
        [X1, Y_BOT],
      ],
    },
    {
      what: "pressure axis title",
      el: "text",
      cls: "qf-text",
      pts: [[8, 18]],
      anchor: "start",
      lines: ["pressure / kPa"],
    },
    {
      what: "word for the arteriole end",
      el: "text",
      cls: "qf-text",
      pts: [[X0, Y_BOT + 20]],
      anchor: "start",
      lines: ["arteriole end"],
    },
    {
      what: "word for the venule end",
      el: "text",
      cls: "qf-text",
      pts: [[X1, Y_BOT + 20]],
      anchor: "end",
      lines: ["venule end"],
    },
    {
      what: "hydrostatic pressure line",
      el: "line",
      cls: "qf-data",
      pts: [
        [X0, ya],
        [X1, yv],
      ],
    },
    {
      what: "oncotic pressure line",
      el: "line",
      cls: "qf-line",
      pts: [
        [X0, yo],
        [X1, yo],
      ],
    },
    {
      what: "hydrostatic line's name",
      el: "text",
      cls: "qf-text",
      pts: [[hx, hy]],
      anchor: "start",
      lines: ["hydrostatic"],
    },
    oncotic,
    {
      what: "hydrostatic pressure at the arteriole end",
      el: "text",
      cls: styleOf(b, "pArteriole"),
      pts: [[X0 - 6, ya + 5.5]],
      anchor: "end",
      lines: [written(b, "pArteriole")],
    },
    {
      what: "oncotic pressure",
      el: "text",
      cls: styleOf(b, "pOncotic"),
      pts: [[X0 - 6, yo + 5.5]],
      anchor: "end",
      lines: [written(b, "pOncotic")],
    },
    {
      what: "hydrostatic pressure at the venule end",
      el: "text",
      cls: styleOf(b, "pVenule"),
      pts: [[X1 + 6, yv + 5.5]],
      anchor: "start",
      lines: [written(b, "pVenule")],
    },
    {
      what: "arrow out of the capillary at the arteriole end",
      el: "line",
      cls: "qf-line",
      pts: [
        [gx(OUT_AT), yo - 2],
        [gx(OUT_AT), gy(hydro(b, OUT_AT)) + 2],
      ],
      heads: "end",
    },
    {
      what: "arrow into the capillary at the venule end",
      el: "line",
      cls: "qf-line",
      pts: [
        [gx(IN_AT), yo + 2],
        [gx(IN_AT), gy(hydro(b, IN_AT)) - 2],
      ],
      heads: "end",
    },
  ];
}

const in2dp = (v: number) => printsExactly(v) && Number(label(v)) === v;

export const vesselPressure: FigureKind<VesselPressureBrief> = {
  kind: "vessel-pressure",
  name: "a graph of pressures along a capillary",
  guide:
    'pArteriole: the hydrostatic pressure at the arteriole end, 4 to 6; pVenule: at the venule end, 1 to 2.5; pOncotic: the oncotic pressure of the plasma proteins, 3 to 3.6; all in kPa with at most 2 decimal places, hydrostatic at least 1 above oncotic at the arteriole end and at least 1 below it at the venule end. The website draws hydrostatic falling in a straight line and oncotic flat, each value at its line\'s end, with an arrow pointing up (fluid out) near the arteriole end and down (fluid in) near the venule end. letters: {} or a letter for each value the question asks for, written in its place ({"pOncotic": "P"}).',
  read(raw, fits) {
    const brief: VesselPressureBrief = {
      kind: "vessel-pressure",
      pArteriole: 0,
      pVenule: 0,
      pOncotic: 0,
      letters: {},
    };
    for (const v of VALUES) {
      const x = raw[v];
      const [lo, hi] = RANGES[v];
      if (typeof x !== "number" || !(x >= lo && x <= hi) || !in2dp(x))
        return { problem: `needs ${v} from ${lo} to ${hi} kPa, with at most 2 decimal places` };
      brief[v] = x;
    }
    if (brief.pArteriole - brief.pOncotic < LEAST_NET)
      return { problem: "needs pArteriole at least 1 kPa above pOncotic" };
    if (brief.pOncotic - brief.pVenule < LEAST_NET)
      return { problem: "needs pVenule at least 1 kPa below pOncotic" };
    const letters = (raw.letters ?? {}) as Record<string, unknown>;
    if (!letters || typeof letters !== "object" || Array.isArray(letters))
      return { problem: "needs letters, {} for none" };
    for (const [k, l] of Object.entries(letters)) {
      if (!VALUES.includes(k as Value))
        return { problem: `has a letter for ${k}; the values are ${VALUES.join(", ")}` };
      if (!isAskedLetter(l)) return { problem: "needs one letter for each value hidden" };
      if (Object.values(brief.letters).includes(l))
        return { problem: "uses the same letter twice" };
      brief.letters[k as Value] = l;
    }
    const problems = fits(brief);
    return problems.length ? { problem: problems[0] } : { brief };
  },
  draw(b) {
    const kPa = (v: Value) => (b.letters[v] ? b.letters[v] : `${label(b[v])} kPa`);
    return {
      svg: drawParts(H, layout(b)),
      alt: `A graph of pressure against distance along a capillary, from the arteriole end to the venule end. Hydrostatic pressure falls in a straight line from ${kPa("pArteriole")} to ${kPa("pVenule")}; oncotic pressure stays at ${kPa("pOncotic")}. A short arrow between the lines points up near the arteriole end, and another points down near the venule end.`,
    };
  },
  check(b, d, t) {
    const out = partProblems(layout(b), d, t);
    const lines = d.segments.filter((l) => l.cls === "qf-data");
    const flat = d.segments
      .filter((s) => s.cls === "qf-line" && Math.abs(s.seg[0][1] - s.seg[1][1]) < 0.5)
      .sort((p, q) => q.seg[0][1] - p.seg[0][1]);
    if (lines.length !== 1 || flat.length < 2)
      return [...out, "The graph needs its hydrostatic line, its oncotic line and its axis"];
    // The lowest flat ink line is the axis; the one above it the oncotic line.
    const [axis, onc] = flat;
    const yAxis = axis.seg[0][1];
    const yo = onc.seg[0][1];
    const [p, q] = [...lines[0].seg].sort((m, n) => m[0] - n[0]);
    // Where the two lines cross, from their coordinates.
    const s = (yo - p[1]) / (q[1] - p[1]);
    const xc = p[0] + s * (q[0] - p[0]);
    if (!(s > 0 && s < 1)) out.push("The hydrostatic line does not cross the oncotic line");
    else if (Math.abs(s - crossing(b)) > 0.01)
      out.push(
        `The lines cross ${t.fmt(s * 100)}% of the way along; the pressures put the crossing at ${t.fmt(crossing(b) * 100)}%`,
      );
    // The values written at the lines' ends, each in proportion to its height above the axis.
    const texts = t.pieces();
    const at = (x: number, y: number, anchor: string) =>
      texts.find((w) => w.anchor === anchor && t.near(w.x, x, 8) && t.near(w.y - 5.5, y, 2));
    const scales: [string, number][] = [];
    for (const [v, x, y, anchor] of [
      ["pArteriole", p[0] - 6, p[1], "end"],
      ["pOncotic", p[0] - 6, yo, "end"],
      ["pVenule", q[0] + 6, q[1], "start"],
    ] as [Value, number, number, string][]) {
      const w = at(x, y, anchor);
      if (!w) out.push(`No value is written at the ${v} line's end`);
      else if (!b.letters[v]) scales.push([w.text, Number(w.text) / (yAxis - y)]);
    }
    if (scales.some(([, k]) => Math.abs(k - scales[0][1]) > 0.01 * scales[0][1]))
      out.push(
        `The values written (${scales.map(([w]) => w).join(", ")}) are not in proportion to their lines' heights above the axis`,
      );
    // The two arrows: vertical, opposite ways, the outward (up) one on the arteriole side.
    const arrows = d.arrows.filter((a) => t.near(a.from[0], a.to[0]));
    const up = arrows.filter((a) => a.to[1] < a.from[1]);
    const down = arrows.filter((a) => a.to[1] > a.from[1]);
    if (d.arrows.length !== 2 || up.length !== 1 || down.length !== 1)
      out.push("The graph needs two upright arrows pointing opposite ways");
    else {
      if (!(up[0].from[0] < xc))
        out.push("The arrow pointing up (fluid out) is not on the arteriole side of the crossing");
      if (!(down[0].from[0] > xc))
        out.push("The arrow pointing down (fluid in) is not on the venule side of the crossing");
      const between = (a: { from: Pt; to: Pt }) => {
        const yh = p[1] + ((a.from[0] - p[0]) / (q[0] - p[0])) * (q[1] - p[1]);
        return t.near(a.from[1], yo, 3) && t.near(a.to[1], yh, 3);
      };
      if (!between(up[0]) || !between(down[0]))
        out.push("An arrow does not run from the oncotic line to the hydrostatic line");
    }
    return out;
  },
  samples: [
    {
      subject: "biology",
      question:
        "The graph shows the hydrostatic pressure and the oncotic pressure along a capillary. Calculate the net pressure forcing fluid out of the capillary at the arteriole end.",
      brief: {
        kind: "vessel-pressure",
        pArteriole: 4.6,
        pVenule: 1.6,
        pOncotic: 3.3,
        letters: {},
      },
    },
    {
      subject: "biology",
      question:
        "The graph shows pressures along a capillary. Pressure P is caused by the plasma proteins. Explain why tissue fluid returns to the capillary at the venule end.",
      brief: {
        kind: "vessel-pressure",
        pArteriole: 5.2,
        pVenule: 1.8,
        pOncotic: 3.3,
        letters: { pOncotic: "P" },
      },
    },
    {
      subject: "biology",
      question:
        "Use the graph to explain how tissue fluid forms at the arteriole end of a capillary. A person has a low concentration of plasma proteins. Suggest how this would change the oncotic pressure shown.",
      brief: {
        kind: "vessel-pressure",
        pArteriole: 4.65,
        pVenule: 1.55,
        pOncotic: 3.25,
        letters: {},
      },
    },
  ],
  random(r) {
    // Mostly within range; now and then an end too close to oncotic, which read refuses.
    const step = (lo: number, hi: number, by: number) =>
      Number((lo + Math.floor(r() * ((hi - lo) / by + 1)) * by).toFixed(2));
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const letters: Record<string, string> = {};
    if (r() < 0.35) letters[pick(VALUES)] = pick(["P", "Q", "X"]);
    return {
      kind: "vessel-pressure",
      pArteriole: step(4, 6, pick([0.1, 0.05, 0.25])),
      pVenule: step(1, 2.5, pick([0.1, 0.05, 0.25])),
      pOncotic: step(3, 3.6, pick([0.1, 0.05])),
      letters,
    };
  },
};
