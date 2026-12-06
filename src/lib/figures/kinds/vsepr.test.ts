import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { SPECIES, vsepr } from "./vsepr";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const drawn = (species: string, angle: unknown) => {
  const read = readBrief({ kind: "vsepr", species, angle });
  if ("problem" in read) throw new Error(read.problem);
  return { brief: read.brief, ...drawWithCode(read.brief)! };
};

describe("the species table is chemistry, checked by counting electrons", () => {
  // Outer electrons of each central atom, from its group.
  const VALENCE: Record<string, number> = { Be: 2, B: 3, C: 4, Si: 4, N: 5, P: 5, O: 6, S: 6 };
  for (const [name, s] of Object.entries(SPECIES))
    test(`${name}: lone pairs = (valence − charge − bonds) ÷ 2`, () => {
      const bonds = s.bondingPairs * s.order;
      expect((VALENCE[s.central] - s.charge - bonds) / 2).toBe(s.lonePairs);
      // The formula names the atoms and their number.
      const sub = "₀₁₂₃₄₅₆₇₈₉";
      const n =
        s.bondingPairs === 1 ? "" : [...String(s.bondingPairs)].map((c) => sub[+c]).join("");
      expect([`${s.central}${s.outer}${n}`, `${s.outer}${n}${s.central}`]).toContainEqual(
        name.replace("⁺", ""),
      );
      expect(name.endsWith("⁺")).toBe(s.charge === 1);
    });

  test("each shape's exam bond angle", () => {
    const angle = (k: string) => SPECIES[k].angle;
    expect(["CO₂", "BeCl₂"].map(angle)).toEqual([180, 180]);
    expect(["BF₃", "BCl₃"].map(angle)).toEqual([120, 120]);
    expect(["CH₄", "SiH₄", "CCl₄", "NH₄⁺"].map(angle)).toEqual([109.5, 109.5, 109.5, 109.5]);
    expect(["NH₃", "H₃O⁺", "H₂O", "SO₂"].map(angle)).toEqual([107, 107, 104.5, 119]);
    expect(["PCl₅", "PF₅", "SF₆"].map(angle)).toEqual([90, 90, 90]);
  });
});

describe("the audit's wrong molecules cannot be briefed", () => {
  test("atoms, pairs and charge are no longer the writer's to choose", () => {
    // Water as tetrahedral OH₄, CO₂ bent, CH₆ octahedral, made-up symbols, NH₃ with a 3− charge.
    for (const old of [
      { central: "O", outer: "H", bondingPairs: 4, lonePairs: 0, showAngle: true, showShape: true },
      { central: "C", outer: "O", bondingPairs: 2, lonePairs: 2, showAngle: true, showShape: true },
      {
        central: "Xx",
        outer: "Q",
        bondingPairs: 2,
        lonePairs: 0,
        showAngle: true,
        showShape: true,
      },
    ])
      expect(problem({ kind: "vsepr", ...old })).toStartWith("needs species");
    for (const species of ["OH₄", "CH₆", "XxQ₂", "NH₃³⁻", "PH₃", "H₂S"])
      expect(problem({ kind: "vsepr", species, angle: null })).toStartWith("needs species");
    expect(problem({ kind: "vsepr", species: "NH₃", angle: "107 degrees" })).toBe(
      'needs angle null, "value" or one letter',
    );
  });

  test("a writer may type the formula in plain digits", () => {
    expect(drawn("NH4+", null).brief as unknown).toEqual({
      kind: "vsepr",
      species: "NH₄⁺",
      angle: null,
    });
  });

  test("CO₂ and SO₂ draw their double bonds as two lines each", () => {
    for (const species of ["CO₂", "SO₂"]) {
      const { svg } = drawn(species, null);
      expect(svg.match(/<line class="qf-line"/g)!.length).toBe(4);
    }
  });

  test("no shape name, caption or corner number is written", () => {
    for (const species of Object.keys(SPECIES)) {
      const { svg } = drawn(species, "value");
      const texts = [...svg.matchAll(/>([^<]+)<\/text>/g)].map((m) => m[1]);
      const s = SPECIES[species];
      expect(texts.sort()).toEqual(
        [
          s.central,
          ...Array(s.bondingPairs).fill(s.outer),
          `${s.angle}°`,
          ...(s.charge ? ["+"] : []),
        ].sort(),
      );
    }
  });
});

describe("the angle is honest and hidden when asked", () => {
  test("the arc spans the angle written on it, between two bonds in the plane", () => {
    for (const species of Object.keys(SPECIES)) {
      const { svg } = drawn(species, "value");
      const pts = svg
        .match(/<polyline class="qf-data" points="([^"]+)"/)![1]
        .split(" ")
        .map((p) => p.split(",").map(Number));
      // The angle the arc turns through about its own centre, from its ends and middle.
      const [a, m, b] = [pts[0], pts[8], pts[pts.length - 1]];
      const ang = (p: number[], q: number[]) => {
        const c = circleCentre(a, m, b);
        const u = [p[0] - c[0], p[1] - c[1]];
        const v = [q[0] - c[0], q[1] - c[1]];
        return (
          (Math.acos(
            (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1])),
          ) *
            180) /
          Math.PI
        );
      };
      expect(ang(a, m) + ang(m, b)).toBeCloseTo(SPECIES[species].angle, 0);
    }
  });

  test("a letter asked for is bold and its value appears nowhere", () => {
    const { svg, alt } = drawn("H₂O", "θ");
    expect(svg).toContain('class="qf-strong"');
    expect(svg).toContain(">θ</text>");
    for (const s of [svg, alt]) {
      expect(s).not.toContain("104.5");
      expect(s).not.toContain("°");
      expect(s).not.toMatch(/bent|tetrahedral|pyramidal|linear|planar/i);
    }
  });

  test("no arc, no angle", () => {
    const { svg, alt } = drawn("SF₆", null);
    expect(svg).not.toContain("qf-data");
    expect(svg + alt).not.toContain("90");
    expect(alt).not.toMatch(/octahedral/i);
  });
});

describe("the check counts the molecule back off the drawing", () => {
  const { svg, brief } = drawn("NH₃", "value");
  const problemsOf = (s: string) => checkFigure(s, brief).problems;

  test("the sample passes", () => expect(problemsOf(svg)).toEqual([]));

  test("a lone-pair dot taken away", () => {
    const tampered = svg.replace(/<circle class="qf-ink"[^>]*\/>/, "");
    expect(problemsOf(tampered)).toContain(
      "The drawing has 1 lone-pair dots; NH₃ has 1 lone pairs",
    );
  });

  test("an extra bond drawn as a line", () => {
    const tampered = svg.replace(
      "</svg>",
      '<line class="qf-line" x1="175" y1="70" x2="175" y2="20"/></svg>',
    );
    expect(problemsOf(tampered)).toContain("The drawing has 4 bonds; NH₃ has 3 bonding pairs");
  });

  test("the angle rewritten, or the arc opened wider", () => {
    expect(problemsOf(svg.replace(">107°<", ">109.5°<"))).toContain(
      'The angle is not written as "107°"',
    );
    const wide = svg.replace(/(<polyline class="qf-data" points=")[\d.]+,[\d.]+ /, "$1210,100 ");
    expect(problemsOf(wide).join("\n")).toMatch(/angle arc/);
  });

  test("a wedge turned into a hashed bond", () => {
    const tampered = svg.replace(/<polygon class="qf-ink"[^>]*\/>/, "");
    expect(problemsOf(tampered)).toContain("The drawing has 2 bonds; NH₃ has 3 bonding pairs");
  });

  test("the kind's own samples are questions the picture does not answer", () => {
    for (const s of vsepr.samples) expect(s.question.length).toBeGreaterThan(40);
  });
});

/** The centre of the circle through three points. */
function circleCentre(a: number[], b: number[], c: number[]): number[] {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  const s = (p: number[]) => p[0] ** 2 + p[1] ** 2;
  return [
    (s(a) * (b[1] - c[1]) + s(b) * (c[1] - a[1]) + s(c) * (a[1] - b[1])) / d,
    (s(a) * (c[0] - b[0]) + s(b) * (a[0] - c[0]) + s(c) * (b[0] - a[0])) / d,
  ];
}
