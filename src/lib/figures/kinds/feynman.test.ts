import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { SPECS } from "./feynman";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const drawn = (b: Record<string, unknown>) => {
  const read = readBrief({ kind: "feynman", hide: null, letter: null, ...b });
  if ("problem" in read) throw new Error(read.problem);
  return { brief: read.brief, ...drawWithCode(read.brief)! };
};
const problemsOf = (svg: string, brief: Parameters<typeof checkFigure>[1]) =>
  checkFigure(svg, brief).problems.join("\n");

describe("every interaction is drawn so its vertices conserve what they must", () => {
  test("each interaction, read back off its drawing, conserves charge, baryon and lepton number", () => {
    for (const interaction of Object.keys(SPECS)) {
      const f = drawn({ interaction });
      expect(checkFigure(f.svg, f.brief).problems).toEqual([]);
    }
  });

  test("pair production, which is not a two-vertex exchange, is no longer offered", () => {
    expect(problem({ kind: "feynman", interaction: "pair-production", hide: null })).toContain(
      "needs interaction",
    );
  });

  test("every outgoing line ends higher than its vertex, every incoming one starts lower", () => {
    const f = drawn({ interaction: "beta-minus" });
    // The audit's line: from the right vertex down to (310, 128). Now both leptons leave upwards.
    expect(f.svg).not.toContain('x2="310" y2="128"');
    const lines = [
      ...f.svg.matchAll(
        /<line class="qf-line" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" marker-end/g,
      ),
    ].map((m) => m.slice(1).map(Number));
    // Arrow halves from a vertex (130,144) or (230,104) go up; those into one come up from below.
    for (const [x1, y1, , y2] of lines) {
      if ((x1 === 130 && y1 === 144) || (x1 === 230 && y1 === 104)) expect(y2).toBeLessThan(y1);
      else if (x1 !== 26) expect(y1).toBeGreaterThan(y2);
    }
  });
});

describe("the check reads the interaction off the drawing", () => {
  const f = drawn({ interaction: "beta-minus" });

  test("a lepton line turned back in time is caught", () => {
    const back = f.svg.replace(
      'x1="212" y1="69" x2="194" y2="34"',
      'x1="212" y1="69" x2="194" y2="134"',
    );
    expect(back).not.toBe(f.svg);
    expect(problemsOf(back, f.brief)).toContain("runs back in time");
  });

  test("the proton and neutron swapped breaks charge at the vertex", () => {
    const swapped = f.svg
      .replace(">n</text>", ">@</text>")
      .replace(">p</text>", ">n</text>")
      .replace(">@</text>", ">p</text>");
    expect(problemsOf(swapped, f.brief)).toContain("Charge is not conserved");
  });

  test("the antineutrino written as a neutrino breaks lepton number", () => {
    const wrong = f.svg.replace(">ν̄ₑ</text>", ">νₑ</text>");
    expect(problemsOf(wrong, f.brief)).toContain("Lepton number is not conserved");
  });

  test("the wrong boson is caught", () => {
    const wrong = f.svg.replace(">W⁻</text>", ">W⁺</text>");
    expect(problemsOf(wrong, f.brief)).toContain("must be emitted before it is absorbed");
  });
});

describe("one particle may be hidden, and is then printed nowhere", () => {
  test("a hidden exchange particle is a letter, never named in the alt text", () => {
    const h = drawn({ interaction: "beta-minus", hide: "boson", letter: "X" });
    expect(h.svg).not.toContain("W⁻");
    expect(h.alt).not.toContain("W");
    expect(h.alt).not.toContain("exchange particle");
    expect(h.svg).toContain(">X</text>");
    expect(checkFigure(h.svg, h.brief).problems).toEqual([]);
  });

  test("a hidden particle in any place", () => {
    const h = drawn({ interaction: "electron-capture", hide: "top right", letter: "Y" });
    expect(h.svg).not.toContain("νₑ");
    expect(h.alt).not.toContain("νₑ");
    expect(checkFigure(h.svg, h.brief).problems).toEqual([]);
  });

  test("the letter is one capital, not W, and the place must exist", () => {
    expect(
      problem({ kind: "feynman", interaction: "beta-minus", hide: "boson", letter: "W" }),
    ).toBe("needs a letter: one capital letter other than W");
    expect(
      problem({ kind: "feynman", interaction: "beta-minus", hide: "boson", letter: "p" }),
    ).toBe("needs a letter: one capital letter other than W");
    expect(
      problem({ kind: "feynman", interaction: "beta-minus", hide: "bottom right", letter: "X" }),
    ).toContain("needs hide");
  });
});
