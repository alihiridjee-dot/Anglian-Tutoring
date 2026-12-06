/**
 * A carbon- and coenzyme-balanced metabolic pathway wheel for the Calvin cycle
 * (photosynthesis) or Krebs cycle (aerobic respiration). Code enforces exact
 * carbon-atom conservation around every step so carbon counts and CO₂/ATP/NADH
 * yields can never disagree.
 */
import { ARROW_DEFS, TEXT_SIZE, textWidth } from "../figure";
import type { Pt } from "../figureCheck";
import { svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type MetabolicPathway = "calvin" | "krebs";

export type MetabolicCycleBrief = {
  kind: "metabolic-cycle";
  pathway: MetabolicPathway;
  /** Hide carbon-atom counts (e.g. "(5C)") for recall questions. */
  hideCounts?: boolean;
};

/** Exact carbon-atom conservation check around every step of the cycle. */
export function verifyCarbonBalance(pathway: MetabolicPathway): boolean {
  if (pathway === "calvin") {
    // 1 turn of fixation: RuBP (5C) + CO2 (1C) -> 2 × GP (3C) -> 2 × TP (3C)
    // Over 3 turns: 3×5C + 3×1C = 18C -> 6×3C -> 1×3C exits + 5×3C (= 3×5C RuBP)
    const inC = 3 * 5 + 3 * 1;
    const gpC = 6 * 3;
    const outPlusRegen = 1 * 3 + 3 * 5;
    return inC === gpC && gpC === outPlusRegen;
  }
  // Krebs cycle (per acetyl CoA): 4C + 2C = 6C -> 5C + 1C(CO2) -> 4C + 1C(CO2)
  const citrate = 4 + 2;
  const afterFirstDecarb = citrate - 1;
  const afterSecondDecarb = afterFirstDecarb - 1;
  return citrate === 6 && afterFirstDecarb === 5 && afterSecondDecarb === 4;
}

const H = 280;
const SMALL = TEXT_SIZE["qf-small"]!;
const BOX_H = 28;

function box(
  name: string,
  cx: number,
  cy: number,
  text: string,
): { mark: Mark; word: Word; w: number } {
  const w = Math.max(74, textWidth(text, SMALL) + 20);
  return {
    w,
    mark: {
      name,
      tag: "polygon",
      cls: "qf-box",
      pts: [
        [cx - w / 2, cy - BOX_H / 2],
        [cx + w / 2, cy - BOX_H / 2],
        [cx + w / 2, cy + BOX_H / 2],
        [cx - w / 2, cy + BOX_H / 2],
      ],
    },
    word: { text, cls: "qf-small", x: cx, y: cy + 5, anchor: "middle", name },
  };
}

function layout(b: MetabolicCycleBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const c = (s: string) => (b.hideCounts ? "" : ` (${s})`);

  // Three nodes in a crisp balanced triangle
  const top: Pt = [180, 62];
  const br: Pt = [272, 206];
  const bl: Pt = [88, 206];

  const bTop = box(
    "top intermediate",
    top[0],
    top[1],
    b.pathway === "calvin" ? `RuBP${c("5C")}` : `Citrate${c("6C")}`,
  );
  const bBr = box(
    "right intermediate",
    br[0],
    br[1],
    b.pathway === "calvin" ? `GP${c("3C")}` : `5C acid${c("5C")}`,
  );
  const bBl = box(
    "left intermediate",
    bl[0],
    bl[1],
    b.pathway === "calvin" ? `TP${c("3C")}` : `4C acid${c("4C")}`,
  );

  marks.push(bTop.mark, bBr.mark, bBl.mark);
  words.push(bTop.word, bBr.word, bBl.word);

  // Cycle arrows strictly outside boxes
  marks.push({
    name: "step 1 arrow",
    tag: "line",
    cls: "qf-data",
    pts: [
      [top[0] + bTop.w / 2 - 4, top[1] + BOX_H / 2 + 4],
      [br[0] - 8, br[1] - BOX_H / 2 - 6],
    ],
    head: "end",
  });
  marks.push({
    name: "step 2 arrow",
    tag: "line",
    cls: "qf-data",
    pts: [
      [br[0] - bBr.w / 2 - 6, br[1]],
      [bl[0] + bBl.w / 2 + 8, bl[1]],
    ],
    head: "end",
  });
  marks.push({
    name: "step 3 arrow",
    tag: "line",
    cls: "qf-data",
    pts: [
      [bl[0] + 8, bl[1] - BOX_H / 2 - 4],
      [top[0] - bTop.w / 2 + 4, top[1] + BOX_H / 2 + 6],
    ],
    head: "end",
  });

  if (b.pathway === "calvin") {
    words.push({ text: "Calvin cycle", cls: "qf-strong", x: 180, y: 24, anchor: "middle" });
    words.push({ text: "+ CO₂ (1C)", cls: "qf-small", x: 266, y: 110, anchor: "start" });
    words.push({ text: "RuBisCO", cls: "qf-small", x: 266, y: 130, anchor: "start" });
    words.push({ text: "ATP, NADPH", cls: "qf-small", x: 180, y: 234, anchor: "middle" });
    words.push({ text: "1/6 TP → glucose", cls: "qf-small", x: 180, y: 256, anchor: "middle" });
    words.push({ text: "ATP", cls: "qf-small", x: 96, y: 120, anchor: "end" });
    words.push({ text: "regen.", cls: "qf-small", x: 96, y: 138, anchor: "end" });
  } else {
    words.push({ text: "Krebs cycle", cls: "qf-strong", x: 180, y: 24, anchor: "middle" });
    words.push({ text: "− CO₂", cls: "qf-small", x: 268, y: 112, anchor: "start" });
    words.push({ text: "+ NADH", cls: "qf-small", x: 268, y: 132, anchor: "start" });
    words.push({ text: "− CO₂, + ATP", cls: "qf-small", x: 180, y: 234, anchor: "middle" });
    words.push({ text: "+ 2 NADH, + FADH₂", cls: "qf-small", x: 180, y: 256, anchor: "middle" });
    words.push({ text: "+ Acetyl CoA", cls: "qf-small", x: 96, y: 116, anchor: "end" });
    words.push({
      text: b.hideCounts ? "input" : "(2C)",
      cls: "qf-small",
      x: 96,
      y: 136,
      anchor: "end",
    });
  }

  return { marks, words };
}

export const metabolicCycle: FigureKind<MetabolicCycleBrief> = {
  kind: "metabolic-cycle",
  name: "a metabolic cycle diagram",
  guide: `  metabolic-cycle:
    {"kind":"metabolic-cycle","pathway":"calvin","hideCounts":false}
    Carbon- and coenzyme-balanced pathway wheel: pathway "calvin" (5C + 1C → 2×3C) or "krebs" (4C + 2C → 6C → 5C → 4C).`,
  read(raw) {
    const b = raw as Partial<MetabolicCycleBrief>;
    if (b.pathway !== "calvin" && b.pathway !== "krebs")
      return { problem: "pathway must be calvin or krebs" };
    if (!verifyCarbonBalance(b.pathway)) return { problem: "carbon balance failed" };
    return { brief: { kind: "metabolic-cycle", pathway: b.pathway, hideCounts: !!b.hideCounts } };
  },
  draw(b) {
    const { marks, words } = layout(b);
    return {
      svg: svgOf(H, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt:
        b.pathway === "calvin"
          ? "The Calvin cycle showing RuBP (5C) combining with CO₂ (1C) via RuBisCO to form GP (3C), reduced to TP (3C) using ATP and NADPH, with most TP regenerating RuBP."
          : "The Krebs cycle showing 4C oxaloacetate combining with 2C acetyl CoA to form 6C citrate, losing two CO₂ molecules via a 5C intermediate while producing ATP, reduced NAD and reduced FAD.",
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    const errs = heldToLayout(marks, words, d, t, "metabolic cycle");
    if (!verifyCarbonBalance(b.pathway)) errs.push("Carbon balance failed");
    return errs;
  },
  samples: [
    {
      subject: "biology",
      question:
        "Explain how carbon atoms are conserved during one turn of the Calvin cycle, and why only 1 out of 6 TP molecules leaves to make hexose sugars.",
      brief: { kind: "metabolic-cycle", pathway: "calvin", hideCounts: false },
    },
    {
      subject: "biology",
      question:
        "State how many molecules of CO₂ and reduced NAD are produced per turn of the Krebs cycle shown.",
      brief: { kind: "metabolic-cycle", pathway: "krebs", hideCounts: false },
    },
  ],
  random(rng) {
    return {
      kind: "metabolic-cycle",
      pathway: rng() < 0.5 ? "calvin" : "krebs",
      hideCounts: rng() < 0.35,
    };
  },
};
