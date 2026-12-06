import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import * as kindFile from "./energyLevels";
import { energyLevels } from "./energyLevels";

// Hydrogen: n = 1 at −13.6, n = 2 at −3.4, n = 3 at −1.51, n = ∞ at 0; A from 3 to 2, B from 2 to 1.
const brief = energyLevels.samples[0].brief;
const svg = drawWithCode(brief)!.svg;
const problemsOf = (s: string, b = brief) => checkFigure(s, b).problems;
const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const hydrogen = (over: Record<string, unknown>) => ({ ...brief, ...over });
const levels = (brief as unknown as { levels: Record<string, unknown>[] }).levels;
/** The y of each level line, in drawing order. */
const lineYs = (s: string) =>
  [...s.matchAll(/<line class="qf-line" x1="76" y1="([\d.]+)"/g)].map((m) => Number(m[1]));

describe("an energy-level brief can only say what is true", () => {
  test("a transition is named by a letter, never an energy", () => {
    // Audit: a 10.2 eV drop labelled "1.9 eV" was accepted.
    expect(problem(hydrogen({ transitions: [{ from: 1, to: 0, letter: "1.9 eV" }] }))).toBe(
      'each transition\'s letter must be a single letter ("A")',
    );
    expect(problem(hydrogen({ transitions: [{ from: 1, to: 0, label: "1.9 eV" }] }))).toBe(
      'each transition\'s letter must be a single letter ("A")',
    );
  });

  test("a level's name comes from the closed list, so it cannot carry an energy", () => {
    // Audit: the name "−3.4 eV" on a −13.6 eV level was accepted.
    expect(
      problem(hydrogen({ levels: [{ name: "−3.4 eV", energy: -13.6 }, ...levels.slice(1)] })),
    ).toBe('each level\'s name must be "n = 1" to "n = 6", "n = ∞" or ""');
  });

  test("energies are at most 0, rise with n, and the ground state is lowest", () => {
    // Audit: a ground state at +13.6 eV was accepted.
    expect(
      problem(hydrogen({ levels: [{ name: "n = 1", energy: 13.6 }, ...levels.slice(1)] })),
    ).toBe("each level's energy must be at most 0 eV, with at most 2 decimal places");
    expect(
      problem(
        hydrogen({
          levels: [
            { name: "n = 1", energy: -3.4 },
            { name: "n = 2", energy: -13.6 },
          ],
          transitions: [{ from: 1, to: 0, letter: "A" }],
        }),
      ),
    ).toBe("levels must be listed ground state first, each higher in energy");
    expect(
      problem(
        hydrogen({
          levels: [
            { name: "n = 2", energy: -13.6 },
            { name: "n = 1", energy: -3.4 },
          ],
          transitions: [{ from: 1, to: 0, letter: "A" }],
        }),
      ),
    ).toBe("level names must rise with energy: n = 1 lowest");
    expect(
      problem(
        hydrogen({
          levels: [
            { name: "n = 1", energy: -13.6 },
            { name: "n = ∞", energy: -1 },
          ],
          transitions: [{ from: 1, to: 0, letter: "A" }],
        }),
      ),
    ).toBe('"n = ∞" is at 0 eV');
  });

  test("an energy that would print rounded is refused", () => {
    expect(
      problem(hydrogen({ levels: [{ name: "n = 1", energy: -13.605 }, ...levels.slice(1)] })),
    ).toBe("each level's energy must be at most 0 eV, with at most 2 decimal places");
  });

  test("photonWavelengthNm, never used in a check, is gone", () => {
    expect("photonWavelengthNm" in kindFile).toBe(false);
  });
});

describe("an energy-level diagram is held to its energies", () => {
  test("the samples draw and pass", () => {
    expect(problemsOf(svg)).toEqual([]);
  });

  test("the level lines are spaced linearly in eV, the ground state lowest", () => {
    const ys = lineYs(svg);
    const es = [-13.6, -3.4, -1.51, 0];
    expect(ys[0]).toBe(Math.max(...ys));
    es.forEach((e, i) =>
      expect((ys[0] - ys[i]) / (ys[0] - ys[3])).toBeCloseTo((e - es[0]) / (es[3] - es[0]), 3),
    );
  });

  test("a level line moved off its energy is caught by measuring it", () => {
    const y = lineYs(svg)[2];
    const moved = svg
      .replace(`y1="${y}" x2="256" y2="${y}"`, `y1="${y + 8}" x2="256" y2="${y + 8}"`)
      .replace(`y2="${y}" marker-end`, `y2="${y + 8}" marker-end`);
    expect(problemsOf(moved).join("\n")).toContain("The n = 3 line is at y =");
  });

  test("an arrow turned round or ending on the wrong level is caught", () => {
    const [y1, y2, y3] = lineYs(svg);
    const a = svg.match(
      /<line class="qf-data" x1="([\d.]+)" y1="([\d.]+)" x2="[\d.]+" y2="([\d.]+)"/,
    )!;
    expect([Number(a[2]), Number(a[3])]).toEqual([y3, y2]);
    const reversed = svg.replace(
      `y1="${y3}" x2="${a[1]}" y2="${y2}"`,
      `y1="${y2}" x2="${a[1]}" y2="${y3}"`,
    );
    expect(problemsOf(reversed)).toContain(
      "Transition A must be an arrow down (emission) from the n = 3 line to the n = 2 line",
    );
    const wrongEnd = svg.replace(
      `y1="${y3}" x2="${a[1]}" y2="${y2}"`,
      `y1="${y3}" x2="${a[1]}" y2="${y1}"`,
    );
    expect(problemsOf(wrongEnd)).toContain(
      "Transition A must be an arrow down (emission) from the n = 3 line to the n = 2 line",
    );
  });

  test("letters swapped between the arrows, or an energy changed, are caught", () => {
    const swapped = svg.replace(">A<", ">Q<").replace(">B<", ">A<").replace(">Q<", ">B<");
    expect(problemsOf(swapped)).toContain("Transition A's arrow must carry the letter A beside it");
    expect(problemsOf(svg.replace(">−3.4 eV<", ">−1.9 eV<")).join("\n")).toContain(
      'The n = 2 energy, "−3.4 eV", is not written',
    );
  });

  test("a hidden energy appears nowhere: not in the drawing, not in the alt text", () => {
    const f = drawWithCode(energyLevels.samples[1].brief)!;
    expect(f.svg).toContain('<text class="qf-strong" x="266"');
    expect(f.svg + f.alt).not.toContain("2.6");
    expect(
      problem({ ...energyLevels.samples[1].brief, transitions: [{ from: 0, to: 2, letter: "E" }] }),
    ).toBe("uses a letter twice");
  });
});
