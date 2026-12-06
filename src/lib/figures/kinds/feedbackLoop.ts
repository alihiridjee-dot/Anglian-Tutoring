/**
 * Homeostasis negative-feedback control loop diagram.
 * Strictly enforces negative-feedback polarity: outcome MUST oppose stimulus
 * direction (rise -> fall, or fall -> rise) so set-point restoration is verified.
 */
import { ARROW_DEFS } from "../figure";
import { svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type FeedbackDir = "rise" | "fall";

export type FeedbackLoopBrief = {
  kind: "feedback-loop";
  setPoint: string;
  stimulus: string;
  direction: FeedbackDir;
  receptor: string;
  effector: string;
  response: string;
  outcome: FeedbackDir;
};

/** Verifies negative feedback: corrective outcome strictly opposes initial disturbance. */
export function verifyNegativeFeedback(direction: FeedbackDir, outcome: FeedbackDir): boolean {
  return direction !== outcome;
}

const H = 240;

function boxPoly(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
}

function layout(b: FeedbackLoopBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];

  // Four balanced perimeter boxes (top, right, bottom, left)
  marks.push({
    name: "stimulus box",
    tag: "polygon",
    cls: "qf-box",
    pts: boxPoly(92, 16, 268, 54),
  });
  marks.push({
    name: "receptor box",
    tag: "polygon",
    cls: "qf-box",
    pts: boxPoly(222, 96, 352, 138),
  });
  marks.push({
    name: "effector box",
    tag: "polygon",
    cls: "qf-box",
    pts: boxPoly(92, 180, 268, 218),
  });
  marks.push({
    name: "response box",
    tag: "polygon",
    cls: "qf-box",
    pts: boxPoly(8, 96, 138, 138),
  });

  // Clean L-shaped perimeter arrows connecting stages clockwise (zero crossing of boxes or centre)
  marks.push({
    name: "stimulus to receptor arrow",
    tag: "polyline",
    cls: "qf-data",
    pts: [
      [268, 35],
      [288, 35],
      [288, 94],
    ],
    head: "end",
  });
  marks.push({
    name: "receptor to effector arrow",
    tag: "polyline",
    cls: "qf-data",
    pts: [
      [288, 138],
      [288, 199],
      [270, 199],
    ],
    head: "end",
  });
  marks.push({
    name: "effector to response arrow",
    tag: "polyline",
    cls: "qf-data",
    pts: [
      [92, 199],
      [72, 199],
      [72, 140],
    ],
    head: "end",
  });
  marks.push({
    name: "response to set-point arrow",
    tag: "polyline",
    cls: "qf-data2",
    pts: [
      [72, 96],
      [72, 35],
      [90, 35],
    ],
    head: "end",
  });

  // Box labels
  words.push({ text: b.stimulus, cls: "qf-strong", x: 180, y: 40, anchor: "middle" });
  words.push({ text: b.receptor, cls: "qf-small", x: 287, y: 121, anchor: "middle" });
  words.push({ text: b.effector, cls: "qf-small", x: 180, y: 204, anchor: "middle" });
  words.push({ text: b.response, cls: "qf-strong", x: 73, y: 121, anchor: "middle" });

  // Centre set-point readout (strictly inside x=142..218, y=96..138)
  words.push({ text: "Set point", cls: "qf-small", x: 180, y: 108, anchor: "middle" });
  words.push({ text: b.setPoint, cls: "qf-strong", x: 180, y: 128, anchor: "middle" });

  return { marks, words };
}

export const feedbackLoop: FigureKind<FeedbackLoopBrief> = {
  kind: "feedback-loop",
  name: "a negative-feedback homeostasis loop",
  guide: `  feedback-loop:
    {"kind":"feedback-loop","setPoint":"5 mmol/L","stimulus":"Blood glucose rises","direction":"rise","receptor":"Pancreas β-cells","effector":"Insulin → liver glycogen","response":"Glucose falls","outcome":"fall"}
    4-stage homeostasis loop enforcing negative feedback (outcome must strictly oppose stimulus direction).`,
  read(raw) {
    const b = raw as Partial<FeedbackLoopBrief>;
    if (b.direction !== "rise" && b.direction !== "fall")
      return { problem: "direction must be rise or fall" };
    if (b.outcome !== "rise" && b.outcome !== "fall")
      return { problem: "outcome must be rise or fall" };
    if (!verifyNegativeFeedback(b.direction, b.outcome))
      return { problem: "negative feedback requires outcome opposite to stimulus direction" };
    const checks: [string, unknown, number][] = [
      ["setPoint", b.setPoint, 11],
      ["stimulus", b.stimulus, 22],
      ["receptor", b.receptor, 17],
      ["effector", b.effector, 24],
      ["response", b.response, 17],
    ];
    for (const [k, v, max] of checks) {
      if (typeof v !== "string" || !v.trim() || v.trim().length > max)
        return { problem: `${k} must be 1–${max} chars` };
    }
    return {
      brief: {
        kind: "feedback-loop",
        setPoint: b.setPoint!.trim(),
        stimulus: b.stimulus!.trim(),
        direction: b.direction,
        receptor: b.receptor!.trim(),
        effector: b.effector!.trim(),
        response: b.response!.trim(),
        outcome: b.outcome,
      },
    };
  },
  draw(b) {
    const { marks, words } = layout(b);
    return {
      svg: svgOf(H, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `Negative feedback loop around set point ${b.setPoint}: ${b.stimulus} detected by ${b.receptor}, activating ${b.effector}, so ${b.response} back toward the set point.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    const errs = heldToLayout(marks, words, d, t, "negative-feedback loop");
    if (!verifyNegativeFeedback(b.direction, b.outcome))
      errs.push("Negative feedback requires outcome strictly opposite to stimulus direction");
    return errs;
  },
  samples: [
    {
      subject: "biology",
      question:
        "Use the negative feedback loop to explain how insulin lowers blood glucose concentration after a carbohydrate-rich meal.",
      brief: {
        kind: "feedback-loop",
        setPoint: "5 mmol/L",
        stimulus: "Blood glucose rises",
        direction: "rise",
        receptor: "Pancreas β-cells",
        effector: "Insulin → glycogenesis",
        response: "Glucose falls",
        outcome: "fall",
      },
    },
    {
      subject: "biology",
      question:
        "Explain how the hypothalamus coordinates vasodilation and sweating to restore core body temperature during exercise.",
      brief: {
        kind: "feedback-loop",
        setPoint: "37 °C",
        stimulus: "Core temp rises",
        direction: "rise",
        receptor: "Hypothalamus",
        effector: "Vasodilation & sweat",
        response: "Core temp falls",
        outcome: "fall",
      },
    },
  ],
  random(rng) {
    const presets: FeedbackLoopBrief[] = [
      {
        kind: "feedback-loop",
        setPoint: "5 mmol/L",
        stimulus: "Blood glucose rises",
        direction: "rise",
        receptor: "Pancreas β-cells",
        effector: "Insulin → glycogenesis",
        response: "Glucose falls",
        outcome: "fall",
      },
      {
        kind: "feedback-loop",
        setPoint: "37 °C",
        stimulus: "Core temp rises",
        direction: "rise",
        receptor: "Hypothalamus",
        effector: "Vasodilation & sweat",
        response: "Core temp falls",
        outcome: "fall",
      },
      {
        kind: "feedback-loop",
        setPoint: "Normal Ψ",
        stimulus: "Blood Ψ falls",
        direction: "fall",
        receptor: "Osmoreceptors",
        effector: "More ADH → kidney",
        response: "Blood Ψ rises",
        outcome: "rise",
      },
    ];
    return presets[Math.floor(rng() * presets.length)];
  },
};
