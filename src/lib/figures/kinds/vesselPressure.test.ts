import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";

const base = { kind: "vessel-pressure", pArteriole: 4.6, pVenule: 1.6, pOncotic: 3.3, letters: {} };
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
const arrows = (svg: string) =>
  [
    ...svg.matchAll(
      /<line class="qf-line" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" marker-end/g,
    ),
  ].map((m) => m.slice(1).map(Number));

describe("pressures along a capillary", () => {
  const f = drawn(base);

  test("the arrow out (arteriole end) and the arrow in (venule end) point opposite ways", () => {
    const [out, into] = arrows(f.svg);
    expect(out[3]).toBeLessThan(out[1]); // up: out of the capillary
    expect(into[3]).toBeGreaterThan(into[1]); // down: into it
    expect(out[0]).toBeLessThan(into[0]);
    expect(problemsOf(f.svg, f.brief)).toEqual([]);
  });

  test("no footer giving the net pressures, and no grid", () => {
    expect(f.svg).not.toMatch(/Out|In \(|1\.3|−1\.7|qf-thin/);
    expect(f.alt).not.toMatch(/net|1\.3|1\.7/);
  });

  test("a net pressure needing 2 decimal places is drawn, not refused", () => {
    expect(problem({ ...base, pArteriole: 4.65, pVenule: 1.55, pOncotic: 3.25 })).toBeNull();
  });

  test("pressures outside a capillary's are refused, and so are values that would print rounded", () => {
    expect(problem({ ...base, pOncotic: 5.5 })).toBe(
      "needs pOncotic from 3 to 3.6 kPa, with at most 2 decimal places",
    );
    expect(problem({ ...base, pArteriole: 9 })).toContain("needs pArteriole from 4 to 6 kPa");
    expect(problem({ ...base, pVenule: 1.605 })).toContain("at most 2 decimal places");
    expect(problem({ ...base, pArteriole: 4.2 })).toBe(
      "needs pArteriole at least 1 kPa above pOncotic",
    );
  });

  test("a hidden value is shown only as its letter", () => {
    const h = drawn({ ...base, letters: { pOncotic: "P" } });
    expect(h.svg).not.toContain("3.3");
    expect(h.alt).not.toContain("3.3");
    expect(h.svg).toContain('class="qf-strong" x="42" y="99.5" text-anchor="end">P<');
  });
});

describe("the check reads the lines and arrows back off the drawing", () => {
  const f = drawn(base);

  test("Neon's mistake, both arrows pointing up, is caught", () => {
    const [, into] = arrows(f.svg);
    const was = `x1="${into[0]}" y1="${into[1]}" x2="${into[2]}" y2="${into[3]}"`;
    const up = `x1="${into[0]}" y1="${into[3]}" x2="${into[2]}" y2="${into[1]}"`;
    expect(problemsOf(f.svg.replace(was, up), f.brief)).toContain(
      "The graph needs two upright arrows pointing opposite ways",
    );
  });

  test("the oncotic line drawn higher moves the crossing, and is caught", () => {
    const moved = f.svg.replace(
      /(<line class="qf-line" x1="48" y1=")94(" x2="310" y2=")94"/,
      '$184$284"',
    );
    expect(problemsOf(moved, f.brief).join("\n")).toContain(
      "the pressures put the crossing at 43.33%",
    );
  });

  test("a value rewritten so it no longer matches its line's height is caught", () => {
    const relabelled = f.svg.replace(">4.6<", ">5.6<");
    expect(problemsOf(relabelled, f.brief)).toContain(
      "The values written (5.6, 3.3, 1.6) are not in proportion to their lines' heights above the axis",
    );
  });
});
