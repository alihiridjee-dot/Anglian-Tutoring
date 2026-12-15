import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import * as eye from "./eyeOptics";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const drawn = (condition: string, corrected: boolean, letters = {}) => {
  const read = readBrief({ kind: "eye-optics", condition, corrected, letters });
  if ("problem" in read) throw new Error(read.problem);
  return { ...drawWithCode(read.brief)!, brief: read.brief };
};
const problemsOf = (svg: string, b: unknown) =>
  checkFigure(svg, b as Parameters<typeof checkFigure>[1]).problems;
const texts = (svg: string) => [...svg.matchAll(/>([^<>]+)<\/text>/g)].map((m) => m[1]);

describe("an eye names nothing but the retina", () => {
  test("no caption on any eye: the only word is retina", () => {
    for (const c of eye.CONDITIONS)
      for (const corrected of c === "normal" ? [false] : [false, true]) {
        const f = drawn(c, corrected);
        expect(texts(f.svg)).toEqual(["retina"]);
        expect(f.alt).not.toMatch(
          /myop|hyperop|short|long|front of the retina|behind|diverg|converg|focus/i,
        );
        expect(problemsOf(f.svg, f.brief)).toEqual([]);
      }
  });

  test("the retina hidden as a letter is not named in the picture or the alt text", () => {
    const f = drawn("normal", false, { retina: "X" });
    expect(f.svg).not.toContain("retina");
    expect(f.alt).not.toContain("retina");
    expect(texts(f.svg)).toEqual(["X"]);
  });

  test("the focus is traced, not set: the corrected lenses diverge for short sight, converge for long", () => {
    expect("eyeFocusX" in eye).toBe(false);
    expect(eye.spectacleFocal("short sight")).toBeLessThan(0);
    expect(eye.spectacleFocal("long sight")).toBeGreaterThan(0);
  });

  test("the brief is a closed set", () => {
    expect(problem({ kind: "eye-optics", condition: "astigmatism", corrected: false })).toBe(
      'needs condition "normal", "short sight" or "long sight"',
    );
    expect(problem({ kind: "eye-optics", condition: "normal", corrected: true })).toBe(
      "has a normal eye corrected: a normal eye needs no spectacle lens",
    );
    expect(
      problem({
        kind: "eye-optics",
        condition: "normal",
        corrected: false,
        letters: { lens: "L" },
      }),
    ).toBe("has a letter for lens; only the retina is labelled");
  });
});

describe("the check finds where the rays meet off the drawing", () => {
  test("a short-sighted eye redrawn with the rays meeting on the retina is caught", () => {
    const f = drawn("short sight", false);
    // Both rays cross at (270, 100), in front of the retina at x 300; move the crossing to the retina.
    const moved = f.svg.replaceAll("270,100", "300,100");
    expect(problemsOf(moved, f.brief).join("\n")).toContain(
      "an uncorrected short sight eye brings them in front of it",
    );
  });

  test("a long-sighted eye whose rays are made to meet on the retina is caught", () => {
    const f = drawn("long sight", false);
    const m = [...f.svg.matchAll(/<polyline class="qf-data" points="([^"]+)"/g)].map((x) => x[1]);
    let svg = f.svg;
    for (const pts of m) {
      const p = pts.split(" ");
      p[p.length - 1] = "300,100";
      svg = svg.replace(pts, p.join(" "));
    }
    expect(problemsOf(svg, f.brief).join("\n")).toContain(
      "The rays as drawn meet on the retina (at (300, 100)); an uncorrected long sight eye brings them behind it",
    );
  });

  test("the wrong spectacle lens drawn is caught from its outline", () => {
    const f = drawn("long sight", true);
    const diverging = f.svg.replace(
      'points="110,62 120,100 110,138 100,100"',
      'points="101,62 119,62 114,100 119,138 101,138 106,100"',
    );
    expect(problemsOf(diverging, f.brief)).toContain(
      "The spectacle lens is drawn diverging; long sight is corrected by a converging lens",
    );
  });

  test("an uncorrected short-sighted eye traced by code meets the rays 30 units in front of the retina", () => {
    const f = drawn("short sight", false);
    expect(f.svg).toContain("186,80 270,100");
    const n = drawn("normal", false);
    expect(n.svg).toContain("186,80 300,100");
  });
});
