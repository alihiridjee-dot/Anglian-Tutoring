import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { dnaProfile, STAGES } from "./cellDivision";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const drawn = (value: Record<string, unknown>) => {
  const read = readBrief(value);
  if ("problem" in read) throw new Error(read.problem);
  return { ...drawWithCode(read.brief)!, brief: read.brief };
};
const problemsOf = (svg: string, b: unknown) =>
  checkFigure(svg, b as Parameters<typeof checkFigure>[1]).problems;
const lineOf = (svg: string) => /<polyline class="qf-data" points="([^"]+)"/.exec(svg)![1];

describe("DNA per cell halves at the end of each division, not the start", () => {
  test("mitosis: flat at 4C through the whole of mitosis, halving where it ends", () => {
    const mitosis = STAGES.mitosis.find((s) => s.key === "mitosis")!;
    const falls = dnaProfile("mitosis").filter((p, i, a) => i && p[1] < a[i - 1][1]);
    expect(falls).toEqual([[mitosis.t1, 1]]);
    // Neon's line fell at 0.74 of a band running 0.68 to 1: inside it, near its start.
    expect(
      dnaProfile("mitosis").every(([t, m]) => t <= mitosis.t0 || t >= mitosis.t1 || m === 2),
    ).toBe(true);
  });

  test("meiosis: halving at the end of meiosis I and again at the end of meiosis II", () => {
    const [m1, m2] = ["meiosis I", "meiosis II"].map(
      (k) => STAGES.meiosis.find((s) => s.key === k)!.t1,
    );
    const falls = dnaProfile("meiosis").filter((p, i, a) => i && p[1] < a[i - 1][1]);
    expect(falls).toEqual([
      [m1, 1],
      [m2, 0.5],
    ]);
  });

  test("no dashed level lines: the axis, its marks, the stage names and the line", () => {
    const f = drawn({ kind: "cell-division", mode: "meiosis", axis: "C", letters: {} });
    expect(f.svg).not.toContain("<path");
    expect(f.svg).not.toContain("qf-thin");
    const texts = [...f.svg.matchAll(/>([^<>]+)<\/text>/g)].map((m) => m[1]);
    expect(texts).toEqual([
      "DNA per cell",
      "C",
      "2C",
      "4C",
      "G₁",
      "S",
      "G₂",
      "meiosis I",
      "meiosis II",
    ]);
  });

  test("numbers on the DNA axis print exactly, or the brief is refused", () => {
    const numbers = { kind: "cell-division", mode: "meiosis", axis: "numbers", letters: {} };
    expect(problem({ ...numbers, baseline: 6 })).toBeNull();
    expect(problem({ ...numbers, baseline: 0.05 })).toBe(
      "needs a baseline whose double and half have at most 2 decimal places",
    );
    expect(problem({ ...numbers, baseline: 0 })).toBe(
      "needs a baseline above 0 and at most 100 when the axis shows numbers",
    );
    expect(problem({ ...numbers, axis: "C", baseline: 6 })).toBe(
      'has a baseline, but the axis is "C": leave baseline out',
    );
    const f = drawn({ ...numbers, baseline: 24.5 });
    expect(f.svg).toContain(">12.25<");
    expect(f.svg).toContain(">49<");
  });

  test("a hidden stage name is nowhere in the picture or the alt text", () => {
    const f = drawn({
      kind: "cell-division",
      mode: "mitosis",
      axis: "C",
      letters: { mitosis: "X" },
    });
    expect(f.svg).not.toContain("mitosis");
    expect(f.alt).not.toContain("mitosis");
    expect(f.svg).toContain('class="qf-strong" x="257.62" y="190" text-anchor="middle">X<');
    // Both G₁ bands of the mitosis graph are one stage: hiding it hides both.
    const g1 = drawn({ kind: "cell-division", mode: "mitosis", axis: "C", letters: { G1: "P" } });
    expect(g1.svg).not.toContain("G₁");
    expect(g1.svg.match(/>P</g)!.length).toBe(2);
  });

  test("letters only for the mode's stages", () => {
    const b = { kind: "cell-division", mode: "mitosis", axis: "C" };
    expect(problem({ ...b, letters: { "meiosis I": "X" } })).toContain(
      "has a letter for meiosis I",
    );
    expect(problem({ ...b, letters: { G2: "S" } })).toBe(
      "needs one letter (not S or C) for each stage name hidden",
    );
  });
});

describe("the check reads the line back off the axes", () => {
  const f = drawn({
    kind: "cell-division",
    mode: "mitosis",
    axis: "numbers",
    baseline: 12,
    letters: {},
  });
  const line = lineOf(f.svg);
  const pts = line.split(" ").map((p) => p.split(",").map(Number));

  test("the clean graph passes", () => {
    expect(problemsOf(f.svg, f.brief)).toEqual([]);
  });

  test("Neon's mistake, the fall at the start of mitosis, is caught off the drawing", () => {
    // Mitosis starts at x 212.92: Neon's line fell 20 units into it.
    const early = [pts[0], pts[1], pts[2], [232.92, pts[2][1]], [232.92, pts[0][1]], pts[5]]
      .map((p) => p.join(","))
      .join(" ");
    expect(problemsOf(f.svg.replace(line, early), f.brief)).toContain(
      "The DNA falls at x 232.92, which is not the end of a division (it halves when the cell divides)",
    );
  });

  test("a peak that is not twice the start is caught", () => {
    const low = line.replaceAll(`,${pts[2][1]}`, `,${pts[2][1] + 10}`);
    const problems = problemsOf(f.svg.replace(line, low), f.brief);
    expect(problems.join("\n")).toContain("is not twice its start");
  });

  test("an axis number changed, so the line no longer reads as the baseline", () => {
    const relabelled = f.svg.replace(">12<", ">10<");
    expect(problemsOf(relabelled, f.brief).join("\n")).toContain(
      'The DNA axis mark "10" is not where an even scale through the other marks puts it',
    );
  });

  test("a stage tick moved so the fall no longer sits at the end of mitosis", () => {
    const tick = pts[3][0];
    const moved = f.svg
      .replace(`x1="${pts[4][0]}" y1="170"`, `x1="${pts[4][0] - 30}" y1="170"`)
      .replace(`x2="${pts[4][0]}" y2="175"`, `x2="${pts[4][0] - 30}" y2="175"`);
    void tick;
    expect(problemsOf(moved, f.brief).join("\n")).toContain("which is not the end of a division");
  });
});
