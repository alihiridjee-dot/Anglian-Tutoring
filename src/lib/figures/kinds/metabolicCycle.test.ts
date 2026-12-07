import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import * as cycle from "./metabolicCycle";

const brief = (pathway: string, names = {}, carbons = {}) => ({
  kind: "metabolic-cycle",
  pathway,
  hide: { names, carbons },
});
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

describe("a metabolic cycle states only the table's carbon", () => {
  const calvin = drawn(brief("calvin"));
  const krebs = drawn(brief("krebs"));

  test("the Calvin cycle is the approved look: three stops, CO₂ in, glucose out, nothing else", () => {
    const texts = [...calvin.svg.matchAll(/>([^<>]+)<\/text>/g)].map((m) => m[1]);
    expect(texts.sort()).toEqual(
      ["5C", "RuBP", "3C", "GP", "3C", "TP", "CO₂ (1C)", "glucose"].sort(),
    );
    for (const gone of ["Calvin", "RuBisCO", "ATP", "NADPH", "regen", "1/6", "→"])
      expect(calvin.svg).not.toContain(gone);
    expect(problemsOf(calvin.svg, calvin.brief)).toEqual([]);
  });

  test("the Krebs cycle: four stops, acetyl CoA in, CO₂ out at the two steps that lose it", () => {
    const texts = [...krebs.svg.matchAll(/>([^<>]+)<\/text>/g)].map((m) => m[1]);
    expect(texts.sort()).toEqual(
      [
        "4C",
        "oxaloacetate",
        "6C",
        "citrate",
        "5C",
        "4C",
        "acetyl CoA (2C)",
        "CO₂ (1C)",
        "CO₂ (1C)",
      ].sort(),
    );
    expect(krebs.svg).not.toContain("acid");
    expect(problemsOf(krebs.svg, krebs.brief)).toEqual([]);
  });

  test("the constant-against-constant carbon check is gone", () => {
    expect("verifyCarbonBalance" in cycle).toBe(false);
  });

  test("a hidden number is printed nowhere, not in a name and not in the alt text", () => {
    // The old hideCounts still printed "5C acid" and "+ CO₂ (1C)"; now the number itself is the only place it could be.
    const five = drawn(brief("krebs", {}, { "5C compound": "X" }));
    expect(five.svg).not.toMatch(/5C/);
    expect(five.alt).not.toMatch(/5C/);
    expect(five.svg).toContain('class="qf-strong" x="140" y="161.5" text-anchor="middle">X<');
    const name = drawn(brief("calvin", { GP: "Y" }, { RuBP: "Z" }));
    expect(name.svg).not.toMatch(/>GP<|5C/);
    expect(name.alt).not.toMatch(/GP|5C/);
  });

  test("an old hideCounts brief cannot hide anything: the field means nothing now", () => {
    const old = drawn({ kind: "metabolic-cycle", pathway: "calvin", hideCounts: true });
    expect(old.svg).toContain(">5C<");
  });

  test("hide names only stops of the cycle, with distinct letters that are not C", () => {
    expect(problem(brief("calvin", { glucose: "X" }))).toContain("not a stop of the calvin cycle");
    expect(problem(brief("krebs", { "5C compound": "X" }))).toBe(
      "hides the name of the 5C compound, which has no name drawn",
    );
    expect(problem(brief("calvin", {}, { GP: "C" }))).toBe(
      "needs one letter (not C) for each name or number hidden",
    );
    expect(problem(brief("calvin", { GP: "X" }, { TP: "X" }))).toBe("uses the same letter twice");
    expect(problem(brief("photosynthesis"))).toBe('needs pathway "calvin" or "krebs"');
  });
});

describe("the check reads the carbon back off the drawing", () => {
  const krebs = drawn(brief("krebs"));
  const calvin = drawn(brief("calvin"));

  test("a carbon number changed in a stop is caught, and the sum no longer adds up", () => {
    const wrong = krebs.svg.replace(">6C<", ">7C<");
    const problems = problemsOf(wrong, krebs.brief);
    expect(problems).toContain(
      'Stop 2 round the cycle (the citrate) should hold "6C"; it holds "7C"',
    );
  });

  test("a wrong carbon count on an arrow in breaks the step's arithmetic", () => {
    const wrong = calvin.svg.replace("CO₂ (1C)", "CO₂ (2C)");
    expect(problemsOf(wrong, calvin.brief)).toContain(
      'No arrow into the step from the RuBP to the GP is labelled "CO₂ (1C)"',
    );
    expect(problemsOf(wrong, calvin.brief)).toContain(
      "The carbon written does not add up at the step from the RuBP: 21 carbons in, 18 out",
    );
  });

  test("a ring arrow turned round is caught", () => {
    const m = /<polyline class="qf-line" points="([^"]+)" marker-end/.exec(calvin.svg)!;
    const reversed = m[1].split(" ").reverse().join(" ");
    const problems = problemsOf(calvin.svg.replace(m[1], reversed), calvin.brief);
    expect(problems).toContain("No arrow runs from the RuBP to the GP, the next stop clockwise");
  });

  test("two stops' numbers swapped round the ring", () => {
    const swapped = krebs.svg.replace(">6C<", ">T<").replace(">5C<", ">6C<").replace(">T<", ">5C<");
    expect(problemsOf(swapped, krebs.brief)).toContain(
      'Stop 3 round the cycle (the 5C compound) should hold "5C"; it holds "6C"',
    );
  });
});
