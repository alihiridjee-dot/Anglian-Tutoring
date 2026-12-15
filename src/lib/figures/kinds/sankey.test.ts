import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { sankey } from "./sankey";

// The motor: 200 J electrical in, 140 J kinetic, 40 J thermal and 20 J sound.
const brief = sankey.samples[0].brief;
const svg = drawWithCode(brief)!.svg;
const problemsOf = (s: string, b = brief) => checkFigure(s, b).problems;
const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const band = (name: string, value: number, extra = {}) => ({ name, value, ...extra });
const motor = (over: Record<string, unknown>) => ({ ...brief, ...over });
/** Each polygon's points, in drawing order. */
const polygons = (s: string) =>
  [...s.matchAll(/<polygon class="(qf-\w+)" points="([^"]+)"/g)].map((m) => ({
    cls: m[1],
    raw: m[2],
    pts: m[2].split(" ").map((p) => p.split(",").map(Number)),
  }));

describe("a Sankey brief can only say what is true", () => {
  test("a name cannot carry a number that contradicts the bands", () => {
    // Audit: labels "Input 100 J", "Light 90 J", "Heat 10 J" over bands of 200/30/170.
    expect(
      problem({
        kind: "sankey",
        unit: "J",
        input: band("Input 100 J", 200),
        useful: band("Light 90 J", 30),
        wasted: [band("Heat 10 J", 170)],
        showValues: false,
      }),
    ).toContain("words only");
    expect(problem(motor({ useful: band("efficiency", 140) }))).toContain("words only");
    expect(problem(motor({ useful: band("seventy percent", 140) }))).toContain("words only");
  });

  test("values that would print rounded are refused", () => {
    // Audit: 0.05/0.035/0.015 kJ printed as 0.05/0.04/0.01.
    expect(
      problem({
        kind: "sankey",
        unit: "kJ",
        input: band("electrical", 0.05),
        useful: band("light", 0.035),
        wasted: [band("thermal", 0.015)],
        showValues: true,
      }),
    ).toBe("needs useful's value above 0, with at most 2 decimal places");
  });

  test('with "%" the input is 100', () => {
    expect(
      problem({
        kind: "sankey",
        unit: "%",
        input: band("electrical", 200),
        useful: band("light", 30),
        wasted: [band("thermal", 170)],
        showValues: true,
      }),
    ).toBe('with unit "%" the input must be 100');
  });

  test("outputs that do not add up to the input", () => {
    expect(problem(motor({ useful: band("kinetic", 150) }))).toContain("does not add up");
  });

  test("one hidden value at most, and only when values are written", () => {
    expect(
      problem(
        motor({
          useful: band("kinetic", 140, { letter: "P" }),
          wasted: [band("thermal", 40, { letter: "Q" }), band("sound", 20)],
        }),
      ),
    ).toBe("hides more than one value: give one letter at most");
    expect(
      problem(motor({ showValues: false, useful: band("kinetic", 140, { letter: "P" }) })),
    ).toContain("showValues false");
    expect(problem(motor({ useful: band("kinetic", 140, { letter: "Pk1" }) }))).toContain(
      "not one letter",
    );
  });
});

describe("a Sankey diagram is held to its values", () => {
  test("the samples draw and pass; no ink edge on the left, no efficiency anywhere", () => {
    expect(problemsOf(svg)).toEqual([]);
    expect(svg).not.toContain("qf-line");
    for (const s of sankey.samples) {
      const f = drawWithCode(s.brief)!;
      expect(f.svg + f.alt).not.toMatch(/%|efficien/i);
    }
  });

  test("each band's width is its share of the input", () => {
    const [useful, thermal, sound] = polygons(svg);
    const width = (pts: number[][]) => {
      const ys = pts.filter((p) => p[0] === 12).map((p) => p[1]);
      return Math.max(...ys) - Math.min(...ys);
    };
    const all = [useful, thermal, sound].flatMap((p) => p.pts.filter((q) => q[0] === 12));
    const input = Math.max(...all.map((p) => p[1])) - Math.min(...all.map((p) => p[1]));
    expect(width(useful.pts) / input).toBeCloseTo(140 / 200, 3);
    expect(width(thermal.pts) / input).toBeCloseTo(40 / 200, 3);
    expect(width(sound.pts) / input).toBeCloseTo(20 / 200, 3);
  });

  test("the two wasted bands nest: neither crosses the other (the audit's drawing bug)", () => {
    const [, thermal, sound] = polygons(svg);
    const soundRight = Math.max(...sound.pts.map((p) => p[0]));
    const thermalColumn = Math.min(...thermal.pts.filter((p) => p[0] !== 12).map((p) => p[0]));
    expect(thermalColumn).toBeGreaterThan(soundRight);
    // The old layout: the upper band turning down left of the lower one, through it.
    const [yT, h] = [thermal.pts[0][1], 20];
    const L = 20;
    const yBase = thermal.pts[2][1];
    const crossed = [
      [12, yT],
      [L + h, yT],
      [L + h, yBase],
      [L + h + 6, yBase],
      [L + h / 2, yBase + 16],
      [L - 6, yBase],
      [L, yBase],
      [L, yT + h],
      [12, yT + h],
    ]
      .map((p) => p.join(","))
      .join(" ");
    expect(problemsOf(svg.replace(thermal.raw, crossed))).toContain(
      "Two bands cross each other: each band must turn down clear of the others",
    );
  });

  test("a band drawn the wrong width is caught by measuring it", () => {
    const [useful] = polygons(svg);
    const y1 = Math.max(...useful.pts.filter((p) => p[0] === 12).map((p) => p[1]));
    const fatter = useful.raw.split(`,${y1}`).join(`,${y1 + 10}`);
    const problems = problemsOf(svg.replace(useful.raw, fatter));
    expect(problems.join("\n")).toContain("The kinetic band is 80 wide");
  });

  test("a value or name changed in the drawing is caught", () => {
    expect(problemsOf(svg.replace(">140 J<", ">150 J<")).join("\n")).toContain(
      'The useful output value, "140 J", is not written',
    );
    expect(problemsOf(svg.replace(">thermal<", ">sound<")).join("\n")).toContain(
      'The thermal name, "thermal", is not written',
    );
  });

  test("a hidden value appears nowhere: not in the drawing, not in the alt text", () => {
    const lamp = sankey.samples[1].brief;
    const f = drawWithCode(lamp)!;
    expect(f.svg).toContain('class="qf-strong"');
    expect(f.svg).toContain(">E<");
    expect(f.svg + f.alt).not.toContain("51");
    const kettle = drawWithCode(sankey.samples[2].brief)!;
    expect(kettle.svg + kettle.alt).not.toContain("1700");
  });
});
