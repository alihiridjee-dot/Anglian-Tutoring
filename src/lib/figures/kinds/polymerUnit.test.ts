import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import * as polymerFile from "./polymerUnit";
import { polymerUnit } from "./polymerUnit";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const drawn = (brief: unknown) => {
  const read = readBrief(brief);
  if ("problem" in read) throw new Error(read.problem);
  return { brief: read.brief, ...drawWithCode(read.brief)! };
};
const both = { kind: "polymer-unit", groups: ["H", "H", "H", "CH₃"], show: "both" };

describe("a polymer brief can no longer carry a name or caption", () => {
  test("the audit's free captions are refused", () => {
    // Four F groups captioned "Ethene → Poly(ethene)"; propene's groups captioned "Chloroethene → PVC".
    expect(
      problem({
        kind: "polymer-unit",
        groups: ["F", "F", "F", "F"],
        show: "both",
        name: "Ethene → Poly(ethene)",
      }),
    ).toBe("has a name: the picture names nothing, so the question must");
    expect(problem({ ...both, name: "Chloroethene → PVC" })).toBe(
      "has a name: the picture names nothing, so the question must",
    );
  });

  test("with no name the brief draws and passes: no default caption is written", () => {
    const f = drawn(both);
    expect(checkFigure(f.svg, f.brief).problems).toEqual([]);
    expect(f.svg).not.toContain("Addition polymerisation");
    expect(f.svg).not.toMatch(/>[^<]*poly/i);
  });

  test("groups come from the list, and show is one of three", () => {
    expect(problem({ ...both, groups: ["H", "H", "H", "OH"] })).toBe(
      'has a group "OH" that is not one of H, F, Cl, Br, CH₃, C₂H₅, CN, C₆H₅',
    );
    expect(problem({ ...both, groups: ["H", "H", "H"] })).toBe("needs groups, four of them");
    expect(problem({ ...both, show: "polymer" })).toBe(
      'needs show "both", "monomer" or "repeat-unit"',
    );
    // Digits typed plainly are read as subscripts.
    const read = readBrief({ ...both, groups: ["H", "H", "H", "CH3"] });
    expect("brief" in read && (read.brief as unknown as { groups: string[] }).groups[3]).toBe(
      "CH₃",
    );
  });

  test("the constant valency check is gone", () => {
    expect("verifyPolymerValency" in polymerFile).toBe(false);
  });
});

describe("the samples ask what the picture does not show", () => {
  test("a question asking for the repeat unit shows only the monomer", () => {
    const sample = polymerUnit.samples.find((s) => /draw the repeat unit/i.test(s.question))!;
    const f = drawn(sample.brief);
    expect(f.svg).not.toContain("polyline"); // no brackets
    expect(f.svg).not.toContain(">n<");
    expect(f.alt).not.toMatch(/repeat unit|poly/i);
  });

  test("a question asking for the monomer shows only the repeat unit, unnamed", () => {
    const sample = polymerUnit.samples.find((s) => /name the monomer/i.test(s.question))!;
    const f = drawn(sample.brief);
    expect(f.svg).not.toMatch(/>[^<]*(propene|poly)/i);
    expect(f.alt).not.toMatch(/propene|alkene molecule/i);
    // Its one double bond is gone: the carbons are joined by one line.
    expect(f.svg.match(/y1="100" x2="\d+" y2="100"/g)!.length).toBe(3);
  });
});

describe("the check counts bonds and groups off the drawing", () => {
  const f = drawn(both);
  const problemsOf = (svg: string) => checkFigure(svg, f.brief).problems;
  const swap = (from: string, to: string) => {
    expect(f.svg).toContain(from);
    return f.svg.replace(from, to);
  };

  test("every carbon makes four bonds, counting the double bond twice and the bonds through the brackets", () => {
    const tools = checkFigure(f.svg, f.brief);
    expect(tools.problems).toEqual([]);
  });

  test("one line of the C=C taken away leaves both monomer carbons with three bonds", () => {
    const broken = swap('<line class="qf-line" x1="60" y1="104" x2="96" y2="104"/>', "");
    expect(problemsOf(broken)).toContain("The carbon at (50, 100) makes 3 bonds, not 4");
    expect(problemsOf(broken)).toContain(
      "The monomer's carbons are joined by 1 lines; a C=C double bond is 2",
    );
  });

  test("a bond through the bracket shortened away from its carbon", () => {
    const cut = swap('x1="192" y1="100" x2="226" y2="100"', 'x1="192" y1="100" x2="210" y2="100"');
    expect(problemsOf(cut)).toContain("The carbon at (236, 100) makes 3 bonds, not 4");
  });

  test("a group changed on the repeat unit no longer matches the monomer", () => {
    const changed = swap(
      'x="292" y="141.8" text-anchor="middle">CH₃',
      'x="292" y="141.8" text-anchor="middle">Cl',
    );
    expect(problemsOf(changed)).toContain(
      "The repeat unit carries H, H, H, Cl; the brief's groups are H, H, H, CH₃",
    );
  });

  test("groups swapped between top and bottom are caught", () => {
    const swapped = f.svg
      .replace('x="106" y="70.2" text-anchor="middle">H', 'x="106" y="70.2" text-anchor="middle">X')
      .replace(
        'x="106" y="141.8" text-anchor="middle">CH₃',
        'x="106" y="141.8" text-anchor="middle">H',
      )
      .replace(
        'x="106" y="70.2" text-anchor="middle">X',
        'x="106" y="70.2" text-anchor="middle">CH₃',
      );
    expect(problemsOf(swapped)).toContain(
      "The monomer carries H, H, CH₃, H; the brief's groups are H, H, H, CH₃",
    );
  });

  test("an extra carbon or a caption is refused", () => {
    expect(
      problemsOf(
        swap(
          "</svg>",
          '<text class="qf-small" x="180" y="190" text-anchor="middle">PVC</text></svg>',
        ),
      ),
    ).toContain('Text "PVC" at (180, 190) is not part of the figure');
  });
});

describe("one side alone is centred and large", () => {
  test("the monomer alone sits about the middle of the card", () => {
    const f = drawn({ ...both, show: "monomer" });
    const xs = [...f.svg.matchAll(/>C</g)].length;
    expect(xs).toBe(2);
    expect(f.svg).toContain('x="138" y="106"');
    expect(f.svg).toContain('x="222" y="106"');
    expect(checkFigure(f.svg, f.brief).problems).toEqual([]);
  });
});
