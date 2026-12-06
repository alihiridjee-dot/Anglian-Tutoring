import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { REGIONS, STARS, classOf, radiusOf } from "./hrDiagram";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const star = (name: string, letter: string | null = null) => ({ name, letter });
const drawn = (b: Record<string, unknown>) => {
  const read = readBrief({ kind: "hr-diagram", regions: {}, mainSequence: false, ...b });
  if ("problem" in read) throw new Error(read.problem);
  return { brief: read.brief, ...drawWithCode(read.brief)! };
};
const problemsOf = (svg: string, brief: Parameters<typeof checkFigure>[1]) =>
  checkFigure(svg, brief).problems.join("\n");

describe("stars come from the catalogue and sit where their class says", () => {
  test("every catalogue star falls in the region its real class says", () => {
    for (const [name, s] of Object.entries(STARS))
      expect([name, classOf(s.t, s.l)]).toEqual([name, s.is]);
    // The radius the class is worked from: the Sun is 1, Betelgeuse hundreds, Sirius B about 0.01.
    expect(radiusOf(5778, 1)).toBeCloseTo(1, 6);
    expect(radiusOf(STARS.Betelgeuse.t, STARS.Betelgeuse.l)).toBeGreaterThan(500);
    expect(radiusOf(STARS["Sirius B"].t, STARS["Sirius B"].l)).toBeLessThan(0.02);
  });

  test("each region's word is drawn where its own class is, read back off the drawing", () => {
    const all = drawn({
      stars: [star("Sun"), star("Rigel")],
      regions: {
        "main sequence": null,
        "red giants": null,
        supergiants: null,
        "white dwarfs": null,
      },
    });
    expect(checkFigure(all.svg, all.brief).problems).toEqual([]);
    expect(Object.keys(REGIONS)).toHaveLength(4);
    // The supergiants' word moved down among the white dwarfs is caught.
    const moved = all.svg.replace(
      'x="235" y="46" text-anchor="middle">supergiants',
      'x="150" y="215" text-anchor="middle">supergiants',
    );
    expect(problemsOf(moved, all.brief)).toContain(
      '"supergiants" sits where stars are white dwarfs, not supergiants',
    );
  });

  test("the audit's free names and values cannot be written", () => {
    // A "Red giant" at 25 000 K and 0.01 L☉: names and values are no longer the writer's.
    expect(
      problem({
        kind: "hr-diagram",
        stars: [{ name: "Red giant", tempK: 25000, lumSolar: 0.01 }, star("Sun")],
        regions: {},
      }),
    ).toContain("not in the catalogue");
    expect(problem({ kind: "hr-diagram", stars: [star("Sun")], regions: {} })).toBe(
      "needs 2 to 5 stars",
    );
    expect(
      problem({ kind: "hr-diagram", stars: [star("Sun"), star("Alpha Centauri A")], regions: {} }),
    ).toBe("Sun and Alpha Centauri A sit too close on the diagram to tell apart");
  });
});

describe("the check measures each star back off the axes", () => {
  const f = drawn({ stars: [star("Betelgeuse"), star("Sun"), star("Sirius B")] });

  test("the sample draws and passes", () => {
    expect(checkFigure(f.svg, f.brief).problems).toEqual([]);
  });

  test("a star moved 6 units is read at the wrong temperature", () => {
    const m = f.svg.match(/<circle class="qf-dot" cx="([^"]+)"/)!;
    const moved = f.svg.replace(m[0], `<circle class="qf-dot" cx="${Number(m[1]) + 6}"`);
    expect(problemsOf(moved, f.brief)).toContain("Betelgeuse reads as");
  });

  test("a tick renumbered moves every star", () => {
    const wrong = f.svg.replace(">10 000<", ">20 000<");
    expect(problemsOf(wrong, f.brief)).toContain("Sun reads as");
  });

  test("labels swapped between stars are caught", () => {
    const swapped = f.svg
      .replace(">Sun<", ">@<")
      .replace(">Sirius B<", ">Sun<")
      .replace(">@<", ">Sirius B<");
    expect(problemsOf(swapped, f.brief)).toContain("Sun reads as");
  });
});

describe("what the question asks is never printed, and the picture is plain", () => {
  test("a star or region asked about is a letter, named nowhere", () => {
    const h = drawn({
      stars: [star("Betelgeuse", "A"), star("Sun"), star("40 Eridani B", "B")],
      regions: { "white dwarfs": "P", "main sequence": null },
    });
    for (const hidden of ["Betelgeuse", "40 Eridani", "white dwarf", "supergiant"]) {
      expect(h.svg).not.toContain(hidden);
      expect(h.alt).not.toContain(hidden);
    }
    expect(checkFigure(h.svg, h.brief).problems).toEqual([]);
  });

  test("no radius lines, no (hot→cool), and the main sequence only when asked", () => {
    const plain = drawn({ stars: [star("Sun"), star("Rigel")] });
    expect(plain.svg).not.toContain("hot→cool");
    expect(plain.svg).not.toContain("qf-thin");
    const withLine = drawn({ stars: [star("Sun"), star("Rigel")], mainSequence: true });
    expect(withLine.svg.match(/qf-thin/g)).toHaveLength(1);
    expect(checkFigure(withLine.svg, withLine.brief).problems).toEqual([]);
  });

  test("letters are single capitals, one each", () => {
    expect(
      problem({ kind: "hr-diagram", stars: [star("Sun", "A"), star("Rigel", "A")], regions: {} }),
    ).toBe("needs a different capital letter for each star or region asked about");
    expect(
      problem({ kind: "hr-diagram", stars: [star("Sun", "red"), star("Rigel")], regions: {} }),
    ).toBe("needs a different capital letter for each star or region asked about");
  });
});
