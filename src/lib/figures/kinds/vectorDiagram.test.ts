import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { vectorDiagram } from "./vectorDiagram";

// 50 N at 35°, its components asked for as x and y.
const brief = vectorDiagram.samples[0].brief;
const figure = drawWithCode(brief)!;
const svg = figure.svg;
const problemsOf = (s: string, b = brief) => checkFigure(s, b).problems;
const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const textsOf = (s: string) => [...s.matchAll(/>([^<>]+)<\/text>/g)].map((m) => m[1]);
const resolve = (over: Record<string, unknown>) => ({
  kind: "vector-diagram",
  setup: "resolve",
  symbol: "F",
  size: 50,
  angle: 35,
  letters: {},
  ...over,
});
const slope = vectorDiagram.samples[2].brief;
const slopeSvg = drawWithCode(slope)!.svg;
/** The qf-data arrow's ends, as written. */
const dataEnds = (s: string) =>
  s
    .match(/<line class="qf-data" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/)!
    .slice(1)
    .map(Number);

describe("a vector brief can only say what is true", () => {
  test("components are never printed, so they cannot be printed wrong", () => {
    // Audit: 41 N and 28.7 N on "calculate its components"; 0.5 N at 30° as "0.4 N, 0.2 N"; 0.04 N as "0 N, 0 N".
    expect(textsOf(svg)).toEqual(["50 N", "35°", "x", "y"]);
    for (const [size, angle] of [
      [0.5, 30],
      [0.04, 30],
    ]) {
      const b = resolve({ size, angle });
      expect(textsOf(drawWithCode(b)!.svg)).toEqual([`${size} N`, `${angle}°`]);
    }
  });

  test("the symbol and its unit come from a closed list: no free name", () => {
    // Audit: the name "90 N" gave "90 N = 50 N"; a velocity's components printed as "Fh"/"Fv".
    expect(problem(resolve({ symbol: "90 N" }))).toBe(
      'symbol must be one of "F", "W", "T", "R", "N", "v", "u", "s", "a"',
    );
    const v = drawWithCode(resolve({ symbol: "v", size: 12 }))!;
    expect(textsOf(v.svg)).toEqual(["12 m/s", "35°"]);
    expect(v.svg).not.toMatch(/Fh|Fv/);
  });

  test("letters are letters, and a size or angle that would print rounded is refused", () => {
    expect(problem(resolve({ letters: { horizontal: "41 N" } }))).toBe(
      "letters may name horizontal and vertical, each with one letter",
    );
    expect(problem(resolve({ size: 0.004 }))).toBe(
      "size must be above 0, with at most 2 decimal places",
    );
    expect(problem(resolve({ angle: 35.25 }))).toBe(
      "angle must be 20 to 70 degrees, with at most 1 decimal place",
    );
  });

  test("the slope follows the same rules: weight and angle given, components as letters", () => {
    expect(textsOf(slopeSvg).sort()).toEqual(["30°", "80 N", "P", "R"].sort());
    expect(problem({ ...slope, letters: { parallel: "40 N" } })).toBe(
      "letters may name parallel and perpendicular, each with one letter",
    );
  });
});

describe("a vector diagram is drawn to its angle and its sizes", () => {
  test("the arrow fills the card: from low on the left to near the top", () => {
    expect(problemsOf(svg)).toEqual([]);
    const [x1, y1, x2, y2] = dataEnds(svg);
    expect(x1).toBeLessThan(80);
    expect(y1).toBeGreaterThan(180);
    expect(Math.hypot(x2 - x1, y2 - y1)).toBeGreaterThan(250);
    // Read off the drawing, atan2 gives the brief's angle.
    expect((Math.atan2(y1 - y2, x2 - x1) * 180) / Math.PI).toBeCloseTo(35, 1);
  });

  test("an arrow drawn at the wrong angle is caught", () => {
    const [x1, y1, x2, y2] = dataEnds(svg);
    const steeper = svg.replace(
      `x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`,
      `x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2 - 6}"`,
    );
    expect(problemsOf(steeper).join("\n")).toContain(
      "The F arrow is drawn at 35.94° above the horizontal; the brief has 35°",
    );
  });

  test("a component drawn out of proportion is caught", () => {
    const h = svg.match(/<line class="qf-line" x1="56" y1="196" x2="([\d.]+)" y2="196"/)!;
    const shorter = svg.replace(h[0], h[0].replace(`x2="${h[1]}"`, `x2="${Number(h[1]) - 20}"`));
    expect(problemsOf(shorter)).toContain(
      "The horizontal component must be drawn 0.82 of the arrow's length, along the horizontal",
    );
  });

  test("on the slope: the slope's angle and each component's length are read back", () => {
    expect(problemsOf(slopeSvg, slope)).toEqual([]);
    const arrows = [
      ...slopeSvg.matchAll(
        /<line class="qf-line" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" marker-end/g,
      ),
    ];
    const [, cx, cy, px, py] = arrows[0].map(Number);
    const [wx1, wy1, , wy2] = dataEnds(slopeSvg);
    expect([cx, cy]).toEqual([wx1, wy1]);
    // The component along the slope is W sin 30° = half the weight's length.
    expect(Math.hypot(px - cx, py - cy) / (wy2 - wy1)).toBeCloseTo(0.5, 2);
    const longer = slopeSvg.replace(
      arrows[0][0],
      arrows[0][0].replace(
        `x2="${arrows[0][3]}" y2="${arrows[0][4]}"`,
        `x2="${(px - 10 * Math.cos(Math.PI / 6)).toFixed(2)}" y2="${py + 5}"`,
      ),
    );
    expect(problemsOf(longer, slope)).toContain(
      "The component along the slope must point down it, 0.5 of the weight's length",
    );
  });

  test("component values appear nowhere: not in the drawing, not in the alt text", () => {
    // 50 cos 35° = 40.96, 50 sin 35° = 28.68; 80 sin 30° = 40, 80 cos 30° = 69.28.
    expect(textsOf(svg).join(" ") + figure.alt).not.toMatch(/40\.9|41|28\.6|28\.7/);
    const s = drawWithCode(slope)!;
    expect(textsOf(s.svg).join(" ") + s.alt).not.toMatch(/\b40\b|69/);
  });
});
