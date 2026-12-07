/**
 * A homeostasis negative-feedback loop as a ring of four small round stops,
 * clockwise from the top: the change, what detects it, the response, and the
 * result, which undoes the change. Every word comes from the table of loops
 * taught below: the brief picks a loop and which stops to hide as letters, so
 * a loop cannot be written with the wrong gland, hormone or direction. The
 * checker reads the words beside the stops back in ring order.
 */
import { TEXT_SIZE, textWidth } from "../figure";
import type { Pt } from "../figureCheck";
import { and } from "../figureSvg";
import { arc, besideStop, clockwise, fromBox, onRing, textBox } from "./batchBioE";
import { isAskedLetter } from "./checked";
import type { FigureKind } from "./kind";
import { drawParts, partProblems, type Part } from "./parts";

export const STAGES = ["stimulus", "detector", "response", "outcome"] as const;
type Stage = (typeof STAGES)[number];

/** The loops taught, each stop's words as its one or two lines. */
export const LOOPS = {
  "glucose high": {
    stimulus: ["blood glucose", "too high"],
    detector: ["pancreas", "β cells"],
    response: ["insulin; liver stores", "glucose as glycogen"],
    outcome: ["glucose", "falls"],
  },
  "glucose low": {
    stimulus: ["blood glucose", "too low"],
    detector: ["pancreas", "α cells"],
    response: ["glucagon; liver breaks", "down glycogen"],
    outcome: ["glucose", "rises"],
  },
  "temperature high": {
    stimulus: ["body temperature", "too high"],
    detector: ["hypothalamus"],
    response: ["sweating and", "vasodilation"],
    outcome: ["temperature", "falls"],
  },
  "temperature low": {
    stimulus: ["body temperature", "too low"],
    detector: ["hypothalamus"],
    response: ["shivering and", "vasoconstriction"],
    outcome: ["temperature", "rises"],
  },
  "water low": {
    stimulus: ["blood water", "potential too low"],
    detector: ["hypothalamus", "and pituitary"],
    response: ["more ADH; kidneys", "reabsorb more water"],
    outcome: ["water potential", "rises"],
  },
  "water high": {
    stimulus: ["blood water", "potential too high"],
    detector: ["hypothalamus", "and pituitary"],
    response: ["less ADH; kidneys", "reabsorb less water"],
    outcome: ["water potential", "falls"],
  },
} as const satisfies Record<string, Record<Stage, readonly string[]>>;
export type Loop = keyof typeof LOOPS;
const LOOP_NAMES = Object.keys(LOOPS) as Loop[];

export type FeedbackLoopBrief = {
  kind: "feedback-loop";
  loop: Loop;
  /** Stops whose words are shown as a letter. */
  hide: Partial<Record<Stage, string>>;
};

const H = 200;
const R = 46;
const STOP_R = 6;
const GAP = 6;
const TEXT = TEXT_SIZE["qf-text"]!;

const linesOf = (b: FeedbackLoopBrief, s: Stage): string[] =>
  b.hide[s] ? [b.hide[s]!] : [...LOOPS[b.loop][s]];
const clsOf = (b: FeedbackLoopBrief, s: Stage) => (b.hide[s] ? "qf-strong" : "qf-text");
const widest = (lines: string[]) => Math.max(...lines.map((l) => textWidth(l, TEXT)));

/** The ring's centre: the side words' room shared out, so the loop and its words sit in the middle. */
function centreOf(b: FeedbackLoopBrief): Pt {
  const left = widest(linesOf(b, "outcome")) + R + STOP_R + GAP;
  const right = widest(linesOf(b, "detector")) + R + STOP_R + GAP;
  return [180 + (left - right) / 2, 100];
}

function layout(b: FeedbackLoopBrief): Part[] {
  const c = centreOf(b);
  const angle = (i: number) => (Math.PI / 2) * i;
  const trim = (STOP_R + 5) / R;
  const parts: Part[] = [];
  STAGES.forEach((s, i) => {
    const at = onRing(c, R, angle(i));
    const lines = linesOf(b, s);
    const cls = clsOf(b, s);
    const p = besideStop(at, angle(i), STOP_R, GAP, lines, cls);
    parts.push(
      { what: `${s} stop`, el: "circle", cls: "qf-dot", pts: [at], r: STOP_R },
      { what: `${s} words`, el: "text", cls, pts: [[p.x, p.y]], anchor: p.anchor, lines },
      {
        what: `arrow from the ${s} to the ${STAGES[(i + 1) % 4]}`,
        el: "polyline",
        cls: "qf-line",
        pts: arc(c, R, angle(i) + trim, angle(i + 1) - trim),
        heads: "end",
      },
    );
  });
  return parts;
}

export const feedbackLoop: FigureKind<FeedbackLoopBrief> = {
  kind: "feedback-loop",
  name: "a negative-feedback homeostasis loop",
  guide: `loop: one of ${LOOP_NAMES.map((l) => `"${l}"`).join(", ")} (blood glucose, body temperature or blood water potential too high or too low). The website draws the loop taught for it as a ring of four stops, clockwise from the top: the change, what detects it, the response and the result (for "glucose high": blood glucose too high, pancreas β cells, insulin and the liver storing glycogen, glucose falls). hide: {} or a letter for each stop the question asks for, by stage: "stimulus", "detector", "response" or "outcome" ({"detector": "X"}); letters differ.`,
  read(raw, fits) {
    const loop = raw.loop as Loop;
    if (!LOOP_NAMES.includes(loop))
      return { problem: `needs loop as one of ${LOOP_NAMES.map((l) => `"${l}"`).join(", ")}` };
    const hide = (raw.hide ?? {}) as Record<string, unknown>;
    if (!hide || typeof hide !== "object" || Array.isArray(hide))
      return { problem: "needs hide as {} or {stage: letter}" };
    const brief: FeedbackLoopBrief = { kind: "feedback-loop", loop, hide: {} };
    for (const [stage, letter] of Object.entries(hide)) {
      if (!STAGES.includes(stage as Stage))
        return { problem: `has hide.${stage}; the stages are ${and(STAGES.map((s) => `"${s}"`))}` };
      if (!isAskedLetter(letter)) return { problem: "needs one letter for each stop hidden" };
      if (Object.values(brief.hide).includes(letter))
        return { problem: "uses the same letter twice" };
      brief.hide[stage as Stage] = letter;
    }
    if (Object.keys(brief.hide).length > 2)
      return { problem: "hides more than two stops: the loop would say nothing" };
    const problems = fits(brief);
    return problems.length ? { problem: problems[0] } : { brief };
  },
  draw(b) {
    const said = STAGES.map((s) => linesOf(b, s).join(" "));
    return {
      svg: drawParts(H, layout(b)),
      alt: `A loop of four small round stops joined by arrows going clockwise, each with words beside it: ${said.join(", then ")}, then back to the first.`,
    };
  },
  check(b, d, t) {
    const out = partProblems(layout(b), d, t);
    const stops = d.shapes.filter((s) => s.name === "circle" && s.cls === "qf-dot");
    if (stops.length !== 4) {
      out.push(`The loop has ${stops.length} stops drawn, not 4`);
      return out;
    }
    const ring = clockwise(stops.map((s) => s.at)).map((i) => stops[i].at);
    // Each text whole, with the box round all its lines.
    const owners = [...new Set(d.labels.map((l) => l.owner))].map((o) => {
      const lines = d.labels.filter((l) => l.owner === o);
      return {
        text: lines.map((l) => l.text).join(" "),
        box: textBox(
          lines.map((l) => l.text),
          lines[0].cls,
          lines[0].x,
          lines[0].y,
          lines[0].anchor as "start",
        ),
      };
    });
    ring.forEach((at, i) => {
      const stage = STAGES[i];
      const want = linesOf(b, stage).join(" ");
      const beside = owners
        .map((w) => ({ w, gap: fromBox(at, w.box) }))
        .sort((p, q) => p.gap - q.gap)[0];
      if (!beside || beside.gap > STOP_R + GAP + 4 || beside.w.text !== want)
        out.push(
          `Stop ${i + 1} clockwise from the top should have "${want}" beside it${beside ? `; the nearest words are "${beside.w.text}"` : ""}`,
        );
    });
    const nearStop = (p: Pt) =>
      ring.findIndex((s) => Math.hypot(p[0] - s[0], p[1] - s[1]) < STOP_R + 10);
    for (let i = 0; i < 4; i++)
      if (!d.arrows.some((a) => nearStop(a.from) === i && nearStop(a.to) === (i + 1) % 4))
        out.push(
          `No arrow runs from the ${STAGES[i]} to the ${STAGES[(i + 1) % 4]}, the next stop clockwise`,
        );
    if (d.arrows.length !== 4) out.push(`The loop has ${d.arrows.length} arrows, not 4`);
    return out;
  },
  samples: [
    {
      subject: "biology",
      question:
        "The diagram shows how blood glucose concentration is controlled after a meal. Name the hormone that is part of stage X and describe how it brings blood glucose back to normal.",
      brief: { kind: "feedback-loop", loop: "glucose high", hide: { response: "X" } },
    },
    {
      subject: "biology",
      question:
        "The diagram shows how body temperature is controlled on a hot day. Name the part of the brain labelled Y.",
      brief: { kind: "feedback-loop", loop: "temperature high", hide: { detector: "Y" } },
    },
    {
      subject: "biology",
      question:
        "The diagram shows the control of blood water potential after heavy sweating. Describe what happens at stage Z and explain how this returns the water potential to normal.",
      brief: { kind: "feedback-loop", loop: "water low", hide: { response: "Z" } },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const hide: Record<string, string> = {};
    const letters = ["X", "Y", "Z", "A"];
    for (const s of STAGES) if (r() < 0.3) hide[s] = letters.shift()!;
    // Now and then a loop not in the table, a stage that isn't one, or a word for a letter.
    const loop = r() < 0.08 ? "glucose" : pick(LOOP_NAMES);
    if (r() < 0.05) hide.receptor = "Q";
    if (r() < 0.05) hide.outcome = "falls";
    return { kind: "feedback-loop", loop, hide };
  },
};
