import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { oscilloscope } from "./oscilloscope";

// The mains: 6 V peak at 50 Hz, on 2 V/div and 5 ms/div.
const brief = oscilloscope.samples[0].brief;
const figure = drawWithCode(brief)!;
const svg = figure.svg;
const problemsOf = (s: string, b = brief) => checkFigure(s, b).problems;
const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const ac = (over: Record<string, unknown>) => ({ ...brief, ...over });
const tracePoints = (s: string) =>
  s
    .match(/<polyline class="qf-data" points="([^"]+)"/)![1]
    .split(" ")
    .map((p) => p.split(",").map(Number));
const withTrace = (pts: number[][]) =>
  svg.replace(
    /(<polyline class="qf-data" points=")[^"]+/,
    `$1${pts.map((p) => p.join(",")).join(" ")}`,
  );

describe("an oscilloscope brief can only say what is true", () => {
  test("settings are real 1-2-5 steps, so they print exactly", () => {
    // Audit: 0.005 V/div and 0.005 ms/div printed as "0.01".
    const msg = "voltsPerDiv and msPerDiv must each be a 1-2-5 step: 0.01, 0.02, 0.05 … 50, 100";
    expect(problem(ac({ voltsPerDiv: 0.005, amplitudeV: 0.015 }))).toBe(msg);
    expect(problem(ac({ msPerDiv: 0.005 }))).toBe(msg);
    expect(problem(ac({ voltsPerDiv: 1.5 }))).toBe(msg);
  });

  test("the peak and the period land on half-division marks", () => {
    // Audit: 5.9 V at 47 Hz (2.95 divisions high, 4.26 across) was accepted.
    expect(problem(ac({ amplitudeV: 5.9 }))).toBe(
      "the trace's height must be a whole or half number of divisions from 0.5 to 3.5; it is 2.95",
    );
    expect(problem(ac({ frequencyHz: 47 }))).toBe(
      "the period must be a whole or half number of divisions from 2 to 10; it is 4.255",
    );
  });

  test("every accepted brief fits: read calls fits", () => {
    for (const s of oscilloscope.samples) {
      const read = readBrief(s.brief);
      expect("brief" in read && problemsOf(drawWithCode(read.brief)!.svg, read.brief)).toEqual([]);
    }
  });
});

describe("an oscilloscope screen is held to its peak and period", () => {
  test("the alt text never gives the peak or the period", () => {
    // Audit: the alt said "peak 6 V (3.0 divisions)".
    expect(figure.alt).not.toMatch(/6 V|3\.0|division(s)? high|50 Hz|cycles/);
    expect(figure.alt).toContain("2 V/div and 5 ms/div");
  });

  test("just the two settings under the screen: no other words", () => {
    const texts = [...svg.matchAll(/>([^<>]+)<\/text>/g)].map((m) => m[1]);
    expect(texts).toEqual(["2 V/div", "5 ms/div"]);
    expect(svg).not.toMatch(/Y-gain|Timebase/);
  });

  test("read off the drawing, the trace gives the brief's peak and 1 / frequency", () => {
    const pts = tracePoints(svg);
    const centre = 130;
    const top = Math.min(...pts.map((p) => p[1]));
    expect(((centre - top) / 30) * 2).toBe(6);
    const ups = pts
      .filter((p, i) => p[1] === centre && (pts[i + 1] ? pts[i + 1][1] < centre : true))
      .map((p) => p[0]);
    expect(((ups[1] - ups[0]) / 30) * 5).toBe(1000 / 50);
  });

  test("a trace drawn too tall is caught", () => {
    const taller = tracePoints(svg).map(([x, y]) => [
      x,
      Number((130 - (130 - y) * 1.5).toFixed(2)),
    ]);
    expect(problemsOf(withTrace(taller))).toContain(
      "The trace peaks at 9 V on 2 V/div; the brief's peak is 6 V",
    );
  });

  test("a trace drawn at the wrong frequency is caught", () => {
    // Stretched across: a period of 6 divisions, not 4.
    const pts = tracePoints(svg).map(([x, y]) => [x, y]);
    const stretched = pts.map(([x], i) => {
      const s = Math.sin((2 * Math.PI * (i / 8)) / 6);
      return [x, Number((130 - (Math.abs(s) < 1e-9 ? 0 : s) * 90).toFixed(2))];
    });
    expect(problemsOf(withTrace(stretched))).toContain(
      "The trace's period, read from its upward crossings of the centre line, must be 20 ms (50 Hz)",
    );
  });

  test("a setting changed in the drawing is caught twice: as text and by the reading", () => {
    const problems = problemsOf(svg.replace(">2 V/div<", ">5 V/div<"));
    expect(problems.join("\n")).toContain('The volts per division, "2 V/div", is not written');
    expect(problems).toContain("The trace peaks at 15 V on 5 V/div; the brief's peak is 6 V");
  });

  test("a d.c. line moved off its voltage is caught", () => {
    const dc = oscilloscope.samples[2].brief;
    const s = drawWithCode(dc)!.svg;
    expect(
      problemsOf(
        s.replace(
          'class="qf-data" x1="30" y1="40" x2="330" y2="40"',
          'class="qf-data" x1="30" y1="70" x2="330" y2="70"',
        ),
        dc,
      ),
    ).toContain("The flat trace must read 1.5 V at 0.5 V/div");
  });
});
