/**
 * An oscilloscope screen: a 10 × 8 grid of square divisions, its centre lines
 * in ink, with a sine wave (a.c.) or a flat line (d.c.) on it, and the two
 * settings written under it: the volts per division on the left, the
 * milliseconds per division on the right. The settings are the real 1-2-5
 * steps, and the trace's peak and period land on half-division marks, so a
 * student reads them off the grid exactly.
 */
import type { Pt } from "../figureCheck";
import { label } from "../figureSvg";
import type { FigureKind } from "./kind";
import { drawParts, partProblems, type Part } from "./parts";

export type OscilloscopeBrief = {
  kind: "oscilloscope";
  mode: "ac" | "dc";
  /** The peak voltage (a.c., above 0) or the steady voltage (d.c., either sign), in V. */
  amplitudeV: number;
  /** In Hz, for a.c. only. */
  frequencyHz?: number;
  /** The vertical setting, in V/div. */
  voltsPerDiv: number;
  /** The timebase, in ms/div. */
  msPerDiv: number;
  /** A dashed line at the r.m.s. voltage, for a.c. only. */
  showRms?: boolean;
};

/** The settings a real oscilloscope steps through: 1, 2, 5 in each decade. */
export const STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100] as const;

const DIV = 30;
const X0 = 30;
const X1 = X0 + 10 * DIV;
const Y_TOP = 10;
const Y_BOT = Y_TOP + 8 * DIV;
const Y_MID = (Y_TOP + Y_BOT) / 2;
const SETTINGS_Y = 274;
const H = 280;
/** Trace points per division: a peak or crossing on an eighth of a division lands on one. */
const PER_DIV = 8;

const voltsText = (v: number) => `${label(v)} V/div`;
const timeText = (v: number) => `${label(v)} ms/div`;
/** The peak in divisions, and the period in divisions (a.c.). */
const divisions = (b: OscilloscopeBrief) => ({
  peak: b.amplitudeV / b.voltsPerDiv,
  period: b.mode === "ac" ? 1000 / (b.frequencyHz! * b.msPerDiv) : 0,
});
const onHalf = (v: number) => Math.abs(v * 2 - Math.round(v * 2)) < 1e-9;

function trace(b: OscilloscopeBrief): Pt[] {
  const { peak, period } = divisions(b);
  return Array.from({ length: 10 * PER_DIV + 1 }, (_, i) => {
    const x = i / PER_DIV;
    // A peak, trough or crossing falls on a sample exactly, so it is written exactly.
    const s = Math.sin((2 * Math.PI * x) / period);
    const v = Math.abs(s) < 1e-9 ? 0 : Math.abs(Math.abs(s) - 1) < 1e-9 ? Math.sign(s) : s;
    return [X0 + x * DIV, Y_MID - v * peak * DIV] as Pt;
  });
}

function layout(b: OscilloscopeBrief): Part[] {
  const parts: Part[] = [
    {
      what: "screen",
      el: "rect",
      cls: "qf-line",
      pts: [
        [X0, Y_TOP],
        [X1, Y_BOT],
      ],
    },
  ];
  for (let i = 1; i < 10; i++)
    parts.push({
      what: `grid line ${i} across`,
      el: "line",
      cls: i === 5 ? "qf-line" : "qf-thin",
      pts: [
        [X0 + i * DIV, Y_TOP],
        [X0 + i * DIV, Y_BOT],
      ],
    });
  for (let j = 1; j < 8; j++)
    parts.push({
      what: j === 4 ? "centre line" : `grid line ${j} down`,
      el: "line",
      cls: j === 4 ? "qf-line" : "qf-thin",
      pts: [
        [X0, Y_TOP + j * DIV],
        [X1, Y_TOP + j * DIV],
      ],
    });
  const { peak } = divisions(b);
  if (b.mode === "dc")
    parts.push({
      what: "d.c. trace",
      el: "line",
      cls: "qf-data",
      pts: [
        [X0, Y_MID - peak * DIV],
        [X1, Y_MID - peak * DIV],
      ],
    });
  else {
    parts.push({ what: "trace", el: "polyline", cls: "qf-data", pts: trace(b) });
    if (b.showRms) {
      const y = Y_MID - (peak / Math.SQRT2) * DIV;
      parts.push({
        what: "r.m.s. line",
        el: "line",
        cls: "qf-data2",
        pts: [
          [X0, y],
          [X1, y],
        ],
      });
    }
  }
  parts.push(
    {
      what: "volts per division",
      el: "text",
      cls: "qf-text",
      pts: [[X0, SETTINGS_Y]],
      anchor: "start",
      lines: [voltsText(b.voltsPerDiv)],
    },
    {
      what: "timebase",
      el: "text",
      cls: "qf-text",
      pts: [[X1, SETTINGS_Y]],
      anchor: "end",
      lines: [timeText(b.msPerDiv)],
    },
  );
  return parts;
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isStep = (v: unknown): v is number => isNum(v) && STEPS.some((s) => Math.abs(s - v) < 1e-12);

export const oscilloscope: FigureKind<OscilloscopeBrief> = {
  kind: "oscilloscope",
  name: "an oscilloscope trace",
  guide:
    'a 10 × 8 division screen. mode: "ac" (a sine wave) or "dc" (a flat line); voltsPerDiv and msPerDiv: each one of 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100; amplitudeV: the peak (a.c., above 0) or the steady voltage (d.c., below 0 to draw it under the centre line), a whole or half number of divisions from 0.5 to 3.5 (6 V at 2 V/div is 3); frequencyHz (a.c. only): its period, 1000 / frequencyHz ms, a whole or half number of divisions from 2 to 10 (50 Hz at 5 ms/div is 4); showRms (a.c. only): true draws a dashed line at the r.m.s. voltage. The website writes the two settings under the screen and nothing else.',
  read(b, fits) {
    if (b.mode !== "ac" && b.mode !== "dc") return { problem: 'mode must be "ac" or "dc"' };
    if (!isStep(b.voltsPerDiv) || !isStep(b.msPerDiv))
      return {
        problem: "voltsPerDiv and msPerDiv must each be a 1-2-5 step: 0.01, 0.02, 0.05 … 50, 100",
      };
    if (!isNum(b.amplitudeV) || b.amplitudeV === 0 || (b.mode === "ac" && b.amplitudeV < 0))
      return { problem: "amplitudeV must be above 0 for a.c., and not 0 for d.c." };
    if (b.mode === "ac" && (!isNum(b.frequencyHz) || b.frequencyHz <= 0))
      return { problem: "a.c. needs a frequencyHz above 0" };
    if (b.mode === "dc" && (b.frequencyHz !== undefined || b.showRms))
      return { problem: "d.c. has no frequencyHz and no showRms" };
    if (b.showRms !== undefined && typeof b.showRms !== "boolean")
      return { problem: "showRms must be true or false" };
    const brief: OscilloscopeBrief = {
      kind: "oscilloscope",
      mode: b.mode,
      amplitudeV: b.amplitudeV,
      voltsPerDiv: b.voltsPerDiv,
      msPerDiv: b.msPerDiv,
      ...(b.mode === "ac" ? { frequencyHz: b.frequencyHz as number, showRms: !!b.showRms } : {}),
    };
    const { peak, period } = divisions(brief);
    if (!onHalf(peak) || Math.abs(peak) < 0.5 - 1e-9 || Math.abs(peak) > 3.5 + 1e-9)
      return {
        problem: `the trace's height must be a whole or half number of divisions from 0.5 to 3.5; it is ${Number(Math.abs(peak).toFixed(3))}`,
      };
    if (brief.mode === "ac" && (!onHalf(period) || period < 2 - 1e-9 || period > 10 + 1e-9))
      return {
        problem: `the period must be a whole or half number of divisions from 2 to 10; it is ${Number(period.toFixed(3))}`,
      };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const side = b.amplitudeV > 0 ? "above" : "below";
    return {
      svg: drawParts(H, layout(b)),
      alt:
        b.mode === "ac"
          ? `An oscilloscope screen, 10 divisions across and 8 up, showing a sine wave centred on the middle line${b.showRms ? ", with a dashed line marking the r.m.s. voltage" : ""}. Settings: ${voltsText(b.voltsPerDiv)} and ${timeText(b.msPerDiv)}.`
          : `An oscilloscope screen, 10 divisions across and 8 up, showing a flat line ${side} the middle line. Settings: ${voltsText(b.voltsPerDiv)} and ${timeText(b.msPerDiv)}.`,
    };
  },
  check(b, d, t) {
    const out = partProblems(layout(b), d, t);
    // The settings and the centre line as drawn.
    const setting = (anchor: string, unit: string) => {
      const p = t.pieces().find((q) => q.anchor === anchor && q.text.endsWith(` ${unit}`));
      const v = p ? Number(p.text.slice(0, -unit.length - 1).replace("−", "-")) : NaN;
      return Number.isFinite(v) && v > 0 ? v : null;
    };
    const vpd = setting("start", "V/div");
    const mpd = setting("end", "ms/div");
    const centre = d.segments.find(
      (s) =>
        s.cls === "qf-line" &&
        Math.abs(s.seg[0][1] - s.seg[1][1]) <= 0.5 &&
        s.seg[0][1] > Y_TOP + 1 &&
        s.seg[0][1] < Y_BOT - 1,
    )?.seg[0][1];
    if (vpd === null || mpd === null || centre === undefined) {
      out.push("The screen needs its centre line and both settings written under it");
      return out;
    }
    const volts = (y: number) => ((centre - y) / DIV) * vpd;
    if (b.mode === "dc") {
      const line = d.segments.find((s) => s.cls === "qf-data");
      if (!line || Math.abs(volts(line.seg[0][1]) - b.amplitudeV) > 0.01 * vpd)
        out.push(`The flat trace must read ${label(b.amplitudeV)} V at ${voltsText(vpd)}`);
      return out;
    }
    // The trace read back: its highest point gives the peak, its upward crossings the period.
    const lines = d.dataLines.filter((l) => l.cls === "qf-data");
    if (lines.length !== 1) {
      out.push("The trace must be one qf-data polyline");
      return out;
    }
    const pts = lines[0].pts;
    const top = Math.min(...pts.map((p) => p[1]));
    if (Math.abs(volts(top) - b.amplitudeV) > 0.01 * vpd)
      out.push(
        `The trace peaks at ${t.fmt(volts(top))} V on ${voltsText(vpd)}; the brief's peak is ${label(b.amplitudeV)} V`,
      );
    const ups = pts
      .filter(
        (p, i) =>
          Math.abs(p[1] - centre) < 0.01 &&
          ((pts[i + 1] && pts[i + 1][1] < centre) || (!pts[i + 1] && pts[i - 1][1] > centre)),
      )
      .map((p) => p[0]);
    const gaps = ups.slice(1).map((x, i) => ((x - ups[i]) / DIV) * mpd);
    const want = 1000 / b.frequencyHz!;
    if (!gaps.length || gaps.some((g) => Math.abs(g - want) > 1e-6 * want + 0.01 * mpd))
      out.push(
        `The trace's period, read from its upward crossings of the centre line, must be ${t.fmt(want)} ms (${label(b.frequencyHz!)} Hz)`,
      );
    return out;
  },
  samples: [
    {
      subject: "physics",
      question:
        "The trace on the oscilloscope shows an alternating voltage. Use the settings to find the peak voltage and the frequency of the supply.",
      brief: {
        kind: "oscilloscope",
        mode: "ac",
        amplitudeV: 6,
        frequencyHz: 50,
        voltsPerDiv: 2,
        msPerDiv: 5,
      },
    },
    {
      subject: "physics",
      question:
        "A microphone is connected to an oscilloscope and a note is played. Calculate the frequency of the sound wave.",
      brief: {
        kind: "oscilloscope",
        mode: "ac",
        amplitudeV: 0.15,
        frequencyHz: 400,
        voltsPerDiv: 0.05,
        msPerDiv: 0.5,
      },
    },
    {
      subject: "physics",
      question:
        "A cell is connected to an oscilloscope. Use the trace to find the potential difference of the cell.",
      brief: { kind: "oscilloscope", mode: "dc", amplitudeV: 1.5, voltsPerDiv: 0.5, msPerDiv: 10 },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const vpd = pick(STEPS.slice(0, 11));
    const halves = 1 + Math.floor(r() * 7);
    const amp = Number(((halves / 2) * vpd).toFixed(4));
    if (r() < 0.25)
      return {
        kind: "oscilloscope",
        mode: "dc",
        amplitudeV: r() < 0.3 ? -amp : amp,
        voltsPerDiv: vpd,
        msPerDiv: pick(STEPS),
      };
    const mpd = pick(STEPS);
    const periodDivs = (4 + Math.floor(r() * 17)) / 2;
    return {
      kind: "oscilloscope",
      mode: "ac",
      amplitudeV: amp,
      frequencyHz: 1000 / (periodDivs * mpd),
      voltsPerDiv: vpd,
      msPerDiv: mpd,
      showRms: r() < 0.25,
    };
  },
};
