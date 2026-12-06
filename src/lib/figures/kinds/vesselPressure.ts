/**
 * A capillary tissue-fluid pressure graph plotting hydrostatic pressure falling
 * from the arteriole end to the venule end against constant oncotic (osmotic)
 * pressure from plasma proteins. Code computes exact net filtration pressure
 * P_net = P_hydro − Π_oncotic and the exact zero-net crossover point.
 */
import { ARROW_DEFS } from "../figure";
import { label, svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { dashes, heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type VesselPressureBrief = {
  kind: "vessel-pressure";
  /** Hydrostatic pressure at arteriole end in kPa (e.g. 4.6). */
  pArteriole: number;
  /** Hydrostatic pressure at venule end in kPa (e.g. 1.6). */
  pVenule: number;
  /** Constant oncotic pull of plasma proteins in kPa (e.g. 3.3). */
  pOncotic: number;
};

/** Exact net pressures and crossover fraction (0–1 along capillary length). */
export function capillaryPressureProfile(pArteriole: number, pVenule: number, pOncotic: number) {
  const netArteriole = +(pArteriole - pOncotic).toFixed(2);
  const netVenule = +(pVenule - pOncotic).toFixed(2);
  const crossoverFrac = (pArteriole - pOncotic) / (pArteriole - pVenule);
  return { netArteriole, netVenule, crossoverFrac };
}

const H = 260;
const X0 = 56;
const X1 = 336;
const Y_TOP = 30;
const Y_BOT = 198;

function layout(b: VesselPressureBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const yMax = Math.ceil(b.pArteriole + 1);
  const gx = (f: number) => X0 + f * (X1 - X0);
  const gy = (p: number) => Y_BOT - (p / yMax) * (Y_BOT - Y_TOP);
  const prof = capillaryPressureProfile(b.pArteriole, b.pVenule, b.pOncotic);

  // Axes
  marks.push({
    name: "pressure axis",
    tag: "line",
    cls: "qf-line",
    pts: [
      [X0, Y_TOP],
      [X0, Y_BOT],
    ],
  });
  marks.push({
    name: "capillary axis",
    tag: "line",
    cls: "qf-line",
    pts: [
      [X0, Y_BOT],
      [X1, Y_BOT],
    ],
  });

  // Y ticks
  for (let p = 0; p <= yMax; p += 1) {
    const y = gy(p);
    if (p > 0) {
      marks.push({
        name: `grid ${p} kPa`,
        tag: "path",
        cls: "qf-thin",
        pts: dashes([X0, y], [X1, y], 4, 6),
      });
    }
    words.push({ text: String(p), cls: "qf-small", x: X0 - 8, y: y + 4.5, anchor: "end" });
  }

  // Hydrostatic pressure dropping linearly along capillary
  marks.push({
    name: "hydrostatic pressure line",
    tag: "line",
    cls: "qf-data",
    pts: [
      [X0, gy(b.pArteriole)],
      [X1, gy(b.pVenule)],
    ],
  });

  // Constant oncotic pressure line
  marks.push({
    name: "oncotic pressure line",
    tag: "line",
    cls: "qf-data2",
    pts: [
      [X0, gy(b.pOncotic)],
      [X1, gy(b.pOncotic)],
    ],
  });

  // Crossover dot where P_hydro === P_oncotic
  const xCross = gx(prof.crossoverFrac);
  const yCross = gy(b.pOncotic);
  marks.push({
    name: "pressure crossover",
    tag: "circle",
    cls: "qf-dot",
    pts: [[xCross, yCross]],
    r: 4.5,
  });

  // Vertical arrows showing net ultrafiltration (up/out) and reabsorption (down/in)
  const xLeft = X0 + (xCross - X0) * 0.42;
  const yHydLeft = gy(b.pArteriole + (b.pVenule - b.pArteriole) * (prof.crossoverFrac * 0.42));
  marks.push({
    name: "ultrafiltration arrow",
    tag: "line",
    cls: "qf-data",
    pts: [
      [xLeft, yCross - 3],
      [xLeft, yHydLeft + 4],
    ],
    head: "end",
  });

  const xRight = xCross + (X1 - xCross) * 0.58;
  const yHydRight = gy(
    b.pArteriole +
      (b.pVenule - b.pArteriole) * (prof.crossoverFrac + (1 - prof.crossoverFrac) * 0.58),
  );
  marks.push({
    name: "reabsorption arrow",
    tag: "line",
    cls: "qf-data2",
    pts: [
      [xRight, yHydRight - 3],
      [xRight, yCross + 4],
    ],
    head: "end",
  });

  // Clean labels well away from lines
  words.push({ text: "Pressure / kPa", cls: "qf-small", x: 10, y: 18, anchor: "start" });
  words.push({ text: "Hydrostatic", cls: "qf-small", x: X0 + 6, y: Y_TOP + 12, anchor: "start" });
  words.push({
    text: `Oncotic (${label(b.pOncotic)} kPa)`,
    cls: "qf-small",
    x: X1 - 4,
    y: yCross - 10,
    anchor: "end",
  });
  words.push({ text: "Arteriole end", cls: "qf-small", x: X0 + 4, y: Y_BOT + 18, anchor: "start" });
  words.push({ text: "Venule end", cls: "qf-small", x: X1 - 4, y: Y_BOT + 18, anchor: "end" });
  words.push({
    text: `Out (+${label(prof.netArteriole)})  ·  In (${label(prof.netVenule)} kPa)`,
    cls: "qf-small",
    x: (X0 + X1) / 2,
    y: 244,
    anchor: "middle",
  });

  return { marks, words };
}

export const vesselPressure: FigureKind<VesselPressureBrief> = {
  kind: "vessel-pressure",
  name: "a capillary tissue-fluid pressure graph",
  guide: `  vessel-pressure:
    {"kind":"vessel-pressure","pArteriole":4.6,"pVenule":1.6,"pOncotic":3.3}
    Capillary hydrostatic vs oncotic pressure (kPa) showing ultrafiltration at the arteriole end and osmotic reabsorption at the venule end. Requires pArteriole > pOncotic > pVenule.`,
  read(raw, fits) {
    const b = raw as Partial<VesselPressureBrief>;
    if (
      typeof b.pArteriole !== "number" ||
      typeof b.pVenule !== "number" ||
      typeof b.pOncotic !== "number"
    )
      return { problem: "pArteriole, pVenule and pOncotic must be numbers" };
    if (!(
      b.pVenule >= 0.5 &&
      b.pOncotic > b.pVenule + 0.6 &&
      b.pArteriole > b.pOncotic + 0.6 &&
      b.pArteriole <= 7
    ))
      return {
        problem: "must satisfy 0.5 ≤ pVenule < pOncotic < pArteriole ≤ 7 with ≥ 0.6 kPa separation",
      };
    const prof = capillaryPressureProfile(b.pArteriole, b.pVenule, b.pOncotic);
    if (!(prof.crossoverFrac >= 0.25 && prof.crossoverFrac <= 0.75))
      return { problem: "pressure crossover must lie cleanly in the middle half of the capillary" };
    const brief: VesselPressureBrief = {
      kind: "vessel-pressure",
      pArteriole: b.pArteriole,
      pVenule: b.pVenule,
      pOncotic: b.pOncotic,
    };
    const probs = fits(brief);
    if (probs.length) return { problem: probs[0] };
    return { brief };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const prof = capillaryPressureProfile(b.pArteriole, b.pVenule, b.pOncotic);
    return {
      svg: svgOf(H, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `A capillary pressure graph where hydrostatic pressure falls from ${b.pArteriole} kPa at the arteriole end to ${b.pVenule} kPa at the venule end across constant oncotic pressure ${b.pOncotic} kPa, giving net outward pressure +${prof.netArteriole} kPa and net inward pressure ${prof.netVenule} kPa.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    return heldToLayout(marks, words, d, t, "capillary pressure graph");
  },
  samples: [
    {
      subject: "biology",
      question:
        "Explain how tissue fluid is formed at the arteriole end of a capillary and mostly reabsorbed at the venule end, using the hydrostatic and oncotic pressures shown.",
      brief: { kind: "vessel-pressure", pArteriole: 4.6, pVenule: 1.6, pOncotic: 3.3 },
    },
  ],
  random(rng) {
    const presets: VesselPressureBrief[] = [
      { kind: "vessel-pressure", pArteriole: 4.6, pVenule: 1.6, pOncotic: 3.3 },
      { kind: "vessel-pressure", pArteriole: 5.0, pVenule: 1.5, pOncotic: 3.2 },
      { kind: "vessel-pressure", pArteriole: 4.5, pVenule: 1.8, pOncotic: 3.0 },
    ];
    return presets[Math.floor(rng() * presets.length)];
  },
};
