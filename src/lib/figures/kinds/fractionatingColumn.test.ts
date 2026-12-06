import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { fractionatingColumn } from "./fractionatingColumn";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const drawn = (brief: unknown) => {
  const read = readBrief(brief);
  if ("problem" in read) throw new Error(read.problem);
  return { brief: read.brief, ...drawWithCode(read.brief)! };
};
const column = {
  kind: "fractionating-column",
  fractions: ["refinery-gases", "petrol", "kerosene", "diesel-oil", "bitumen"],
  letters: {},
  show: "names",
  columnTemps: false,
};
/** The outlet labels, top to bottom, as written in the SVG. */
const labels = (svg: string) =>
  [...svg.matchAll(/x="150" y="([\d.]+)" text-anchor="start">([^<]+)</g)]
    .sort((a, b) => Number(a[1]) - Number(b[1]))
    .map((m) => m[2]);

describe("fractions come from the table, in its order", () => {
  test("bitumen listed first with refinery gases last is still drawn in the real order", () => {
    const f = drawn({
      ...column,
      fractions: ["bitumen", "diesel-oil", "kerosene", "petrol", "refinery-gases"],
    });
    expect(labels(f.svg)).toEqual([
      "refinery gases",
      "petrol",
      "kerosene",
      "diesel oil",
      "bitumen",
    ]);
  });

  test("a made-up fraction, or the old free names and boiling points, are refused", () => {
    expect(problem({ ...column, fractions: ["custard", "petrol", "kerosene", "bitumen"] })).toBe(
      'has "custard", which is not one of refinery-gases, petrol, naphtha, kerosene, diesel-oil, fuel-oil, bitumen',
    );
    expect(
      problem({
        kind: "fractionating-column",
        fractions: [
          { name: "Bitumen", bpC: 25 },
          { name: "Petrol", bpC: 70 },
          { name: "Kerosene", bpC: 180 },
          { name: "Custard", bpC: 599 },
        ],
      }),
    ).toBe(
      "needs each fraction as its key alone, one of refinery-gases, petrol, naphtha, kerosene, diesel-oil, fuel-oil, bitumen",
    );
  });

  test("4 to 6 fractions, each once; other names are read as their table key", () => {
    expect(problem({ ...column, fractions: ["petrol", "kerosene", "bitumen"] })).toBe(
      "needs 4 to 6 fractions",
    );
    expect(problem({ ...column, fractions: ["petrol", "gasoline", "kerosene", "bitumen"] })).toBe(
      "has petrol twice",
    );
    const read = readBrief({ ...column, fractions: ["LPG", "gasoline", "diesel", "bitumen"] });
    expect("brief" in read && (read.brief as { fractions: string[] }).fractions).toEqual([
      "refinery-gases",
      "petrol",
      "diesel-oil",
      "bitumen",
    ]);
  });

  test("the temperatures written are the table's", () => {
    const f = drawn({ ...column, show: "names-and-temps", columnTemps: true });
    expect(labels(f.svg)).toEqual([
      "refinery gases under 25 °C",
      "petrol 25–75 °C",
      "kerosene 150–240 °C",
      "diesel oil 240–300 °C",
      "bitumen over 350 °C",
    ]);
    expect(f.svg).toContain(">25 °C<");
    expect(f.svg).toContain(">350 °C<");
  });

  test("the answers Neon wrote beside the column are gone", () => {
    const f = drawn({ ...column, show: "names-and-temps", columnTemps: true });
    expect(f.svg).not.toMatch(/Cooler|Hotter|chains/);
    expect(f.svg).not.toContain("qf-thin"); // no trays
  });
});

describe("a fraction the question asks about is hidden behind its letter", () => {
  test("kerosene as X appears nowhere, in the SVG or the alt", () => {
    const sample = fractionatingColumn.samples[0];
    const f = drawn(sample.brief);
    expect(f.svg).not.toMatch(/kerosene|150–240/i);
    expect(f.alt).not.toMatch(/kerosene|150–240/i);
    expect(labels(f.svg)).toContain("X");
    expect(f.svg).toContain('class="qf-strong" x="150"');
  });

  test("letters must be capitals, once each, for a fraction shown", () => {
    expect(problem({ ...column, letters: { naphtha: "A" } })).toBe(
      "has a letter for naphtha, which is not shown",
    );
    expect(problem({ ...column, letters: { petrol: "A", kerosene: "A" } })).toBe(
      "uses the letter A twice",
    );
    expect(problem({ ...column, letters: { petrol: "petrol?" } })).toBe(
      "needs each letter one capital letter, such as A or X",
    );
  });
});

describe("the check reads the order down the column off the drawing", () => {
  const f = drawn(column);
  const problemsOf = (svg: string) => checkFigure(svg, f.brief).problems;

  test("the brief passes", () => expect(problemsOf(f.svg)).toEqual([]));

  test("two labels swapped puts the fractions out of order", () => {
    const swapped = f.svg
      .replace(">petrol<", ">TMP<")
      .replace(">diesel oil<", ">petrol<")
      .replace(">TMP<", ">diesel oil<");
    expect(problemsOf(swapped)).toContain(
      "The fractions read refinery-gases, diesel-oil, kerosene, petrol, bitumen down the column; the table's order is refinery-gases, petrol, naphtha, kerosene, diesel-oil, fuel-oil, bitumen",
    );
  });

  test("a fraction outside the table is named", () => {
    expect(problemsOf(f.svg.replace(">kerosene<", ">custard<"))).toContain(
      '"custard" is not a fraction in the table, written as the brief shows it',
    );
  });

  test("the column's temperatures upside down", () => {
    const g = drawn({ ...column, columnTemps: true });
    const flipped = g.svg
      .replace(">25 °C<", ">TMP<")
      .replace(">350 °C<", ">25 °C<")
      .replace(">TMP<", ">350 °C<");
    expect(checkFigure(flipped, g.brief).problems).toContain(
      "The column must read 25 °C at its top and 350 °C below it",
    );
  });
});
