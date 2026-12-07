import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { hessDeltaH, readSide } from "./enthalpyCycle";

const caco3 = {
  kind: "enthalpy-cycle",
  cycle: "formation",
  reactants: "CaCO₃(s)",
  products: "CaO(s) + CO₂(g)",
  bottom: "Ca(s) + C(s) + 1.5O₂(g)",
  main: "x",
  left: -1207,
  right: -1029,
};
const ethene = {
  kind: "enthalpy-cycle",
  cycle: "combustion",
  reactants: "C₂H₄(g) + H₂(g)",
  products: "C₂H₆(g)",
  bottom: "2CO₂(g) + 3H₂O(l)",
  main: -137,
  left: -1697,
  right: -1560,
};
const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const drawn = (brief: object) => {
  const read = readBrief(brief);
  if ("problem" in read) throw new Error(read.problem);
  return { brief: read.brief, ...drawWithCode(read.brief)! };
};

describe("the corners are chemistry that balances", () => {
  test("formulae are read with coefficients, brackets and state symbols", () => {
    expect([...readSide("2CO2(g) + 3H2O(l)")!.atoms]).toEqual([
      ["C", 2],
      ["O", 7],
      ["H", 6],
    ]);
    expect(readSide("Ca(OH)₂(aq)")!.atoms.get("H")).toBe(2);
    expect(readSide("1.5O₂(g)")!.written).toBe("1.5O₂(g)");
    for (const bad of ["CH₄", "Xq(s)", "NaCl(s) + ", "kJ", "2 moles of CO₂(g)"])
      expect(readSide(bad)).toBeNull();
  });

  test("the audit's unrelated corners are refused", () => {
    expect(problem({ ...caco3, reactants: "CH₄(g)", products: "NaCl(s)", bottom: "Fe(s)" })).toBe(
      "does not balance in C, H, Na, Cl",
    );
    expect(problem({ ...caco3, bottom: "Ca(s) + C(s) + O₂(g)" })).toBe(
      "has elements that do not balance the reactants in O",
    );
    expect(problem({ ...caco3, bottom: "Ca(s) + C(s) + 3O(g)" })).toBe(
      "needs the elements at the bottom in their standard states, such as O₂(g) and C(s)",
    );
    expect(problem({ ...ethene, bottom: "2CO₂(g) + 2H₂O(l)" })).toBe(
      "has combustion products that do not balance in H",
    );
    expect(problem({ ...ethene, bottom: "2CO(g) + 3H₂O(l)" })).toBe(
      "needs the combustion products at the bottom: CO₂(g), H₂O(l), SO₂(g) or N₂(g)",
    );
  });
});

describe("the values are numbers or letters, and obey Hess's law", () => {
  test("a free label is refused, so +178 cannot be written as −178 kJ", () => {
    expect(problem({ ...caco3, main: "−178 kJ" })).toStartWith("needs main, left and right");
    expect(problem({ ...caco3, main: -178 })).toBe(
      "breaks Hess's law: the side arrows give +178 kJ mol⁻¹, not −178",
    );
    expect(problem({ ...caco3, main: 178 })).toBeNull();
  });

  test("no half-unit tolerance: −137.5 is not −137", () => {
    expect(problem({ ...ethene, left: -1697.5 })).toBe(
      "breaks Hess's law: the side arrows give −137.5 kJ mol⁻¹, not −137",
    );
    expect(problem(ethene)).toBeNull();
  });

  test("the arrows' directions come from the kind of cycle, not the writer", () => {
    expect(hessDeltaH("formation", -1207, -1029)).toBe(178);
    expect(hessDeltaH("combustion", -1697, -1560)).toBe(-137);
    const { svg } = drawn(ethene);
    // Combustion: both side arrows start at the top and point down to the oxides.
    const sides = [
      ...svg.matchAll(/<line class="qf-line" x1="[\d.]+" y1="([\d.]+)" x2="[\d.]+" y2="([\d.]+)"/g),
    ]
      .map((m) => [Number(m[1]), Number(m[2])])
      .filter(([a, b]) => a !== b);
    expect(sides.length).toBe(2);
    for (const [from, to] of sides) expect(to).toBeGreaterThan(from);
    expect(drawn(caco3).svg).toMatch(/y1="198" x2="[\d.]+" y2="76"/);
  });

  test("a value asked for is a bold letter and appears nowhere", () => {
    const { svg, alt } = drawn(caco3);
    expect(svg).toContain('class="qf-strong" x="152.96" y="40" text-anchor="middle">x<');
    for (const s of [svg, alt]) expect(s).not.toContain("178");
  });

  test("a value that would not print exactly is refused", () => {
    expect(problem({ ...caco3, left: -1207.125 })).toStartWith("needs main, left and right");
    expect(problem({ ...caco3, left: 0 })).toStartWith("needs main, left and right");
  });
});

describe("the check reads the cycle back off the drawing", () => {
  const { svg, brief } = drawn(ethene);
  const problemsOf = (s: string) => checkFigure(s, brief).problems;

  test("the drawing passes", () => expect(problemsOf(svg)).toEqual([]));

  test("a side arrow turned round", () => {
    const m = svg.match(/<line class="qf-line" x1="([\d.]+)" y1="76" x2="([\d.]+)" y2="198"/)!;
    const turned = svg.replace(
      m[0],
      `<line class="qf-line" x1="${m[2]}" y1="198" x2="${m[1]}" y2="76"`,
    );
    const out = problemsOf(turned).join("\n");
    expect(out).toContain(
      "The left arrow points up; in a combustion cycle it points down to the combustion products",
    );
    expect(out).toContain("The arrows as drawn give");
  });

  test("a value rewritten so the cycle no longer adds up", () => {
    expect(problemsOf(svg.replace(">−1697<", ">−1600<"))).toContain(
      "The arrows as drawn give −40 kJ mol⁻¹ for the reaction; it is marked −137 kJ mol⁻¹",
    );
  });

  test("a caption added", () => {
    expect(
      problemsOf(
        svg.replace(
          "</svg>",
          '<text class="qf-text" x="180" y="150" text-anchor="middle">ΔH = −137</text></svg>',
        ),
      ).join("\n"),
    ).toContain('Text "ΔH = −137" is not part of the enthalpy cycle');
  });
});
