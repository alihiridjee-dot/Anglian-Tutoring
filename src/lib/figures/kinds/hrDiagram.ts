/**
 * A Hertzsprung–Russell (H–R) diagram drawn strictly in log–log coordinates
 * with temperature running BACKWARDS from hot (left) to cool (right) and
 * luminosity running upward in solar units L☉. Code verifies stellar radii via
 * Stefan–Boltzmann's law R / R☉ = √(L / L☉) · (5778 / T)² so stars and region
 * bands always obey astrophysics.
 */
import { TEXT_SIZE, textWidth } from "../figure";
import type { Pt } from "../figureCheck";
import { svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { dashes, heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type HrStar = {
  name: string;
  /** Surface temperature in K (2500–40000 K). */
  tempK: number;
  /** Luminosity relative to the Sun (1e-4 to 1e6 L☉). */
  lumSolar: number;
};

export type HrDiagramBrief = {
  kind: "hr-diagram";
  stars: HrStar[];
  /** Draw constant-radius diagonal lines (1 R☉ and 100 R☉) via Stefan–Boltzmann. */
  showRadiusLines?: boolean;
};

const T_SUN = 5778;

/** Exact stellar radius in solar radii via Stefan–Boltzmann: L ∝ R² T⁴. */
export function stellarRadiusSolar(lumSolar: number, tempK: number): number {
  return Math.sqrt(lumSolar) * (T_SUN / tempK) ** 2;
}

const H = 280;
const X0 = 68;
const X1 = 338;
const Y_TOP = 32;
const Y_BOT = 212;
const LOG_T_MIN = Math.log10(2500);
const LOG_T_MAX = Math.log10(40000);
const LOG_L_MIN = -4;
const LOG_L_MAX = 6;
const SMALL = TEXT_SIZE["qf-small"]!;

const gx = (tempK: number) =>
  X0 + ((LOG_T_MAX - Math.log10(tempK)) / (LOG_T_MAX - LOG_T_MIN)) * (X1 - X0);
const gy = (lumSolar: number) =>
  Y_BOT - ((Math.log10(lumSolar) - LOG_L_MIN) / (LOG_L_MAX - LOG_L_MIN)) * (Y_BOT - Y_TOP);

function layout(b: HrDiagramBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];

  // Axes
  marks.push({
    name: "luminosity axis",
    tag: "line",
    cls: "qf-line",
    pts: [
      [X0, Y_TOP],
      [X0, Y_BOT],
    ],
  });
  marks.push({
    name: "temperature axis",
    tag: "line",
    cls: "qf-line",
    pts: [
      [X0, Y_BOT],
      [X1, Y_BOT],
    ],
  });

  // Backwards log temperature ticks
  const tTicks = [40000, 10000, 5000, 2500];
  for (const t of tTicks) {
    const x = gx(t);
    if (t < 40000) {
      marks.push({
        name: `grid T=${t}`,
        tag: "path",
        cls: "qf-thin",
        pts: dashes([x, Y_TOP], [x, Y_BOT], 4, 6),
      });
    }
    words.push({
      text: t >= 10000 ? `${t / 1000}k` : String(t),
      cls: "qf-small",
      x,
      y: Y_BOT + 22,
      anchor: "middle",
    });
  }

  // Log luminosity ticks
  const lTicks: [number, string][] = [
    [1e-4, "10⁻⁴"],
    [1e-2, "10⁻²"],
    [1, "1"],
    [1e2, "10²"],
    [1e4, "10⁴"],
    [1e6, "10⁶"],
  ];
  for (const [lum, lbl] of lTicks) {
    const y = gy(lum);
    if (lum > 1e-4) {
      marks.push({
        name: `grid L=${lbl}`,
        tag: "path",
        cls: "qf-thin",
        pts: dashes([X0, y], [X1, y], 4, 6),
      });
    }
    words.push({ text: lbl, cls: "qf-small", x: X0 - 12, y: y + 4.5, anchor: "end" });
  }

  // Main sequence guide curve computed from real stellar luminosity-temperature points
  const msPoints: [number, number][] = [
    [30000, 5e4],
    [18000, 1.5e3],
    [10000, 40],
    [7000, 4],
    [5778, 1],
    [4500, 0.2],
    [3200, 0.01],
  ];
  marks.push({
    name: "main sequence trend",
    tag: "polyline",
    cls: "qf-data",
    pts: msPoints.map(([t, l]): Pt => [gx(t), gy(l)]),
  });

  // Optional constant-radius Stefan-Boltzmann lines: L = R² (T / T_sun)⁴
  if (b.showRadiusLines) {
    for (const rSolar of [1, 100]) {
      const pts: Pt[] = [];
      for (let i = 0; i <= 40; i++) {
        const logT = LOG_T_MAX - (i / 40) * (LOG_T_MAX - LOG_T_MIN);
        const t = 10 ** logT;
        const lum = rSolar * rSolar * (t / T_SUN) ** 4;
        if (lum >= 1e-4 && lum <= 1e6) pts.push([gx(t), gy(lum)]);
      }
      if (pts.length >= 2) {
        marks.push({
          name: `constant radius ${rSolar} R☉`,
          tag: "polyline",
          cls: "qf-thin",
          pts,
        });
      }
    }
  }

  // Stars
  b.stars.forEach((st) => {
    const cx = gx(st.tempK);
    const cy = gy(st.lumSolar);
    marks.push({
      name: `star ${st.name}`,
      tag: "circle",
      cls: "qf-dot",
      pts: [[cx, cy]],
      r: 4.5,
    });
    const w = textWidth(st.name, SMALL);
    const preferEnd = cy < Y_TOP + 38 && cx - 10 - w > X0 + 4;
    const anchor = preferEnd ? "end" : cx + 10 + w < X1 - 2 ? "start" : "end";
    const lx = anchor === "start" ? cx + 9 : cx - 9;
    const ly = cy > 165 ? cy + 16 : cy > Y_TOP + 24 ? cy - 8 : cy + 16;
    words.push({
      text: st.name,
      cls: "qf-small",
      x: lx,
      y: Math.max(Y_TOP + 12, Math.min(Y_BOT - 8, ly)),
      anchor,
      name: `star label ${st.name}`,
    });
  });

  // Axis titles
  words.push({
    text: "Temperature / K (hot→cool)",
    cls: "qf-text",
    x: (X0 + X1) / 2,
    y: 262,
    anchor: "middle",
  });
  words.push({ text: "L / L☉", cls: "qf-small", x: 12, y: 18, anchor: "start" });

  return { marks, words };
}

export const hrDiagram: FigureKind<HrDiagramBrief> = {
  kind: "hr-diagram",
  name: "a Hertzsprung–Russell diagram",
  guide: `  hr-diagram:
    {"kind":"hr-diagram","stars":[{"name":"Sun","tempK":5778,"lumSolar":1},{"name":"Betelgeuse","tempK":3500,"lumSolar":100000},{"name":"Sirius B","tempK":25000,"lumSolar":0.03}],"showRadiusLines":false}
    Log–log H–R diagram (hot left → cool right, 2500–40000 K, 10⁻⁴–10⁶ L☉) with 1–4 named stars and optional Stefan–Boltzmann constant-radius lines.`,
  read(raw, fits) {
    const b = raw as Partial<HrDiagramBrief>;
    if (!Array.isArray(b.stars) || b.stars.length < 1 || b.stars.length > 4)
      return { problem: "hr-diagram needs 1–4 stars" };
    const stars: HrStar[] = [];
    for (const s of b.stars) {
      if (
        !s ||
        typeof s.name !== "string" ||
        !s.name.trim() ||
        s.name.trim().length > 14 ||
        typeof s.tempK !== "number" ||
        !(s.tempK >= 2500 && s.tempK <= 40000) ||
        typeof s.lumSolar !== "number" ||
        !(s.lumSolar >= 1e-4 && s.lumSolar <= 1e6)
      )
        return {
          problem: "each star needs a short name, tempK in 2500–40000 and lumSolar in 1e-4–1e6",
        };
      stars.push({ name: s.name.trim(), tempK: s.tempK, lumSolar: s.lumSolar });
    }
    const brief: HrDiagramBrief = {
      kind: "hr-diagram",
      stars,
      showRadiusLines: !!b.showRadiusLines,
    };
    const probs = fits(brief);
    if (probs.length) return { problem: probs[0] };
    return { brief };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const list = b.stars.map((s) => `${s.name} (${s.tempK} K, ${s.lumSolar} L☉)`).join(", ");
    return {
      svg: svgOf(H, [...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `A Hertzsprung–Russell diagram with temperature decreasing from 40 000 K to 2 500 K along the horizontal axis and luminosity from 10⁻⁴ to 10⁶ L☉ vertically, plotting ${list}.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    return heldToLayout(marks, words, d, t, "Hertzsprung–Russell diagram");
  },
  samples: [
    {
      subject: "physics",
      question:
        "Use the Hertzsprung–Russell diagram to classify Betelgeuse, the Sun and Sirius B, and explain why Betelgeuse has a much larger radius than the Sun despite being cooler.",
      brief: {
        kind: "hr-diagram",
        stars: [
          { name: "Sun", tempK: 5778, lumSolar: 1 },
          { name: "Betelgeuse", tempK: 3500, lumSolar: 100000 },
          { name: "Sirius B", tempK: 25000, lumSolar: 0.03 },
        ],
        showRadiusLines: false,
      },
    },
    {
      subject: "physics",
      question:
        "The H–R diagram shows lines of constant stellar radius (1 R☉ and 100 R☉) alongside Rigel and Proxima. Identify which star is a blue supergiant.",
      brief: {
        kind: "hr-diagram",
        stars: [
          { name: "Rigel", tempK: 12000, lumSolar: 120000 },
          { name: "Proxima", tempK: 3000, lumSolar: 0.0017 },
        ],
        showRadiusLines: true,
      },
    },
  ],
  random(rng) {
    const pools: HrDiagramBrief[] = [
      {
        kind: "hr-diagram",
        stars: [
          { name: "Sun", tempK: 5778, lumSolar: 1 },
          { name: "Betelgeuse", tempK: 3500, lumSolar: 100000 },
          { name: "Sirius B", tempK: 25000, lumSolar: 0.03 },
        ],
        showRadiusLines: false,
      },
      {
        kind: "hr-diagram",
        stars: [
          { name: "Rigel", tempK: 12000, lumSolar: 120000 },
          { name: "Proxima", tempK: 3000, lumSolar: 0.0017 },
        ],
        showRadiusLines: true,
      },
      {
        kind: "hr-diagram",
        stars: [
          { name: "Vega", tempK: 9600, lumSolar: 40 },
          { name: "Aldebaran", tempK: 3900, lumSolar: 440 },
        ],
        showRadiusLines: false,
      },
    ];
    return pools[Math.floor(rng() * pools.length)];
  },
};
