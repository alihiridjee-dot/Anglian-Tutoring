import { describe, expect, test } from "bun:test";
import { PLOT, plotX, plotY } from "../figure";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { GRAPH_HEIGHT } from "../figureSvg";
import { evalCurveModel, mathCurve, type MathCurveBrief } from "./mathCurve";

const time = { title: "time in s", min: 0, max: 20, step: 4 };
const pd = { title: "p.d. in V", min: 0, max: 12, step: 2 };
const energy = { title: "energy", min: 0, max: 10, step: 2 };
const share = { title: "number of molecules", min: 0, max: 0.4, step: 0.1 };
const decay = { fn: "exponential", a: 12, k: -0.25 };
const graph = (b: Record<string, unknown>) => ({ kind: "math-curve", x: time, y: pd, ...b });

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
/** A brief drawn: its SVG, its alt text, and what the checker says of a changed copy. */
const drawn = (value: unknown) => {
  const read = readBrief(value);
  if ("problem" in read) throw new Error(read.problem);
  const figure = drawWithCode(read.brief)!;
  return {
    ...figure,
    brief: read.brief as unknown as MathCurveBrief,
    problemsOf: (svg: string) => checkFigure(svg, read.brief).problems,
    swap(from: string, to: string) {
      expect(figure.svg).toContain(from);
      return figure.svg.replace(from, to);
    },
  };
};
/** The points of the nth curve drawn. */
const pointsOf = (svg: string, n = 0) =>
  [...svg.matchAll(/<polyline class="qf-data2?" points="([^"]+)"/g)][n][1]
    .split(" ")
    .map((p) => p.split(",").map(Number) as [number, number]);

describe("a curve is the equation, not a sketch of it", () => {
  test("every sample draws and passes, and each curve runs the whole x axis", () => {
    for (const sample of mathCurve.samples) {
      const figure = drawn(sample.brief);
      expect(figure.problemsOf(figure.svg)).toEqual([]);
      const pts = pointsOf(figure.svg);
      expect(pts[0][0]).toBe(PLOT.left);
      expect(pts[pts.length - 1][0]).toBe(PLOT.right);
    }
  });

  test("a wave's peaks are drawn to their full height, however many points that takes", () => {
    // Six cycles on the axis: 64 evenly spaced points would shave every peak.
    const wave = { fn: "shm", a: 4, period: 20 / 6, start: "centre-up" };
    const y = { title: "displacement in cm", min: -5, max: 5, step: 1 };
    const figure = drawn(graph({ y, curves: [{ model: wave }] }));
    const heights = pointsOf(figure.svg).map((p) => p[1]);
    expect(Math.abs(Math.min(...heights) - plotY(4, y, GRAPH_HEIGHT))).toBeLessThan(0.3);
    expect(Math.abs(Math.max(...heights) - plotY(-4, y, GRAPH_HEIGHT))).toBeLessThan(0.3);
    expect(figure.problemsOf(figure.svg)).toEqual([]);
  });

  test("a wave too fast to read, which once came out as a flat line, is refused", () => {
    const y = { title: "displacement in cm", min: -5, max: 5, step: 1 };
    expect(
      problem(graph({ y, curves: [{ model: { fn: "shm", a: 4, period: 0.3125 } }] })),
    ).toContain("half a cycle to 6 cycles");
    // The old brief gave an angular frequency and a free phase: it no longer reads.
    expect(problem(graph({ y, curves: [{ model: { fn: "shm", a: 4, omega: 20.1 } }] }))).toContain(
      "shm needs a and period",
    );
  });

  test("a curve that leaves the axes is refused, not cut off", () => {
    const low = { ...share, max: 0.2 };
    expect(
      problem(graph({ x: energy, y: low, curves: [{ model: { fn: "boltzmann", temp: 1.8 } }] })),
    ).toContain("leaves the y axis");
    expect(problem(graph({ curves: [{ model: { fn: "exponential", a: 2, k: 0.2 } }] }))).toContain(
      "leaves the y axis",
    );
    // 1/x is the one curve that may start inside the axis: where it comes down onto the plot.
    const force = { title: "force in N", min: 0, max: 100, step: 20 };
    const inverse = drawn(
      graph({ y: force, curves: [{ model: { fn: "inverse", k: 60, power: 2 } }] }),
    );
    expect(pointsOf(inverse.svg)[0][1]).toBe(PLOT.top);
    expect(inverse.problemsOf(inverse.svg)).toEqual([]);
  });

  test("a point moved off the equation, or a stretch of curve left out", () => {
    const figure = drawn(graph({ curves: [{ model: decay }] }));
    const pts = pointsOf(figure.svg);
    const [x, y] = pts[40];
    expect(figure.problemsOf(figure.swap(` ${x},${y} `, ` ${x},${y - 6} `)).join("\n")).toContain(
      "is off its equation",
    );
    const gap = pts
      .slice(60, 70)
      .map((p) => p.join(","))
      .join(" ");
    expect(figure.problemsOf(figure.swap(` ${gap} `, " ")).join("\n")).toContain("jumps between");
    const cut = pts
      .slice(0, 5)
      .map((p) => p.join(","))
      .join(" ");
    expect(figure.problemsOf(figure.swap(`${cut} `, "")).join("\n")).toContain(
      "not at the left of the axis",
    );
  });
});

describe("nothing typed on a curve can say the wrong science", () => {
  test("a typed marker at a typed x is refused: a half-life is placed by the equation", () => {
    const curves = [{ model: decay }];
    // The audit's case: "t½" written at 8 s on a decay whose half-life is 2.77 s.
    expect(problem(graph({ curves, marker: { x: 8, label: "t½" } }))).toContain("marker needs at");
    expect(problem(graph({ curves, marker: { at: 8, label: "t½" } }))).toContain("one letter");
    expect(problem(graph({ curves, marker: { at: 8, label: "half-life" } }))).toContain(
      "one letter",
    );

    const figure = drawn(graph({ curves, marker: { at: "half-life", label: "T" } }));
    const at = plotX(Math.LN2 / 0.25, time)
      .toFixed(2)
      .replace(/\.?0+$/, "");
    expect(figure.svg).toContain(`<line class="qf-line" x1="${at}" y1="40" x2="${at}" y2="224"/>`);
    expect(figure.problemsOf(figure.svg)).toEqual([]);
    // Neither the equation nor where the line stands is given away.
    expect(figure.alt).toBe(
      "A graph of p.d. in V against time in s with one curve. A vertical line is marked T.",
    );
  });

  test("a named marker moved along the axis no longer stands where its name means", () => {
    const figure = drawn(
      graph({ curves: [{ model: decay }], marker: { at: "half-life", label: "T" } }),
    );
    const at = plotX(Math.LN2 / 0.25, time)
      .toFixed(2)
      .replace(/\.?0+$/, "");
    const moved = figure.svg.replaceAll(
      `x1="${at}" y1="40" x2="${at}"`,
      'x1="176" y1="40" x2="176"',
    );
    expect(moved).not.toBe(figure.svg);
    const problems = figure.problemsOf(moved).join("\n");
    expect(problems).toContain("The marker stands at x = 8, not at the half-life");
    expect(problems).toContain("The half-life marker stands where the curve is at");
  });

  test("a named marker needs the curve that has such a point", () => {
    const rise = [{ model: { fn: "exponential", a: 1, k: 0.1 } }];
    expect(problem(graph({ curves: rise, marker: { at: "half-life", label: "T" } }))).toContain(
      "k below 0",
    );
    expect(
      problem(graph({ curves: [{ model: decay }], marker: { at: "km", label: "K" } })),
    ).toContain("michaelis-menten");
    // A half-life off the end of the axis is not drawn at its edge.
    const slow = [{ model: { fn: "exponential", a: 12, k: -0.03 } }];
    expect(problem(graph({ curves: slow, marker: { at: "half-life", label: "T" } }))).toContain(
      "must sit clearly inside the x axis",
    );
  });

  test("curves are named by letters, and T₁ is always the cooler", () => {
    const pair = (a: string, ta: number, c: string, tc: number) =>
      graph({
        x: energy,
        y: share,
        curves: [
          { name: a, model: { fn: "boltzmann", temp: ta } },
          { name: c, model: { fn: "boltzmann", temp: tc } },
        ],
      });
    // The audit's case: the colder curve labelled "500 K".
    expect(problem(pair("500 K", 1.8, "300 K", 2.8))).toContain("never a word");
    expect(problem(pair("hot", 1.8, "cold", 2.8))).toContain("never a word");
    expect(problem(pair("T₁", 2.8, "T₂", 1.8))).toContain("names the cooler curve");
    expect(problem(pair("T₂", 1.8, "T₁", 2.8))).toContain("names the cooler curve");
    expect(problem(pair("T₁", 1.8, "T₂", 2.8))).toBeNull();
    expect(problem(pair("A", 2.8, "B", 1.8))).toBeNull();
    expect(problem(pair("A", 1.8, "A", 2.8))).toContain("different names");
    // "Ea" belongs on an energy distribution, at an x the writer chooses.
    expect(problem({ ...pair("T₁", 1.8, "T₂", 2.8), marker: { at: 6.5, label: "Ea" } })).toBeNull();
    expect(
      problem(graph({ curves: [{ model: decay }], marker: { at: 8, label: "Ea" } })),
    ).toContain("on a boltzmann");
  });

  test("every energy distribution holds the same area, and saturation tops out at 100", () => {
    // The old brief could scale one distribution, or level haemoglobin off at 150 %: neither reads now.
    const area = (temp: number) => {
      let sum = 0;
      for (let i = 0; i < 40000; i++)
        sum += evalCurveModel({ fn: "boltzmann", temp }, (i + 0.5) * 0.002) * 0.002;
      return sum;
    };
    expect(area(1.8)).toBeCloseTo(1, 2);
    expect(area(2.8)).toBeCloseTo(1, 2);
    const scaled = readBrief(
      graph({ x: energy, y: share, curves: [{ model: { fn: "boltzmann", temp: 1.8, scale: 3 } }] }),
    );
    expect(
      "brief" in scaled && (scaled.brief as unknown as MathCurveBrief).curves[0].model,
    ).toEqual({
      fn: "boltzmann",
      temp: 1.8,
    });
    expect(evalCurveModel({ fn: "hill", p50: 3.6, n: 2.8 }, 1e6)).toBeCloseTo(100, 6);
  });

  test("a single curve carries no name, and a sketch carries no numbers", () => {
    const named = drawn(graph({ curves: [{ name: "V(t)", model: decay }] }));
    expect(named.svg).not.toContain("V(t)");
    const sketch = drawn(graph({ sketch: true, curves: [{ model: decay }] }));
    expect(sketch.svg).not.toContain("qf-small");
    expect(sketch.svg).not.toContain("qf-thin");
    expect(sketch.svg).toContain('viewBox="0 0 360 260"');
    expect(sketch.problemsOf(sketch.svg)).toEqual([]);
  });

  test("an axis number that would be rounded as it is written is refused", () => {
    const fine = { title: "current in A", min: 0, max: 0.02, step: 0.005 };
    expect(problem(graph({ y: fine, curves: [{ model: { fn: "linear", m: 0.001, c: 0 } }] }))).toBe(
      "y axis numbers need at most 2 decimal places",
    );
  });
});

describe("the checker reads a curve's graph back", () => {
  const figure = drawn(mathCurve.samples[1].brief);

  test("an axis number changed, so the scale reads wrong", () => {
    const changed = figure.swap(">60</text>", ">80</text>");
    expect(figure.problemsOf(changed).join("\n")).toContain("is not where the axis has that value");
  });

  test("the two letters swapped in the key", () => {
    const swapped = figure.svg.replace(">A</text>", ">#</text>").replace(">B</text>", ">A</text>");
    expect(figure.problemsOf(swapped.replace(">#</text>", ">B</text>")).join("\n")).toContain(
      "Curve A's letter is not beside a qf-data stroke",
    );
  });

  test("a title changed, a word added, or a line added", () => {
    expect(figure.problemsOf(figure.swap("saturation in %", "saturation")).join("\n")).toContain(
      'The y axis title "saturation in %" is missing or out of place',
    );
    const word = figure.swap(
      "</svg>",
      '<text class="qf-text" x="200" y="120" text-anchor="middle">fetal</text></svg>',
    );
    expect(figure.problemsOf(word).join("\n")).toContain('Text "fetal" is not part of the graph');
    const stray = figure.swap(
      "</svg>",
      '<line class="qf-line" x1="150" y1="40" x2="150" y2="224"/></svg>',
    );
    expect(figure.problemsOf(stray).join("\n")).toContain(
      "A line is drawn that is not an axis or the marker",
    );
  });

  test("the alt text names the curves and never what they are", () => {
    expect(figure.alt).toBe(
      "A graph of saturation in % against pO₂ in kPa with two curves, A and B.",
    );
  });
});
