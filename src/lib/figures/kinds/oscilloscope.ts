/**
 * A pixel-exact cathode-ray oscilloscope (CRO) graticule (10 × 8 divisions)
 * plotting an AC sine wave or DC level strictly from amplitudeV, frequencyHz,
 * voltsPerDiv and msPerDiv. Code checks that every peak and cycle period aligns
 * with the stated Y-gain and timebase settings.
 */
import type { Pt } from "../figureCheck";
import { label, svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { dashes, heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type OscilloscopeBrief = {
  kind: "oscilloscope";
  mode: "ac" | "dc";
  /** Peak voltage for AC (or steady voltage for DC), in V. */
  amplitudeV: number;
  /** Frequency in Hz (required when mode === "ac"). */
  frequencyHz?: number;
  /** Vertical scale in V/div. */
  voltsPerDiv: number;
  /** Horizontal timebase in ms/div. */
  msPerDiv: number;
  /** Draw a dashed V_rms = V_0 / √2 reference line for AC traces. */
  showRms?: boolean;
};

/** Exact CRO trace metrics derived strictly from V/div, ms/div and frequency. */
export function oscilloscopeMetrics(b: OscilloscopeBrief) {
  const peakDivs = b.amplitudeV / b.voltsPerDiv;
  const totalMs = 10 * b.msPerDiv;
  const periodMs = b.mode === "ac" && b.frequencyHz ? 1000 / b.frequencyHz : null;
  const periodDivs = periodMs != null ? periodMs / b.msPerDiv : null;
  const cyclesShown = periodMs != null ? totalMs / periodMs : 0;
  const vRms = b.mode === "ac" ? b.amplitudeV / Math.SQRT2 : b.amplitudeV;
  return { peakDivs, totalMs, periodMs, periodDivs, cyclesShown, vRms };
}

const H = 260;
const X0 = 30;
const X1 = 330; // 10 divs × 30 px
const Y_TOP = 18;
const Y_BOT = 210; // 8 divs × 24 px
const Y_MID = 114;
const PX_X = 30;
const PX_Y = 24;

function layout(b: OscilloscopeBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const m = oscilloscopeMetrics(b);

  // Outer CRT bezel
  marks.push({
    name: "oscilloscope screen",
    tag: "polygon",
    cls: "qf-line",
    pts: [
      [X0, Y_TOP],
      [X1, Y_TOP],
      [X1, Y_BOT],
      [X0, Y_BOT],
    ],
  });

  // 10 × 8 graticule lines
  for (let i = 1; i < 10; i++) {
    const x = X0 + i * PX_X;
    marks.push({
      name: `vertical grid ${i}`,
      tag: "line",
      cls: i === 5 ? "qf-line" : "qf-thin",
      pts: [
        [x, Y_TOP],
        [x, Y_BOT],
      ],
    });
  }
  for (let j = 1; j < 8; j++) {
    const y = Y_TOP + j * PX_Y;
    marks.push({
      name: `horizontal grid ${j}`,
      tag: "line",
      cls: j === 4 ? "qf-line" : "qf-thin",
      pts: [
        [X0, y],
        [X1, y],
      ],
    });
  }

  // Exact trace
  if (b.mode === "dc") {
    const y = Y_MID - m.peakDivs * PX_Y;
    marks.push({
      name: "DC trace",
      tag: "line",
      cls: "qf-data",
      pts: [
        [X0, y],
        [X1, y],
      ],
    });
  } else {
    const pts: Pt[] = [];
    const samples = 120;
    for (let i = 0; i <= samples; i++) {
      const frac = i / samples;
      const x = X0 + frac * (X1 - X0);
      const tMs = frac * m.totalMs;
      const yVal = b.amplitudeV * Math.sin((2 * Math.PI * tMs) / m.periodMs!);
      const y = Y_MID - (yVal / b.voltsPerDiv) * PX_Y;
      pts.push([x, y]);
    }
    marks.push({ name: "AC sine trace", tag: "polyline", cls: "qf-data", pts });

    if (b.showRms) {
      const yRms = Y_MID - (m.vRms / b.voltsPerDiv) * PX_Y;
      marks.push({
        name: "RMS voltage line",
        tag: "path",
        cls: "qf-data2",
        pts: dashes([X0, yRms], [X1, yRms], 8, 6),
      });
    }
  }

  // Clean bottom readout for Y-gain & timebase
  words.push({
    text: `Y-gain: ${label(b.voltsPerDiv)} V/div`,
    cls: "qf-small",
    x: X0,
    y: 238,
    anchor: "start",
    name: "Y-gain setting",
  });
  words.push({
    text: `Timebase: ${label(b.msPerDiv)} ms/div`,
    cls: "qf-small",
    x: X1,
    y: 238,
    anchor: "end",
    name: "timebase setting",
  });

  return { marks, words };
}

export const oscilloscope: FigureKind<OscilloscopeBrief> = {
  kind: "oscilloscope",
  name: "an oscilloscope trace",
  guide: `  oscilloscope:
    {"kind":"oscilloscope","mode":"ac","amplitudeV":6,"frequencyHz":50,"voltsPerDiv":2,"msPerDiv":5,"showRms":false}
    Pixel-exact 10 × 8 oscilloscope screen. Peak must stay within 0.5–3.6 divisions; AC traces show 1–5 complete cycles.`,
  read(raw) {
    const b = raw as Partial<OscilloscopeBrief>;
    if (b.mode !== "ac" && b.mode !== "dc") return { problem: "mode must be ac or dc" };
    if (typeof b.amplitudeV !== "number" || !Number.isFinite(b.amplitudeV) || b.amplitudeV === 0)
      return { problem: "amplitudeV must be a non-zero number" };
    if (typeof b.voltsPerDiv !== "number" || b.voltsPerDiv <= 0)
      return { problem: "voltsPerDiv must be positive" };
    if (typeof b.msPerDiv !== "number" || b.msPerDiv <= 0)
      return { problem: "msPerDiv must be positive" };
    if (b.mode === "ac" && (typeof b.frequencyHz !== "number" || b.frequencyHz <= 0))
      return { problem: "AC mode requires a positive frequencyHz" };
    const brief: OscilloscopeBrief = {
      kind: "oscilloscope",
      mode: b.mode,
      amplitudeV: b.amplitudeV,
      frequencyHz: b.mode === "ac" ? b.frequencyHz : undefined,
      voltsPerDiv: b.voltsPerDiv,
      msPerDiv: b.msPerDiv,
      showRms: b.mode === "ac" && !!b.showRms,
    };
    const m = oscilloscopeMetrics(brief);
    if (Math.abs(m.peakDivs) < 0.5 || Math.abs(m.peakDivs) > 3.6)
      return { problem: "trace amplitude must sit between 0.5 and 3.6 divisions" };
    if (brief.mode === "ac" && (m.cyclesShown < 1 || m.cyclesShown > 5))
      return { problem: "AC trace must show between 1 and 5 complete cycles across 10 divisions" };
    return { brief };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const m = oscilloscopeMetrics(b);
    return {
      svg: svgOf(H, [...marks.map(markSvg), ...words.map(wordSvg)]),
      alt:
        b.mode === "ac"
          ? `An oscilloscope screen showing ${m.cyclesShown.toFixed(1)} cycles of an AC sine wave of peak ${b.amplitudeV} V (${m.peakDivs.toFixed(1)} divisions) at ${b.voltsPerDiv} V/div and ${b.msPerDiv} ms/div.`
          : `An oscilloscope screen showing a flat DC trace at ${b.amplitudeV} V (${m.peakDivs.toFixed(1)} divisions) with Y-gain ${b.voltsPerDiv} V/div.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    return heldToLayout(marks, words, d, t, "oscilloscope screen");
  },
  samples: [
    {
      subject: "physics",
      question:
        "The oscilloscope trace shows an alternating voltage. Using the Y-gain and timebase settings, calculate the peak voltage, r.m.s. voltage and frequency.",
      brief: {
        kind: "oscilloscope",
        mode: "ac",
        amplitudeV: 6,
        frequencyHz: 50,
        voltsPerDiv: 2,
        msPerDiv: 5,
        showRms: false,
      },
    },
    {
      subject: "physics",
      question:
        "The oscilloscope displays a steady direct voltage. Calculate the potential difference of the supply.",
      brief: {
        kind: "oscilloscope",
        mode: "dc",
        amplitudeV: 4.5,
        voltsPerDiv: 1.5,
        msPerDiv: 2,
      },
    },
  ],
  random(rng) {
    if (rng() < 0.25) {
      const vpd = [1, 2, 5][Math.floor(rng() * 3)];
      const divs = [1, 1.5, 2, 2.5, 3][Math.floor(rng() * 5)];
      return {
        kind: "oscilloscope",
        mode: "dc",
        amplitudeV: vpd * divs,
        voltsPerDiv: vpd,
        msPerDiv: 5,
      };
    }
    const vpd = [1, 2, 5][Math.floor(rng() * 3)];
    const divs = [1.5, 2, 2.5, 3][Math.floor(rng() * 4)];
    const mpd = [2, 5, 10][Math.floor(rng() * 3)];
    const cycles = [2, 2.5, 4][Math.floor(rng() * 3)];
    const freq = Math.round((cycles * 1000) / (10 * mpd));
    return {
      kind: "oscilloscope",
      mode: "ac",
      amplitudeV: vpd * divs,
      frequencyHz: freq,
      voltsPerDiv: vpd,
      msPerDiv: mpd,
      showRms: rng() < 0.35,
    };
  },
};
