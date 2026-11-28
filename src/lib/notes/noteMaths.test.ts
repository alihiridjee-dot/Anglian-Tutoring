import { describe, expect, test } from "bun:test";
import chromatography from "../../../scripts/notes/drafts/chemistry/achem-093.json";
import {
  isRoadNote,
  validateNote,
  type ChromatogramDiagram,
  type Note,
  type TlcDiagram,
} from "./noteFormat";
import {
  noteMathsProblems,
  peakShares,
  rfOf,
  shareSum,
  tlcGeometry,
  tlcReading,
  wrongSums,
} from "./noteMaths";

const plate: TlcDiagram = {
  kind: "tlc",
  alt: "A plate",
  title: "Run the plate",
  mode: "run",
  front: 8.0,
  lanes: [
    { name: "Unknown", spots: [6.0, 2.4] },
    { name: "A", spots: [6.0] },
    { name: "B", spots: [4.0] },
    { name: "C", spots: [2.4] },
  ],
};

const gc: ChromatogramDiagram = {
  kind: "chromatogram",
  alt: "A chromatogram",
  title: "Tap a peak",
  tmax: 7,
  width: 0.15,
  peaks: [
    { name: "P", t: 2.0, area: 20 },
    { name: "Q", t: 3.5, area: 50 },
    { name: "R", t: 5.5, area: 30 },
  ],
};

/** A one-section road note holding these blocks, to check one thing at a time. */
const noteWith = (blocks: Note["sections"][number]["blocks"]): Note => ({
  ...(chromatography as unknown as Note),
  sections: [{ heading: "Test", stop: { emoji: "🧪", word: "Test" }, blocks }],
  boards: { aqa_alevel: { spec_codes: ["AQA 3.3.16"] } },
});

describe("TLC maths", () => {
  test("Rf is the spot over the front, to 2 places", () => {
    expect(rfOf(6.0, 8.0)).toBe("0.75");
    expect(rfOf(2.4, 8.0)).toBe("0.30");
  });

  test("the drawing measures back to its numbers", () => {
    const g = tlcGeometry(plate);
    expect((g.BASE - g.frontY) / g.S).toBeCloseTo(8.0, 9);
    expect((g.BASE - g.spotY(6.0)) / g.S).toBeCloseTo(6.0, 9);
    expect(g.frontY).toBeGreaterThanOrEqual(g.TOP);
  });

  test("the plate says which standards the mixture holds", () => {
    const r = tlcReading(plate);
    expect(r.found).toEqual(["A", "C"]);
    expect(r.absent).toEqual(["B"]);
    expect(r.unmatched).toBe(0);
  });

  test("a good plate passes", () => {
    expect(noteMathsProblems(noteWith([{ type: "diagram", diagram: plate }]))).toEqual([]);
  });

  test("a spot past the front, spots on top of each other, or an unmatched spot are caught", () => {
    const bad: TlcDiagram = {
      ...plate,
      lanes: [
        { name: "Unknown", spots: [7.8, 3.0, 3.5] },
        { name: "A", spots: [6.0] },
      ],
    };
    const errs = noteMathsProblems(noteWith([{ type: "diagram", diagram: bad }]));
    expect(errs.some((e) => e.includes("7.8 cm must sit 0.5 cm clear"))).toBe(true);
    expect(errs.some((e) => e.includes("under 0.8 cm apart"))).toBe(true);
    expect(errs.some((e) => e.includes("level with a standard"))).toBe(true);
  });
});

describe("chromatogram maths", () => {
  test("each peak's share comes from the areas", () => {
    expect(peakShares(gc)).toEqual([20, 50, 30]);
    expect(shareSum(gc, 1)).toBe("50 ÷ (20 + 50 + 30) × 100 = 50%");
  });

  test("a good chromatogram passes", () => {
    expect(noteMathsProblems(noteWith([{ type: "diagram", diagram: gc }]))).toEqual([]);
  });

  test("overlapping peaks and shares that don't add to 100 are caught", () => {
    const bad: ChromatogramDiagram = {
      ...gc,
      peaks: [
        { name: "P", t: 2.0, area: 1 },
        { name: "Q", t: 2.3, area: 1 },
        { name: "R", t: 5.5, area: 1 },
      ],
    };
    const errs = noteMathsProblems(noteWith([{ type: "diagram", diagram: bad }]));
    expect(errs.some((e) => e.includes("P and Q overlap"))).toBe(true);
    expect(errs.some((e) => e.includes("add up to 100"))).toBe(true);
  });
});

describe("sums in the text", () => {
  test("right sums pass, however they are rounded", () => {
    expect(wrongSums("Rf = 6.0 ÷ 8.0 = 0.75")).toEqual([]);
    expect(wrongSums("Rf = 3.6 ÷ 7.2 = 0.50")).toEqual([]);
    expect(wrongSums("8.0 ÷ 6.0 = 1.33")).toEqual([]);
    expect(wrongSums("Q is 50 ÷ (20 + 50 + 30) × 100 = 50% of it")).toEqual([]);
  });

  test("wrong sums are caught", () => {
    expect(wrongSums("Rf = 6.0 ÷ 8.0 = 0.80")).toEqual(["6.0 ÷ 8.0 = 0.80"]);
    expect(wrongSums("30 ÷ (30 + 90) × 100 = 30%")).toEqual(["30 ÷ (30 + 90) × 100 = 30%"]);
  });

  test("part of a longer sum, or an answer in standard form, is left alone", () => {
    expect(wrongSums("0.4 × 80 ÷ 0.005 = 6400")).toEqual([]);
    expect(wrongSums("5 ÷ 2 = 2.5 × 10⁻³")).toEqual([]);
  });
});

describe("the chromatography road note", () => {
  const note = chromatography as unknown as Note;

  test("is a road note that passes every check", () => {
    expect(isRoadNote(note)).toBe(true);
    expect(validateNote(note)).toEqual([]);
    expect(noteMathsProblems(note)).toEqual([]);
  });

  test("a road note with a section that isn't a stop is refused", () => {
    const broken: Note = {
      ...note,
      sections: [...note.sections, { heading: "Loose", blocks: note.sections[0].blocks }],
    };
    expect(validateNote(broken)).toContain(
      "sections[5]: on a road note every section needs a stop",
    );
  });

  test("a stop's words are kept short", () => {
    const wordy: Note = {
      ...note,
      sections: [
        { ...note.sections[0], stop: { emoji: "🧭", word: "far too many words for a stop" } },
        ...note.sections.slice(1),
      ],
    };
    expect(validateNote(wordy).some((e) => e.includes("is over 4 words"))).toBe(true);
  });
});
