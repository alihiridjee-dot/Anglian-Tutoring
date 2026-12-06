/**
 * A Hertzsprung–Russell diagram: luminosity up, surface temperature across
 * with hot on the left, both on log scales, and real stars from a catalogue
 * placed at their own temperature and luminosity. The brief picks the stars;
 * it never gives their values. A star, or a region's name drawn at its fixed
 * place, may be shown as a letter the question asks the student to classify.
 */
import type { Box, Pt } from "../figureCheck";
import type { FigureKind } from "./kind";
import { placeLabels, type Placed } from "./batchPhysicsB";
import { isAskedLetter } from "./checked";
import { toBox, type Seg } from "./linework";
import { drawParts, partProblems, type Part } from "./parts";

export type StarClass = "main sequence" | "giant" | "supergiant" | "white dwarf";
export type Region = "main sequence" | "red giants" | "supergiants" | "white dwarfs";

/** Real stars: surface temperature in K, luminosity in Suns, and the class astronomers give them. */
export const STARS: Record<string, { t: number; l: number; is: StarClass }> = {
  Sun: { t: 5778, l: 1, is: "main sequence" },
  "Sirius A": { t: 9940, l: 25.4, is: "main sequence" },
  "Sirius B": { t: 25000, l: 0.056, is: "white dwarf" },
  Betelgeuse: { t: 3600, l: 126000, is: "supergiant" },
  Rigel: { t: 12100, l: 120000, is: "supergiant" },
  "Proxima Centauri": { t: 3042, l: 0.0017, is: "main sequence" },
  Vega: { t: 9600, l: 40, is: "main sequence" },
  Aldebaran: { t: 3910, l: 439, is: "giant" },
  Arcturus: { t: 4286, l: 170, is: "giant" },
  "Barnard's Star": { t: 3134, l: 0.0035, is: "main sequence" },
  "Procyon B": { t: 7740, l: 0.00049, is: "white dwarf" },
  Antares: { t: 3660, l: 75900, is: "supergiant" },
  Spica: { t: 25300, l: 20500, is: "main sequence" },
  "Alpha Centauri A": { t: 5790, l: 1.52, is: "main sequence" },
  "40 Eridani B": { t: 16500, l: 0.013, is: "white dwarf" },
};
const NAMES = Object.keys(STARS);

/** A star's radius in Suns, from L = 4πR²σT⁴ against the Sun's: R = √L ÷ (T/5778)². */
export const radiusOf = (t: number, l: number) => Math.sqrt(l) / (t / 5778) ** 2;

/** The class a temperature and luminosity put a star in, by its radius and luminosity. */
export function classOf(t: number, l: number): StarClass {
  const r = radiusOf(t, l);
  if (r < 0.05) return "white dwarf";
  if (r >= 30 && l >= 1e4) return "supergiant";
  if (r >= 10) return "giant";
  return "main sequence";
}

/** Each region's name, the class it holds, and where its word is written (its middle). */
export const REGIONS: Record<Region, { is: StarClass; at: Pt }> = {
  supergiants: { is: "supergiant", at: [235, 41] },
  "red giants": { is: "giant", at: [300, 90] },
  "main sequence": { is: "main sequence", at: [126, 148] },
  "white dwarfs": { is: "white dwarf", at: [150, 232] },
};
const REGION_NAMES = Object.keys(REGIONS) as Region[];

export type HrDiagramBrief = {
  kind: "hr-diagram";
  /** 2 to 5 stars from the catalogue, each by name or as a letter. */
  stars: { name: string; letter: string | null }[];
  /** Regions named at their fixed places: null for the word, or a letter. */
  regions: Partial<Record<Region, string | null>>;
  /** Draw the main sequence as a pale line. */
  mainSequence: boolean;
};

const H = 300;
const X0 = 56;
const X1 = 344;
const YT = 30;
const YB = 246;
const LOG_T = { hot: Math.log10(40000), cool: Math.log10(2000) };
const LOG_L = { low: -5, high: 7 };
const gx = (t: number) => X0 + ((LOG_T.hot - Math.log10(t)) / (LOG_T.hot - LOG_T.cool)) * (X1 - X0);
const gy = (l: number) => YB - ((Math.log10(l) - LOG_L.low) / (LOG_L.high - LOG_L.low)) * (YB - YT);

/** A real main sequence, hot to cool: temperature in K and luminosity in Suns. */
const MAIN_SEQUENCE: [number, number][] = [
  [30000, 40000],
  [15000, 800],
  [9800, 40],
  [7300, 6],
  [5800, 1],
  [4400, 0.16],
  [3500, 0.03],
  [3100, 0.003],
  [2900, 0.0012],
];

const T_TICKS: [number, string | null][] = [
  [40000, "40 000"],
  [20000, null],
  [10000, "10 000"],
  [5000, null],
  [2500, "2 500"],
];
const L_TICKS: [number, string | null][] = [
  [1e-4, "10⁻⁴"],
  [1e-2, null],
  [1, "1"],
  [1e2, null],
  [1e4, "10⁴"],
  [1e6, null],
];

const regionText = (r: Region, v: string | null | undefined) => v ?? r;
const starText = (s: HrDiagramBrief["stars"][number]) => s.letter ?? s.name;

function layout(b: HrDiagramBrief): Part[] {
  const parts: Part[] = [
    {
      what: "luminosity axis",
      el: "line",
      cls: "qf-line",
      pts: [
        [X0, 22],
        [X0, YB],
      ],
    },
    {
      what: "temperature axis",
      el: "line",
      cls: "qf-line",
      pts: [
        [X0, YB],
        [X1 + 4, YB],
      ],
    },
    {
      what: "luminosity axis title",
      el: "text",
      cls: "qf-text",
      pts: [[8, 16]],
      anchor: "start",
      lines: ["luminosity / L☉"],
    },
    {
      what: "temperature axis title",
      el: "text",
      cls: "qf-text",
      pts: [[(X0 + X1) / 2, 288]],
      anchor: "middle",
      lines: ["temperature / K"],
    },
  ];
  const strokes: Seg[] = [
    [
      [X0, 22],
      [X0, YB],
    ],
    [
      [X0, YB],
      [X1 + 4, YB],
    ],
  ];
  for (const [t, name] of T_TICKS) {
    parts.push({
      what: `tick at ${t} K`,
      el: "line",
      cls: "qf-line",
      pts: [
        [gx(t), YB],
        [gx(t), YB + 5],
      ],
    });
    if (name)
      parts.push({
        what: `tick number ${name}`,
        el: "text",
        cls: "qf-small",
        pts: [[gx(t), YB + 20]],
        anchor: "middle",
        lines: [name],
      });
  }
  for (const [l, name] of L_TICKS) {
    parts.push({
      what: `tick at ${l} L☉`,
      el: "line",
      cls: "qf-line",
      pts: [
        [X0 - 5, gy(l)],
        [X0, gy(l)],
      ],
    });
    if (name)
      parts.push({
        what: `tick number ${name}`,
        el: "text",
        cls: "qf-small",
        pts: [[X0 - 9, gy(l) + 5]],
        anchor: "end",
        lines: [name],
      });
  }
  if (b.mainSequence)
    parts.push({
      what: "main sequence",
      el: "polyline",
      cls: "qf-thin",
      pts: MAIN_SEQUENCE.map(([t, l]): Pt => [gx(t), gy(l)]),
    });
  for (const r of REGION_NAMES) {
    if (!(r in b.regions)) continue;
    const v = b.regions[r];
    parts.push({
      what: `${v ? "letter for a region" : `word "${r}"`}`,
      el: "text",
      cls: v ? "qf-strong" : "qf-text",
      pts: [[REGIONS[r].at[0], REGIONS[r].at[1] + 5]],
      anchor: "middle",
      lines: [regionText(r, v)],
    });
  }
  const dots: Pt[] = b.stars.map((s) => [gx(STARS[s.name].t), gy(STARS[s.name].l)]);
  b.stars.forEach((s, i) =>
    parts.push({
      what: `dot for ${starText(s)}`,
      el: "circle",
      cls: "qf-dot",
      pts: [dots[i]],
      r: 4.5,
    }),
  );
  const fixed: Placed[] = parts
    .filter((p) => p.el === "text")
    .map(
      (p) =>
        ({
          text: p.lines[0],
          cls: p.cls,
          x: p.pts[0][0],
          y: p.pts[0][1],
          anchor: p.anchor,
        }) as Placed,
    );
  const labels = placeLabels(
    b.stars.map((s, i) => ({
      text: starText(s),
      cls: s.letter ? "qf-strong" : "qf-text",
      at: dots[i],
      // Nearer its own star than any other, so it names the right one.
      ok: (box: Box) => dots.every((o, j) => j === i || toBox(dots[i], box) + 3 < toBox(o, box)),
    })),
    strokes,
    dots,
    { x0: X0 + 2, y0: 24, x1: 358, y1: YB - 2 },
    fixed,
    9,
  );
  labels.forEach((l, i) =>
    parts.push({
      what: `label for star ${i + 1}`,
      el: "text",
      cls: l.cls,
      pts: [[l.x, l.y]],
      anchor: l.anchor,
      lines: [l.text],
    }),
  );
  return parts;
}

type Drawing = Parameters<FigureKind["check"]>[1];
type Tools = Parameters<FigureKind["check"]>[2];

const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** A luminosity tick as its power of ten: "10⁻⁴" is −4, "1" is 0. */
function powerOf(s: string): number | null {
  if (s === "1") return 0;
  const m = /^10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/.exec(s);
  if (!m) return null;
  const n = Number([...m[2]].map((c) => SUPERSCRIPT.indexOf(c)).join(""));
  return m[1] ? -n : n;
}
const middle = (b: Box): Pt => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];

/**
 * Each star read back off the drawing: its dot's temperature and luminosity
 * from the numbered ticks, against the catalogue; and each region's word,
 * placed in the class its own temperature and luminosity give.
 */
function measured(b: HrDiagramBrief, d: Drawing, t: Tools): string[] {
  const out: string[] = [];
  const pieces = t.pieces();
  const tTicks = pieces
    .filter((p) => p.cls === "qf-small" && p.anchor === "middle" && /^\d[\d ]*$/.test(p.text))
    .map((p) => [p.x, Math.log10(Number(p.text.replace(/ /g, "")))]);
  const lTicks = pieces
    .filter((p) => p.cls === "qf-small" && p.anchor === "end" && powerOf(p.text) !== null)
    .map((p) => [middle(p.box)[1], powerOf(p.text)!]);
  if (tTicks.length < 2 || lTicks.length < 2)
    return ["The diagram needs two numbered ticks on each axis"];
  const line = ([[p1, v1], [p2, v2]]: number[][]) => ({
    at: (p: number) => v1 + ((p - p1) * (v2 - v1)) / (p2 - p1),
    perPixel: Math.abs((v2 - v1) / (p2 - p1)),
  });
  const logT = line(tTicks);
  const logL = line(lTicks);
  if (logT.at(X0) < logT.at(X1)) out.push("Temperature must fall from left to right");
  const read = (p: Pt) => ({ t: 10 ** logT.at(p[0]), l: 10 ** logL.at(p[1]) });
  const dots = d.shapes.filter((s) => s.name === "circle" && s.cls === "qf-dot").map((s) => s.at);
  if (dots.length !== b.stars.length)
    out.push(`The diagram has ${dots.length} stars; the brief has ${b.stars.length}`);
  const starTexts = new Set(b.stars.map(starText));
  for (const s of b.stars) {
    const label = pieces.find((p) => p.text === starText(s));
    if (!label) continue;
    const dot = [...dots].sort((a, c) => toBox(a, label.box) - toBox(c, label.box))[0];
    const others = pieces.filter((p) => starTexts.has(p.text) && p !== label);
    if (!dot || others.some((o) => toBox(dot, o.box) < toBox(dot, label.box))) {
      out.push(`"${starText(s)}" is not the label nearest its own star`);
      continue;
    }
    const at = read(dot);
    const real = STARS[s.name];
    if (
      Math.abs(Math.log10(at.t) - Math.log10(real.t)) > logT.perPixel * 1.2 ||
      Math.abs(Math.log10(at.l) - Math.log10(real.l)) > logL.perPixel * 1.2
    )
      out.push(
        `${starText(s)} reads as ${Math.round(at.t)} K and ${t.fmt(at.l)} L☉; ${s.letter ? "its star" : s.name} is ${real.t} K and ${real.l} L☉`,
      );
  }
  for (const r of REGION_NAMES) {
    if (!(r in b.regions)) continue;
    const label = pieces.find((p) => p.text === regionText(r, b.regions[r]));
    if (!label) continue;
    const at = read(middle(label.box));
    if (classOf(at.t, at.l) !== REGIONS[r].is)
      out.push(
        `"${label.text}" sits where stars are ${classOf(at.t, at.l)}s, not ${REGIONS[r].is}s`,
      );
  }
  return out;
}

export const hrDiagram: FigureKind<HrDiagramBrief> = {
  kind: "hr-diagram",
  name: "a Hertzsprung–Russell diagram",
  guide: `an H–R diagram, luminosity up and temperature across, hot on the left, both on log scales. stars: 2 to 5 {name: one of ${NAMES.join(", ")}; letter: null to write its name, or a capital letter for a star the question asks about}; the website places each at its real temperature and luminosity. regions: {} or any of "main sequence", "red giants", "supergiants", "white dwarfs", each null to write its name at its place or a capital letter ({"white dwarfs": "P"}); mainSequence: true to draw the main sequence as a pale line.`,
  read(raw, fits) {
    const stars = raw.stars as Record<string, unknown>[];
    if (!Array.isArray(stars) || stars.length < 2 || stars.length > 5)
      return { problem: "needs 2 to 5 stars" };
    const used = new Set<string>();
    const letterOk = (v: unknown): v is string =>
      isAskedLetter(v) && /^[A-Z]$/.test(v) && !used.has(v) && (used.add(v), true);
    const brief: HrDiagramBrief = {
      kind: "hr-diagram",
      stars: [],
      regions: {},
      mainSequence: raw.mainSequence === true,
    };
    for (const s of stars) {
      const name = typeof s?.name === "string" ? s.name.trim() : "";
      if (!STARS[name])
        return { problem: `has a star not in the catalogue: use one of ${NAMES.join(", ")}` };
      if (brief.stars.some((o) => o.name === name)) return { problem: `names ${name} twice` };
      const letter = s.letter ?? null;
      if (letter !== null && !letterOk(letter))
        return { problem: "needs a different capital letter for each star or region asked about" };
      brief.stars.push({ name, letter });
    }
    const regions = raw.regions ?? {};
    if (typeof regions !== "object" || Array.isArray(regions))
      return { problem: "needs regions: {} or region names" };
    for (const [r, v] of Object.entries(regions as Record<string, unknown>)) {
      if (!REGION_NAMES.includes(r as Region))
        return { problem: `has a region "${r}": use ${REGION_NAMES.join(", ")}` };
      if (v !== null && !letterOk(v))
        return { problem: "needs a different capital letter for each star or region asked about" };
      brief.regions[r as Region] = v as string | null;
    }
    for (const [i, s] of brief.stars.entries())
      for (const o of brief.stars.slice(i + 1)) {
        const [a, c] = [STARS[s.name], STARS[o.name]];
        if (Math.hypot(gx(a.t) - gx(c.t), gy(a.l) - gy(c.l)) < 10)
          return { problem: `${s.name} and ${o.name} sit too close on the diagram to tell apart` };
      }
    if (raw.mainSequence !== undefined && typeof raw.mainSequence !== "boolean")
      return { problem: "mainSequence must be true or false" };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const regions = REGION_NAMES.filter((r) => r in b.regions).map((r) =>
      regionText(r, b.regions[r]),
    );
    return {
      svg: drawParts(H, layout(b)),
      alt: `A Hertzsprung–Russell diagram: luminosity in Suns up the side on a log scale, from 10⁻⁵ to 10⁷, against surface temperature along the bottom on a log scale, hot on the left (40 000 K) to cool on the right (2 000 K). Stars marked: ${b.stars.map(starText).join(", ")}.${regions.length ? ` Regions labelled: ${regions.join(", ")}.` : ""}${b.mainSequence ? " A pale line marks the main sequence." : ""}`,
    };
  },
  check(b, d, t) {
    const out: string[] = [];
    if (d.H !== H) out.push(`The canvas is ${d.H} high; the diagram is ${H}`);
    out.push(...measured(b, d, t));
    out.push(...partProblems(layout(b), d, t));
    return out;
  },
  samples: [
    {
      subject: "physics",
      question:
        "The H–R diagram shows three stars, A, B and C. State which star is a white dwarf and which is a red supergiant, and explain how star A can be very luminous although it is cool.",
      brief: {
        kind: "hr-diagram",
        stars: [
          { name: "Betelgeuse", letter: "A" },
          { name: "Sun", letter: null },
          { name: "Sirius B", letter: "B" },
          { name: "Vega", letter: "C" },
        ],
        regions: {},
        mainSequence: true,
      },
    },
    {
      subject: "physics",
      question:
        "The diagram shows the regions of the Hertzsprung–Russell diagram. Name the region labelled P and describe the stars found there.",
      brief: {
        kind: "hr-diagram",
        stars: [
          { name: "Sun", letter: null },
          { name: "Procyon B", letter: null },
        ],
        regions: {
          "main sequence": null,
          "red giants": null,
          supergiants: null,
          "white dwarfs": "P",
        },
        mainSequence: false,
      },
    },
    {
      subject: "physics",
      question:
        "Aldebaran and Proxima Centauri are marked on the H–R diagram. Use the diagram to explain which star has the larger radius.",
      brief: {
        kind: "hr-diagram",
        stars: [
          { name: "Aldebaran", letter: null },
          { name: "Proxima Centauri", letter: null },
        ],
        regions: {},
        mainSequence: false,
      },
    },
  ],
  random(r) {
    const n = 2 + Math.floor(r() * 4);
    const pool = [...NAMES];
    const stars = Array.from({ length: n }, (_, i) => ({
      name: pool.splice(Math.floor(r() * pool.length), 1)[0],
      letter: r() < 0.3 ? "ABCDE"[i] : null,
    }));
    const regions: Record<string, string | null> = {};
    REGION_NAMES.forEach((name, i) => {
      if (r() < 0.35) regions[name] = r() < 0.3 ? "PQRS"[i] : null;
    });
    return { kind: "hr-diagram", stars, regions, mainSequence: r() < 0.5 };
  },
};
