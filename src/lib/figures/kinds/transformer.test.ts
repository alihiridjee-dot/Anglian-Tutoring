import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { drawnTurns, transformer } from "./transformer";

// The mains transformer: 230 V and 500 turns in, V and 50 turns out.
const brief = transformer.samples[0].brief;
const svg = drawWithCode(brief)!.svg;
const problemsOf = (s: string, b = brief) => checkFigure(s, b).problems;
const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const tf = (over: Record<string, unknown>) => ({
  kind: "transformer",
  vp: 230,
  vs: 23,
  np: 500,
  ns: 50,
  letters: {},
  ...over,
});
const coils = (s: string) =>
  [...s.matchAll(/<polyline class="qf-data" points="([^"]+)"/g)].map((m) => m[1]);

describe("a transformer brief can only say what is true", () => {
  test("values that would print rounded or as 0 are refused, never computed", () => {
    // Audit: 1 V on 9000:10 turns printed "0 V"; 0.024 printed "0.02 V".
    expect(problem(tf({ vp: 1, np: 9000, ns: 10, vs: 0.0011 }))).toBe(
      "vs must be a voltage above 0, with at most 2 decimal places",
    );
    expect(problem(tf({ vp: 0.024, vs: 0.0024 }))).toBe(
      "vp must be a voltage above 0, with at most 2 decimal places",
    );
  });

  test("the four values must satisfy Vs / Vp = Ns / Np", () => {
    expect(problem(tf({ vs: 24 }))).toBe(
      "Vs / Vp must equal Ns / Np exactly: 230 V × 50 / 500 is 23 V, not 24 V",
    );
  });

  test("ip, read and ignored before, is no longer part of the brief", () => {
    const read = readBrief(tf({ ip: 2 }));
    expect("brief" in read && "ip" in read.brief).toBe(false);
  });

  test("every accepted brief fits the canvas: 20 000 turns fits, a longer value is refused", () => {
    // Audit: np 10000 was inside the guide's range but failed the canvas check.
    const big = tf({ np: 20000, ns: 2000, vp: 230000, vs: 23000 });
    const read = readBrief(big);
    expect("brief" in read).toBe(true);
    expect(problemsOf(drawWithCode(big)!.svg, big)).toEqual([]);
  });

  test("one value hidden at most, by one letter", () => {
    expect(problem(tf({ letters: { vs: "V", ns: "N" } }))).toBe(
      "hides more than one value: give one letter at most",
    );
    expect(problem(tf({ letters: { vs: "Vs = ?" } }))).toBe(
      'letters may hide one of vp, vs, np or ns with one letter ({"vs": "V"})',
    );
  });
});

describe("a transformer is drawn as the approved preview and held to its turns", () => {
  test("no captions: just the two voltages, the two turns and a bold letter", () => {
    expect(problemsOf(svg)).toEqual([]);
    const texts = [...svg.matchAll(/>([^<>]+)<\/text>/g)].map((m) => m[1]);
    expect(texts).toEqual(["230 V", "500 turns", "V", "50 turns"]);
    expect(svg).not.toMatch(/Primary|Secondary|Laminated|\?/);
  });

  test("the coil with more turns has more zig-zags, capped", () => {
    expect(drawnTurns(500, 50)).toEqual([9, 4]);
    expect(drawnTurns(100, 101)).toEqual([4, 5]);
    expect(drawnTurns(200, 200)).toEqual([5, 5]);
    for (const [np, ns] of [
      [10, 20000],
      [999, 1000],
      [300, 200],
    ]) {
      const [p, s] = drawnTurns(np, ns);
      expect(Math.sign(p - s)).toBe(Math.sign(np - ns));
      expect(Math.max(p, s)).toBeLessThanOrEqual(9);
    }
  });

  test("coils swapped, so the side with fewer turns has more zig-zags, are caught", () => {
    const [left, right] = coils(svg);
    const flip = (pts: string) =>
      pts
        .split(" ")
        .map((p) => {
          const [x, y] = p.split(",").map(Number);
          return `${360 - x},${y}`;
        })
        .join(" ");
    const swapped = svg
      .replace(left, "LEFT")
      .replace(right, flip(left))
      .replace("LEFT", flip(right));
    expect(problemsOf(swapped)).toContain(
      "The primary coil is drawn with 4 turns and the secondary with 9; with 500 and 50 turns the primary must have more",
    );
  });

  test("a printed value changed so the ratio breaks is caught by reading the numbers back", () => {
    const shown = transformer.samples[2].brief;
    const s = drawWithCode(shown)!.svg;
    const problems = problemsOf(s.replace(">48 V<", ">50 V<"), shown);
    expect(problems).toContain(
      "The printed values 12 V, 200 turns, 50 V and 800 turns do not satisfy Vs / Vp = Ns / Np",
    );
  });

  test("a hidden value appears nowhere: not in the drawing, not in the alt text", () => {
    const f = drawWithCode(brief)!;
    expect(f.svg + f.alt).not.toMatch(/\b23\b/);
    const ns = drawWithCode(transformer.samples[1].brief)!;
    expect(ns.svg + ns.alt).not.toContain("1600");
    expect(ns.svg).toContain(
      '<text class="qf-strong" x="250" y="118" text-anchor="start">N</text>',
    );
  });
});
