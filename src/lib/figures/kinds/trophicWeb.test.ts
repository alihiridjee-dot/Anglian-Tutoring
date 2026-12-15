import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { rowsOf, trophicWeb } from "./trophicWeb";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const drawn = (value: unknown) => {
  const read = readBrief(value);
  if ("problem" in read) throw new Error(read.problem);
  return { ...drawWithCode(read.brief)!, brief: read.brief };
};
const problemsOf = (svg: string, b: unknown) =>
  checkFigure(svg, b as Parameters<typeof checkFigure>[1]).problems;
const web = (organisms: unknown[], eaten: string[][], letters = {}) => ({
  kind: "trophic-web",
  organisms,
  eaten,
  letters,
});
const meadow = trophicWeb.samples[0].brief as ReturnType<typeof web>;

describe("an organism's row comes from what it eats", () => {
  test("a typed level cannot be given: organisms are names only", () => {
    // Neon accepted a rabbit typed level 3 that eats grass, so it sat on the predators' row.
    expect(
      problem(
        web(
          [
            { name: "grass", level: 1 },
            { name: "rabbit", level: 3 },
            { name: "fox", level: 3 },
          ],
          [
            ["grass", "rabbit"],
            ["rabbit", "fox"],
          ],
        ),
      ),
    ).toBe("needs organisms as names only: the website works out each one's row from eaten");
  });

  test("a rabbit that eats grass sits one row above it, whatever else is in the web", () => {
    const rows = rowsOf(
      ["grass", "rabbit", "fox", "owl"],
      [
        ["grass", "rabbit"],
        ["rabbit", "fox"],
        ["fox", "owl"],
        ["grass", "owl"],
      ],
    )!;
    expect([...rows]).toEqual([
      ["grass", 1],
      ["rabbit", 2],
      ["fox", 3],
      ["owl", 4],
    ]);
  });

  test("an owl in no feeding link, a loop, a crowded row or too long a chain is refused", () => {
    expect(
      problem(
        web(
          ["grass", "rabbit", "owl"],
          [
            ["grass", "rabbit"],
            ["grass", "rabbit"],
          ],
        ),
      ),
    ).toBe("has [grass, rabbit] twice");
    expect(
      problem(
        web(
          ["grass", "rabbit", "fox", "owl"],
          [
            ["grass", "rabbit"],
            ["rabbit", "fox"],
          ],
        ),
      ),
    ).toBe("has owl in no eaten pair");
    expect(
      problem(
        web(
          ["grass", "rabbit", "fox"],
          [
            ["grass", "rabbit"],
            ["rabbit", "fox"],
            ["fox", "rabbit"],
          ],
        ),
      ),
    ).toBe("has a feeding loop: an organism eats something that eats it");
    expect(
      problem(
        web(
          ["grass", "vole", "mouse", "rabbit", "slug"],
          [
            ["grass", "vole"],
            ["grass", "mouse"],
            ["grass", "rabbit"],
            ["grass", "slug"],
          ],
        ),
      ),
    ).toBe("puts more than 3 organisms on row 2");
    const chain = ["kelp", "limpet", "crab", "gull", "fox"];
    expect(
      problem(
        web(
          chain,
          chain.slice(1).map((e, i) => [chain[i], e]),
        ),
      ),
    ).toBe("needs at most 4 rows: a food chain longer than 4 links up");
  });

  test("a name may not carry a number", () => {
    expect(
      problem(
        web(
          ["grass", "2 rabbits", "fox"],
          [
            ["grass", "2 rabbits"],
            ["2 rabbits", "fox"],
          ],
        ),
      ),
    ).toBe("needs each name in plain letters, 2 to 12 of them, with no digits");
  });

  test("words only: no boxes round the names, and every arrow points up from food to eater", () => {
    const f = drawn(meadow);
    expect(f.svg).not.toMatch(/<polygon|<rect/);
    for (const m of f.svg.matchAll(/y1="([\d.]+)" x2="[\d.]+" y2="([\d.]+)" marker-end/g))
      expect(Number(m[2])).toBeLessThan(Number(m[1]));
    expect(problemsOf(f.svg, f.brief)).toEqual([]);
  });

  test("a hidden organism is only its letter, in the picture and the alt text", () => {
    const f = drawn({ ...meadow, letters: { vole: "X" } });
    expect(f.svg).not.toContain("vole");
    expect(f.alt).not.toContain("vole");
    expect(f.svg).toContain('class="qf-strong"');
    expect(problem({ ...meadow, letters: { vole: "X", fox: "Y", owl: "Z" } })).toBe(
      "hides more than two organisms",
    );
  });
});

describe("the check reads the arrows back off the drawing", () => {
  const f = drawn(meadow);

  test("two names swapped: the arrows no longer read as the brief's", () => {
    const swapped = f.svg
      .replace(">vole<", ">T<")
      .replace(">rabbit<", ">vole<")
      .replace(">T<", ">rabbit<");
    const problems = problemsOf(swapped, f.brief).join("\n");
    expect(problems).toContain("The arrows drawn read");
    expect(problems).toContain("the brief's are clover → rabbit, grass → rabbit");
  });

  test("an arrow turned to point down is caught", () => {
    const m = /x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" marker-end/.exec(f.svg)!;
    const down = `x1="${m[3]}" y1="${m[4]}" x2="${m[1]}" y2="${m[2]}" marker-end`;
    expect(problemsOf(f.svg.replace(m[0], down), f.brief).join("\n")).toContain(
      "does not run up from a lower row to a higher one",
    );
  });

  test("a name moved to another row is caught from the arrows", () => {
    const moved = f.svg.replace(
      'x="110" y="30" text-anchor="middle">owl',
      'x="40" y="108" text-anchor="middle">owl',
    );
    expect(problemsOf(moved, f.brief).join("\n")).toContain(
      "owl is drawn on row 2; the arrows put it on row 1",
    );
  });

  test("an arrow drawn across another organism's name is refused", () => {
    const across = f.svg.replace(
      "</svg>",
      '<line class="qf-line" x1="60" y1="108" x2="160" y2="104"/></svg>',
    );
    expect(problemsOf(across, f.brief).join("\n")).toContain('Text "vole" sits on a line');
  });
});
