import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { DECAY, NUCLIDES, decayChain, nuclearDecay } from "./nuclearDecay";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const brief = (b: Record<string, unknown>) => ({
  kind: "nuclear-decay",
  letters: {},
  decayLetters: {},
  ...b,
});
const drawn = (b: Record<string, unknown>) => {
  const read = readBrief(brief(b));
  if ("problem" in read) throw new Error(read.problem);
  return { brief: read.brief, ...drawWithCode(read.brief)! };
};
const texts = (svg: string) => [...svg.matchAll(/>([^<>]+)<\/text>/g)].map((m) => m[1]);

describe("a decay chain follows the real nuclide, never the writer", () => {
  test("the audit's wrong chains are refused or cannot be written", () => {
    // Stable iron-56 is not in the table, so it can't decay at all.
    expect(problem(brief({ start: "Fe-56", steps: 1 }))).toContain("radioactive nuclide");
    expect(problem(brief({ start: "C-156", steps: 1 }))).toContain("radioactive nuclide");
    // U-238 by beta-plus: the brief has no field for a mode, so the old form is refused outright.
    expect(
      problem({ kind: "nuclear-decay", startZ: 92, startN: 146, steps: ["beta-plus"] }),
    ).toContain("radioactive nuclide");
    // A chain past a stable daughter.
    expect(problem(brief({ start: "Co-60", steps: 2 }))).toBe("Co-60's chain ends after 1 decay");
  });

  test("the table's chains are the real ones", () => {
    expect(decayChain("U-238", 3)!.map((n) => n.name)).toEqual([
      "U-238",
      "Th-234",
      "Pa-234",
      "U-234",
    ]);
    expect(decayChain("Ra-226", 3)!.map((n) => n.name)).toEqual([
      "Ra-226",
      "Rn-222",
      "Po-218",
      "Pb-214",
    ]);
    expect(decayChain("Th-232", 3)!.map((n) => n.name)).toEqual([
      "Th-232",
      "Ra-228",
      "Ac-228",
      "Th-228",
    ]);
    expect(decayChain("Po-210", 1)!.map((n) => n.name)).toEqual(["Po-210", "Pb-206"]);
    expect(decayChain("C-14", 1)!.map((n) => n.name)).toEqual(["C-14", "N-14"]);
    expect(decayChain("F-18", 1)!.map((n) => n.name)).toEqual(["F-18", "O-18"]);
    // Every nuclide's name matches its Z (by symbol) and A, and every decay lands on a nuclide in the table.
    const SYMBOL: Record<number, string> = {
      1: "H",
      2: "He",
      5: "B",
      6: "C",
      7: "N",
      8: "O",
      9: "F",
      10: "Ne",
      11: "Na",
      19: "K",
      20: "Ca",
      27: "Co",
      28: "Ni",
      38: "Sr",
      39: "Y",
      40: "Zr",
      43: "Tc",
      44: "Ru",
      53: "I",
      54: "Xe",
      55: "Cs",
      56: "Ba",
      82: "Pb",
      83: "Bi",
      84: "Po",
      86: "Rn",
      88: "Ra",
      89: "Ac",
      90: "Th",
      91: "Pa",
      92: "U",
      93: "Np",
      94: "Pu",
      95: "Am",
    };
    for (const n of NUCLIDES) {
      expect(n.name).toBe(`${SYMBOL[n.z]}-${n.a}`);
      if (n.mode) expect(decayChain(n.name, 1)).not.toBeNull();
    }
  });

  test("every chain the table holds draws, bar a few the chart can't label clearly", () => {
    const refused: string[] = [];
    for (const n of NUCLIDES.filter((n) => n.mode))
      for (let steps = 1; steps <= 3 && decayChain(n.name, steps); steps++)
        if (problem(brief({ start: n.name, steps }))) refused.push(`${n.name} ×${steps}`);
    expect(refused.length).toBeLessThanOrEqual(3);
  });
});

describe("the chart is drawn on whole numbers and measured back", () => {
  // Three alphas: Th-230 → Ra-226 → Rn-222 → Po-218.
  const three = drawn({ start: "Th-230", steps: 3 });

  test("three alphas: every tick number is a whole number and every dot sits on a tick", () => {
    const numbers = [
      ...three.svg.matchAll(/class="qf-small" x="([^"]+)" y="[^"]+" text-anchor="middle">(\d+)</g),
    ];
    expect(numbers.map((m) => Number(m[2]))).toEqual([84, 90]);
    const ticks = [...three.svg.matchAll(/x1="([^"]+)" y1="184" x2="\1" y2="189"/g)].map((m) =>
      Number(m[1]),
    );
    const dots = [...three.svg.matchAll(/<circle class="qf-dot" cx="([^"]+)"/g)].map((m) =>
      Number(m[1]),
    );
    expect(dots).toHaveLength(4);
    for (const x of dots) expect(ticks.some((t) => Math.abs(t - x) < 0.01)).toBe(true);
    expect(checkFigure(three.svg, three.brief).problems).toEqual([]);
  });

  test("a dot moved off its nuclide is caught by reading it off the axes", () => {
    const cx = three.svg.match(/<circle class="qf-dot" cx="([^"]+)" cy="([^"]+)"/)!;
    const moved = three.svg.replace(
      cx[0],
      `<circle class="qf-dot" cx="${Number(cx[1]) + 15}" cy="${cx[2]}"`,
    );
    const problems = checkFigure(moved, three.brief).problems.join("\n");
    expect(problems).toContain("not on whole numbers");
    expect(problems).toContain("No dot reads as Th-230 (Z = 90, N = 140)");
  });

  test("a tick renumbered makes the chain read wrong", () => {
    const wrong = three.svg.replace('text-anchor="middle">84<', 'text-anchor="middle">85<');
    expect(checkFigure(wrong, three.brief).problems.join("\n")).toContain("No dot reads as");
  });

  test("symbols swapped between arrows are caught", () => {
    const u = drawn({ start: "U-238", steps: 2 });
    const swapped = u.svg.replace(">α<", ">@<").replace(">β⁻<", ">α<").replace(">@<", ">β⁻<");
    expect(checkFigure(swapped, u.brief).problems.join("\n")).toContain("sits by decay");
  });

  test("labels swapped between nuclides are caught", () => {
    const u = drawn({ start: "U-238", steps: 1 });
    const swapped = u.svg
      .replace(">U-238<", ">@<")
      .replace(">Th-234<", ">U-238<")
      .replace(">@<", ">Th-234<");
    expect(checkFigure(swapped, u.brief).problems.join("\n")).toContain(
      "The label nearest U-238's dot",
    );
  });
});

describe("what the question asks is never printed", () => {
  test("a hidden daughter and a hidden decay appear nowhere", () => {
    const f = drawn({
      start: "U-238",
      steps: 2,
      letters: { "2": "X" },
      decayLetters: { "2": "P" },
    });
    expect(f.svg).not.toContain("Pa-234");
    expect(f.alt).not.toContain("Pa-234");
    expect(texts(f.svg)).not.toContain("β⁻");
    expect(f.alt).not.toContain("β");
    expect(texts(f.svg)).toEqual(expect.arrayContaining(["X", "P", "U-238", "Th-234", "α"]));
    expect(checkFigure(f.svg, f.brief).problems).toEqual([]);
  });

  test("letters must be letters, one each, and not the axes' N or Z", () => {
    expect(problem(brief({ start: "U-238", steps: 1, letters: { "1": "Th" } }))).toBe(
      "letters needs a different capital letter for each (not N or Z)",
    );
    expect(problem(brief({ start: "U-238", steps: 1, letters: { "1": "Z" } }))).toBe(
      "letters needs a different capital letter for each (not N or Z)",
    );
    expect(problem(brief({ start: "U-238", steps: 1, letters: { "2": "X" } }))).toBe(
      'letters has a place "2" the chain doesn\'t have',
    );
    expect(
      problem(
        brief({ start: "U-238", steps: 1, letters: { "1": "X" }, decayLetters: { "1": "X" } }),
      ),
    ).toBe("decayLetters needs a different capital letter for each (not N or Z)");
  });

  test("the busiest chart keeps to few words", () => {
    const f = drawn({ start: "Th-230", steps: 3 });
    expect(texts(f.svg).length).toBeLessThanOrEqual(13);
    expect(Object.keys(DECAY)).toEqual(["alpha", "beta-minus", "beta-plus"]);
  });
});
