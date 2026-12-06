import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { LOOPS, STAGES } from "./feedbackLoop";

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

describe("a feedback loop says only what the table of loops says", () => {
  test("the audit's wrong loops cannot be written: no brief carries words", () => {
    // "Blood glucose rises → Kidney → Glucagon → Glucose rises" and receptor "Sweat glands",
    // effector "Hypothalamus" were both accepted as free text. The old shape is refused now.
    const old = {
      kind: "feedback-loop",
      setPoint: "5 mmol/L",
      stimulus: "Blood glucose rises",
      direction: "rise",
      receptor: "Kidney",
      effector: "Glucagon → glycogen",
      response: "Glucose rises",
      outcome: "rise",
    };
    expect(problem(old)).toContain("needs loop as one of");
    // Words given beside a loop are ignored: what is drawn is the table's.
    const glucose = drawn({ kind: "feedback-loop", loop: "glucose high", detector: "Kidney" });
    expect(glucose.svg).not.toContain("Kidney");
    expect(glucose.svg).toContain(">pancreas<");
    expect(glucose.svg).toContain("insulin; liver stores");
    expect(glucose.svg).not.toContain("glucagon");
  });

  test("every loop taught draws cleanly, whichever one or two stops are hidden", () => {
    for (const loop of Object.keys(LOOPS)) {
      const hides = [{}, ...STAGES.map((s) => ({ [s]: "X" })), { detector: "X", outcome: "Y" }];
      for (const hide of hides) {
        const f = drawn({ kind: "feedback-loop", loop, hide });
        expect(problemsOf(f.svg, f.brief)).toEqual([]);
      }
    }
  });

  test("each loop's result undoes its change", () => {
    for (const l of Object.values(LOOPS)) {
      const high = l.stimulus.join(" ").includes("too high");
      expect(l.outcome[l.outcome.length - 1]).toBe(high ? "falls" : "rises");
    }
  });

  test("no box, no set point, no title: four stops, four arrows, four sets of words", () => {
    const f = drawn({ kind: "feedback-loop", loop: "temperature low", hide: {} });
    expect(f.svg).not.toMatch(/<polygon|<rect|Set point/);
    expect(f.svg.match(/<circle class="qf-dot"/g)!.length).toBe(4);
    expect(f.svg.match(/<text /g)!.length).toBe(4);
  });

  test("a hidden stop's words are nowhere in the picture or the alt text", () => {
    const f = drawn({ kind: "feedback-loop", loop: "glucose low", hide: { response: "X" } });
    expect(f.svg).not.toMatch(/glucagon|glycogen/);
    expect(f.alt).not.toMatch(/glucagon|glycogen/);
    expect(f.svg).toContain('class="qf-strong"');
  });

  test("hide names stages with letters, at most two, never the same letter twice", () => {
    const loop = { kind: "feedback-loop", loop: "water low" };
    expect(problem({ ...loop, hide: { receptor: "X" } })).toContain("has hide.receptor");
    expect(problem({ ...loop, hide: { detector: "ADH" } })).toBe(
      "needs one letter for each stop hidden",
    );
    expect(problem({ ...loop, hide: { detector: "X", response: "X" } })).toBe(
      "uses the same letter twice",
    );
    expect(problem({ ...loop, hide: { stimulus: "A", detector: "B", response: "C" } })).toBe(
      "hides more than two stops: the loop would say nothing",
    );
  });
});

describe("the check reads the loop back in ring order", () => {
  const f = drawn({ kind: "feedback-loop", loop: "glucose high", hide: {} });

  test("the detector's words swapped with the result's are caught", () => {
    const swapped = f.svg
      .replace(">pancreas<", ">T1<")
      .replace(">glucose<", ">pancreas<")
      .replace(">T1<", ">glucose<");
    expect(problemsOf(swapped, f.brief)).toContain(
      'Stop 2 clockwise from the top should have "pancreas β cells" beside it; the nearest words are "glucose β cells"',
    );
  });

  test("an arrow turned to run anticlockwise is caught", () => {
    const m = /<polyline class="qf-line" points="([^"]+)" marker-end/.exec(f.svg)!;
    const reversed = m[1].split(" ").reverse().join(" ");
    expect(problemsOf(f.svg.replace(m[1], reversed), f.brief)).toContain(
      "No arrow runs from the stimulus to the detector, the next stop clockwise",
    );
  });

  test("a stop moved away from its words is caught", () => {
    const moved = f.svg.replace(
      /(<circle class="qf-dot" cx=")([\d.]+)/,
      (_, a, x) => `${a}${Number(x) + 30}`,
    );
    expect(problemsOf(moved, f.brief).join("\n")).toContain(
      "No arrow runs from the stimulus to the detector",
    );
  });
});
