import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { apparatusStep, methodsFor } from "./apparatusStep";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const drawn = (brief: unknown) => {
  const read = readBrief(brief);
  if ("problem" in read) throw new Error(read.problem);
  return { brief: read.brief, ...drawWithCode(read.brief)! };
};
const gas = (g: string, method: string, more: Record<string, unknown> = {}) => ({
  kind: "apparatus-step",
  mode: "gas-collection",
  gas: g,
  method,
  flawed: false,
  letter: null,
  ...more,
});
const condenser = (setup: string, letters: unknown = null) => ({
  kind: "apparatus-step",
  mode: "condenser",
  setup,
  letters,
});

describe("each gas's Mr and solubility come from the table, not the brief", () => {
  test("the right methods for each gas", () => {
    expect(methodsFor("H₂")).toEqual(["over-water", "upward-delivery", "gas-syringe"]);
    expect(methodsFor("NH₃")).toEqual(["upward-delivery", "gas-syringe"]);
    expect(methodsFor("N₂")).toEqual(["over-water", "gas-syringe"]);
    expect(methodsFor("O₂")).toEqual(["over-water", "gas-syringe"]);
    expect(methodsFor("HCl")).toEqual(["downward-delivery", "gas-syringe"]);
    expect(methodsFor("CO₂")).toEqual(["over-water", "downward-delivery", "gas-syringe"]);
    expect(methodsFor("Cl₂")).toEqual(["downward-delivery", "gas-syringe"]);
  });

  test("the audit's wrong set-ups are refused; a typed Mr or solubility is no longer read at all", () => {
    // "CO₂" with "Mr = 2 < 29" collected by upward delivery.
    expect(problem(gas("CO₂", "upward-delivery", { mr: 2 }))).toBe(
      "cannot collect CO₂ by upward-delivery: it suits over-water, downward-delivery, gas-syringe (set flawed true only for a set-up the question says is wrong)",
    );
    // NH₃ typed as insoluble, collected over water.
    expect(problem(gas("NH₃", "over-water", { soluble: false }))).toBe(
      "cannot collect NH₃ by over-water: it suits upward-delivery, gas-syringe (set flawed true only for a set-up the question says is wrong)",
    );
    // H₂ typed as "Mr = 71 > 29", collected by downward delivery.
    expect(problem(gas("H₂", "downward-delivery", { mr: 71 }))).toBe(
      "cannot collect H₂ by downward-delivery: it suits over-water, upward-delivery, gas-syringe (set flawed true only for a set-up the question says is wrong)",
    );
    // N₂ at 28, too close to air's 29 for upward delivery.
    expect(problem(gas("N₂", "upward-delivery"))).toBe(
      "cannot collect N₂ by upward-delivery: it suits over-water, gas-syringe (set flawed true only for a set-up the question says is wrong)",
    );
    expect(problem(gas("Ar", "over-water"))).toBe(
      "needs gas one of H₂, He, CH₄, NH₃, N₂, O₂, HCl, CO₂, SO₂, Cl₂",
    );
  });

  test("a flawed set-up must really be wrong for its gas", () => {
    expect(problem(gas("NH₃", "over-water", { flawed: true }))).toBeNull();
    expect(problem(gas("O₂", "over-water", { flawed: true }))).toBe(
      "is flawed, but over-water is a right way to collect O₂",
    );
    expect(problem(gas("SO₂", "gas-syringe", { flawed: true }))).toBe(
      "is flawed, but gas-syringe is a right way to collect SO₂",
    );
  });
});

describe("the picture states no reason", () => {
  test("no Mr, method, density or solubility is written, only the gas's formula", () => {
    for (const method of ["over-water", "downward-delivery", "gas-syringe"]) {
      const f = drawn(gas("CO₂", method));
      const texts = [...f.svg.matchAll(/>([^<]+)</g)].map((m) => m[1]);
      expect(texts).toEqual(["CO₂"]);
      expect(f.alt).not.toMatch(/Mr|dense|soluble|29|44/);
    }
  });

  test("a hidden gas is a bold letter, named nowhere", () => {
    const f = drawn(apparatusStep.samples[0].brief);
    expect(f.svg).toContain('class="qf-strong"');
    expect(f.svg).toContain(">X<");
    expect(f.svg).not.toContain("H₂");
    expect(f.alt).not.toContain("H₂");
  });

  test("hidden condenser pipes carry letters and no arrowheads, so the drawing doesn't show the way the water flows", () => {
    const f = drawn(condenser("reflux", { waterIn: "A", waterOut: "B" }));
    expect(f.svg).not.toMatch(/water in|water out|marker-end/);
    expect(f.alt).not.toMatch(/lower|upper|in at|out at/);
  });
});

describe("the check reads the set-up off the drawing", () => {
  test("a gas jar turned over reads as another method", () => {
    const f = drawn(gas("CO₂", "downward-delivery"));
    const flipped = f.svg.replace(
      'points="190,64 190,184 250,184 250,64"',
      'points="190,184 190,64 250,64 250,184"',
    );
    expect(flipped).not.toBe(f.svg);
    expect(checkFigure(flipped, f.brief).problems).toContain(
      "The apparatus drawn collects the gas by upward-delivery; the brief has downward-delivery",
    );
  });

  test("the trough taken away from over-water collection", () => {
    const f = drawn(gas("O₂", "over-water"));
    const dry = f.svg
      .replace('<polyline class="qf-line" points="120,112 120,184 320,184 320,112"/>', "")
      .replace(/<line class="qf-line" x1="122" y1="128" x2="318" y2="128"\/>/, "");
    expect(dry).not.toBe(f.svg);
    expect(checkFigure(dry, f.brief).problems).toContain(
      "The apparatus drawn collects the gas by upward-delivery; the brief has over-water",
    );
  });

  test("the gas renamed at the delivery tube", () => {
    const f = drawn(gas("CO₂", "downward-delivery"));
    expect(checkFigure(f.svg.replace(">CO₂<", ">H₂<"), f.brief).problems).toContain(
      'The gas going in is named "H₂"; the brief has CO₂',
    );
  });

  test("the delivery tube stopping short of the jar's closed end", () => {
    const f = drawn(gas("CO₂", "downward-delivery"));
    const short = f.svg.replace('points="64,40 220,40 220,164"', 'points="64,40 220,40 220,90"');
    expect(checkFigure(short, f.brief).problems).toContain(
      "The delivery tube must reach to near the closed end of the gas jar",
    );
  });

  for (const setup of ["reflux", "distillation"])
    test(`${setup}: water in drawn above water out`, () => {
      const f = drawn(condenser(setup));
      expect(checkFigure(f.svg, f.brief).problems).toEqual([]);
      const swapped = f.svg
        .replace(">water in<", ">TMP<")
        .replace(">water out<", ">water in<")
        .replace(">TMP<", ">water out<");
      expect(checkFigure(swapped, f.brief).problems).toContain(
        "The water must go in at the lower end of the jacket and out at the upper end",
      );
    });

  test("hidden letters swapped put the inlet at the top", () => {
    const f = drawn(condenser("reflux", { waterIn: "A", waterOut: "B" }));
    const swapped = f.svg.replace(">A<", ">TMP<").replace(">B<", ">A<").replace(">TMP<", ">B<");
    expect(checkFigure(swapped, f.brief).problems).toContain(
      "The water must go in at the lower end of the jacket and out at the upper end",
    );
  });

  test("condenser letters are two different capitals, or none", () => {
    expect(problem(condenser("reflux", { waterIn: "A", waterOut: "A" }))).toBe(
      'needs letters null, or two different capitals as {"waterIn": "A", "waterOut": "B"}',
    );
    expect(problem(condenser("reflux", { waterIn: "A" }))).toBe(
      'needs letters null, or two different capitals as {"waterIn": "A", "waterOut": "B"}',
    );
  });
});
