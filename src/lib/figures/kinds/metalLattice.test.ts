import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { METALS } from "./metalLattice";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const drawn = (value: object) => {
  const read = readBrief(value);
  if ("problem" in read) throw new Error(read.problem);
  return { brief: read.brief, ...drawWithCode(read.brief)! };
};
const circles = (svg: string, cls: string) =>
  [...svg.matchAll(new RegExp(`<circle class="${cls}" cx="([\\d.]+)" cy="([\\d.]+)"`, "g"))].map(
    (m) => [Number(m[1]), Number(m[2])],
  );
const texts = (svg: string) => [...svg.matchAll(/>([^<]+)<\/text>/g)].map((m) => m[1]);

describe("the metal decides the charge; nothing else is written", () => {
  test("the audit's captions cannot be briefed: a metal from the table, no label", () => {
    // "Mg: 12 Mg²⁺ ions, 24 e⁻" on a charge-1 lattice, and an alloy captioned "Pure iron".
    expect(
      drawn({
        kind: "metal-lattice",
        mode: "pure",
        charge: 1,
        label: "Mg: 12 Mg²⁺ ions, 24 e⁻",
        metal: "Mg",
      }).brief as unknown,
    ).toEqual({
      kind: "metal-lattice",
      mode: "pure",
      metal: "Mg",
    });
    expect(problem({ kind: "metal-lattice", mode: "pure", charge: 2 })).toBe(
      "needs metal, one of Li, Na, K, Mg, Ca, Al",
    );
    for (const metal of ["Fe", "Cu", "Xx", ""])
      expect(problem({ kind: "metal-lattice", mode: "pure", metal })).toStartWith("needs metal");
    const alloy = drawn({ kind: "metal-lattice", mode: "alloy", label: "Pure iron: layers slide" });
    expect(alloy.brief as unknown).toEqual({ kind: "metal-lattice", mode: "alloy" });
    expect(texts(alloy.svg)).toEqual([]);
  });

  test("an empty label no longer passes read and fails the check", () => {
    const { svg, brief } = drawn({ kind: "metal-lattice", mode: "pure", metal: "Na", label: "" });
    expect(checkFigure(svg, brief).problems).toEqual([]);
  });

  for (const [metal, charge] of Object.entries(METALS))
    test(`${metal}: nine ions marked ${charge === 1 ? "+" : `${charge}+`}, ${9 * charge} electrons, each at its own place`, () => {
      const { svg, alt } = drawn({ kind: "metal-lattice", mode: "pure", metal });
      expect(texts(svg)).toEqual(Array(9).fill(charge === 1 ? "+" : `${charge}+`));
      const ions = circles(svg, "qf-box");
      const dots = circles(svg, "qf-dot");
      expect(ions.length).toBe(9);
      expect(dots.length).toBe(9 * charge);
      // The audit found 36 dots on 27 places at 3+: now every one is apart.
      for (let i = 0; i < dots.length; i++)
        for (let j = i + 1; j < dots.length; j++)
          expect(Math.hypot(dots[i][0] - dots[j][0], dots[i][1] - dots[j][1])).toBeGreaterThan(20);
      expect(alt).toContain(`${9 * charge} delocalised electrons`);
      expect(alt).not.toMatch(/Mg|magnesium|sodium|alumin/i);
    });
});

describe("the check counts ions and electrons off the drawing", () => {
  const { svg, brief } = drawn({ kind: "metal-lattice", mode: "pure", metal: "Al" });
  const problemsOf = (s: string) => checkFigure(s, brief).problems;
  const dot = svg.match(/<circle class="qf-dot"[^>]*\/>/)![0];

  test("the drawing passes", () => expect(problemsOf(svg)).toEqual([]));

  test("an electron taken away", () => {
    expect(problemsOf(svg.replace(dot, ""))).toContain(
      "The drawing has 26 electrons; 9 ions with these charges need 27",
    );
  });

  test("two electrons on one place", () => {
    const second = svg.match(/<circle class="qf-dot"[^>]*\/>/g)![1];
    const [, cx, cy] = dot.match(/cx="([\d.]+)" cy="([\d.]+)"/)!;
    const moved = second.replace(/cx="[\d.]+" cy="[\d.]+"/, `cx="${cx}" cy="${Number(cy) + 2}"`);
    expect(problemsOf(svg.replace(second, moved)).join("\n")).toContain(
      "Two electrons share the place",
    );
  });

  test("a charge rewritten", () => {
    expect(problemsOf(svg.replace(">3+<", ">2+<"))).toContain(
      "Every ion must have its charge, 3+, written inside it",
    );
  });

  test("a caption added to the alloy", () => {
    const alloy = drawn({ kind: "metal-lattice", mode: "alloy" });
    const out = checkFigure(
      alloy.svg.replace(
        "</svg>",
        '<text class="qf-text" x="180" y="210" text-anchor="middle">Pure iron</text></svg>',
      ),
      alloy.brief,
    ).problems;
    expect(out).toContain("An alloy has nothing written on it");
  });
});
