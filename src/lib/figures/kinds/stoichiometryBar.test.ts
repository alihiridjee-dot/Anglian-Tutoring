import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import {
  atomsOf,
  stoichiometry,
  stoichiometryBar,
  type StoichiometryBarBrief,
} from "./stoichiometryBar";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const drawn = (brief: unknown) => {
  const read = readBrief(brief);
  if ("problem" in read) throw new Error(read.problem);
  return { brief: read.brief as unknown as StoichiometryBarBrief, ...drawWithCode(read.brief)! };
};
const brief = (
  reactants: [string, number, number][],
  products: [string, number][],
): Record<string, unknown> => ({
  kind: "stoichiometry-bar",
  reactants: reactants.map(([formula, coefficient, moles]) => ({ formula, coefficient, moles })),
  products: products.map(([formula, coefficient]) => ({ formula, coefficient })),
});
const water = brief(
  [
    ["H₂", 2, 3],
    ["O₂", 1, 2],
  ],
  [["H₂O", 2]],
);
const magnesium = brief(
  [
    ["Mg", 1, 0.15],
    ["HCl", 2, 0.25],
  ],
  [
    ["MgCl₂", 1],
    ["H₂", 1],
  ],
);

describe("formulas are read atom by atom", () => {
  test("subscripts and brackets", () => {
    expect(Object.fromEntries(atomsOf("Ca(OH)₂")!)).toEqual({ Ca: 1, O: 2, H: 2 });
    expect(Object.fromEntries(atomsOf("MgCl₂")!)).toEqual({ Mg: 1, Cl: 2 });
    expect(Object.fromEntries(atomsOf("H₂O")!)).toEqual({ H: 2, O: 1 });
    expect(Object.fromEntries(atomsOf("Al2(SO4)3")!)).toEqual({ Al: 2, S: 3, O: 12 });
  });
  test("anything else is not a formula", () => {
    for (const f of ["Xy", "H₂O+", "(OH", "H1", "", "Custard", "2H₂"])
      expect(atomsOf(f)).toBeNull();
  });
});

describe("the equation must balance", () => {
  test("the audit's unbalanced equations are refused", () => {
    expect(
      problem(
        brief(
          [
            ["H₂", 1, 1],
            ["O₂", 1, 1],
          ],
          [["H₂O", 1]],
        ),
      ),
    ).toBe("does not balance: O +1 (left less right)");
    expect(
      problem(
        brief(
          [
            ["N₂", 1, 1],
            ["H₂", 7, 1],
          ],
          [["Au", 5]],
        ),
      ),
    ).toBe("does not balance: N +2, H +14, Au -5 (left less right)");
    // The old file's own preset, "Mg + 2 HCl → MgCl₂", loses the hydrogen.
    expect(
      problem(
        brief(
          [
            ["Mg", 1, 2],
            ["HCl", 2, 3],
          ],
          [["MgCl₂", 1]],
        ),
      ),
    ).toBe("does not balance: H +2 (left less right)");
  });
  test("a real reaction with two products fits, and plain digits are read as subscripts", () => {
    expect(problem(magnesium)).toBeNull();
    const read = readBrief(
      brief(
        [
          ["Ca(OH)2", 1, 0.1],
          ["HCl", 2, 0.3],
        ],
        [
          ["CaCl2", 1],
          ["H2O", 2],
        ],
      ),
    );
    expect(
      "brief" in read && (read.brief as unknown as StoichiometryBarBrief).reactants[0].formula,
    ).toBe("Ca(OH)₂");
  });
  test("coefficients in lowest terms, formulas known and different", () => {
    expect(
      problem(
        brief(
          [
            ["H₂", 4, 1],
            ["O₂", 2, 1],
          ],
          [["H₂O", 4]],
        ),
      ),
    ).toBe("needs the coefficients in their lowest whole numbers");
    expect(
      problem(
        brief(
          [
            ["H₂", 1.5, 1],
            ["O₂", 1, 1],
          ],
          [["H₂O", 2]],
        ),
      ),
    ).toBe("needs each reactant's coefficient a whole number from 1 to 12");
    expect(
      problem(
        brief(
          [
            ["Hq", 2, 1],
            ["O₂", 1, 1],
          ],
          [["H₂O", 2]],
        ),
      ),
    ).toBe('has "Hq", which is not a formula (element symbols, counts and brackets only)');
  });
});

describe("amounts print exactly and bars are to scale", () => {
  test("0.15 and 0.25 mol print as themselves, and 0.04 mol is not 0", () => {
    const f = drawn(magnesium);
    expect(f.svg).toContain(">0.15 mol<");
    expect(f.svg).toContain(">0.25 mol<");
    expect(f.svg).not.toMatch(/exc|limit/i);
    const small = drawn(
      brief(
        [
          ["Mg", 1, 0.04],
          ["HCl", 2, 0.25],
        ],
        [
          ["MgCl₂", 1],
          ["H₂", 1],
        ],
      ),
    );
    expect(small.svg).toContain(">0.04 mol<");
    expect(
      problem(
        brief(
          [
            ["Mg", 1, 0.125],
            ["HCl", 2, 0.25],
          ],
          [
            ["MgCl₂", 1],
            ["H₂", 1],
          ],
        ),
      ),
    ).toBe("needs each reactant's moles above 0, at most 1000, with at most 2 decimal places");
    expect(
      problem(
        brief(
          [
            ["Mg", 1, 0.001],
            ["HCl", 2, 0.002],
          ],
          [
            ["MgCl₂", 1],
            ["H₂", 1],
          ],
        ),
      ),
    ).toBe("needs each reactant's moles above 0, at most 1000, with at most 2 decimal places");
  });
  test("0.5 mol beside 50 mol is too unequal to draw to scale", () => {
    expect(
      problem(
        brief(
          [
            ["Mg", 1, 0.5],
            ["HCl", 2, 50],
          ],
          [
            ["MgCl₂", 1],
            ["H₂", 1],
          ],
        ),
      ),
    ).toBe("has one amount more than 8 times the other, too unequal to draw to scale");
  });
  test("bar lengths are in the ratio of the amounts", () => {
    const f = drawn(water);
    const widths = [
      ...f.svg.matchAll(/class="qf-bar" x="[\d.]+" y="[\d.]+" width="([\d.]+)"/g),
    ].map((m) => Number(m[1]));
    expect(widths[0] / widths[1]).toBeCloseTo(3 / 2, 2);
  });
});

describe("the picture gives the data, never the answer", () => {
  test("no limiting reactant, excess, product amount or yield is written, in the SVG or the alt", () => {
    for (const s of stoichiometryBar.samples) {
      const f = drawn(s.brief);
      const texts = [...f.svg.matchAll(/>([^<]+)</g)].map((m) => m[1]).join(" | ");
      expect(texts).not.toMatch(/limit|exc|yield|%|made|left/i);
      expect(f.alt).not.toMatch(/limit|exc|yield|%|made|left over/i);
      const { excess, products } = stoichiometry(f.brief);
      for (const v of [excess?.moles, ...products.map((p) => p.moles)])
        if (v != null && !f.brief.reactants.some((r) => r.moles === v))
          expect(texts).not.toContain(`${v} mol`);
    }
  });
});

describe("the mark scheme's working, from the brief", () => {
  test("limiting reactant, excess and the most product", () => {
    expect(stoichiometry(drawn(water).brief)).toEqual({
      limiting: "H₂",
      excess: { formula: "O₂", moles: 0.5 },
      products: [{ formula: "H₂O", moles: 3 }],
    });
    expect(stoichiometry(drawn(magnesium).brief)).toEqual({
      limiting: "HCl",
      excess: { formula: "Mg", moles: 0.025 },
      products: [
        { formula: "MgCl₂", moles: 0.125 },
        { formula: "H₂", moles: 0.125 },
      ],
    });
    expect(
      stoichiometry(
        drawn(
          brief(
            [
              ["N₂", 1, 2],
              ["H₂", 3, 6],
            ],
            [["NH₃", 2]],
          ),
        ).brief,
      ),
    ).toEqual({
      limiting: null,
      excess: null,
      products: [{ formula: "NH₃", moles: 4 }],
    });
  });
});

describe("the check reads the bars back off the drawing", () => {
  const f = drawn(water);
  const problemsOf = (svg: string) => checkFigure(svg, f.brief).problems;
  const swap = (from: string, to: string, s = f.svg) => {
    expect(s).toContain(from);
    return s.replace(from, to);
  };

  test("the sample passes", () => {
    expect(problemsOf(f.svg)).toEqual([]);
  });

  test("a bar drawn too long reads the wrong amount on the scale", () => {
    const long = swap('y="98" width="170.61"', 'y="98" width="213.27"');
    expect(problemsOf(long)).toContain(
      "The O₂ bar reads 2.5 mol on the scale; the brief has 2 mol",
    );
  });

  test("an amount written wrong at a bar's end", () => {
    expect(problemsOf(swap(">2 mol<", ">2.5 mol<"))).toContain(
      'The O₂ bar is marked "2.5 mol"; the brief has 2 mol',
    );
  });

  test("the scale's numbers moved, which rescales every bar", () => {
    const stretched = swap(
      'x="303.92" y="164" text-anchor="middle">3',
      'x="260" y="164" text-anchor="middle">3',
    );
    expect(problemsOf(stretched)).toContain("The scale's number 2 is not evenly placed");
  });

  test("an equation changed so it no longer balances", () => {
    expect(problemsOf(swap(">2H₂ + O₂<", ">H₂ + O₂<"))).toContain(
      'The equation "H₂ + O₂ → 2H₂O" does not balance',
    );
  });

  test("an answer written on the picture", () => {
    expect(
      problemsOf(
        swap(
          "</svg>",
          '<text class="qf-small" x="180" y="190" text-anchor="middle">Limiting: H₂</text></svg>',
        ),
      ),
    ).toContain('Text "Limiting: H₂" at (180, 190) is not part of the figure');
  });
});
