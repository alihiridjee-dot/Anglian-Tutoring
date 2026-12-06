/**
 * Two pieces of lab apparatus whose rule a program can check.
 *
 * Collecting a gas: the gas comes from the code's table, which holds its Mr
 * and whether it dissolves in water, and the brief picks the method. Over
 * water only suits a gas that does not dissolve; upward delivery only a gas
 * clearly lighter than air (Mr 20 or less, air being 29); downward delivery
 * only one clearly heavier (Mr 36 or more); a gas syringe suits any. A brief
 * may draw a wrong set-up on purpose (`flawed`) for a question that asks
 * what is wrong with it. The checker reads off the drawing which way the gas
 * jar opens and whether it stands in a trough of water.
 *
 * A condenser, under reflux or for distillation: the cooling water always
 * goes in at the lower end of the jacket and out at the upper, and the
 * checker reads the two pipes' heights off the drawing.
 */
import type { CheckTools, Drawing, Pt } from "../figureCheck";
import { isAskedLetter } from "./checked";
import type { FigureKind } from "./kind";
import { centred } from "./marks";
import { drawParts, partProblems, type Part } from "./parts";
import { toBox, toSegment } from "./linework";

/** Each gas's Mr and whether it dissolves in water well enough to rule out collecting it over water. */
export const GASES = {
  "H₂": { mr: 2, soluble: false },
  He: { mr: 4, soluble: false },
  "CH₄": { mr: 16, soluble: false },
  "NH₃": { mr: 17, soluble: true },
  "N₂": { mr: 28, soluble: false },
  "O₂": { mr: 32, soluble: false },
  HCl: { mr: 36.5, soluble: true },
  // Dissolves only slightly: collected over water as well as by downward delivery.
  "CO₂": { mr: 44, soluble: false },
  "SO₂": { mr: 64, soluble: true },
  "Cl₂": { mr: 71, soluble: true },
} as const;
export type Gas = keyof typeof GASES;
export const METHODS = [
  "over-water",
  "upward-delivery",
  "downward-delivery",
  "gas-syringe",
] as const;
export type GasMethod = (typeof METHODS)[number];
/** Air's mean Mr, and how far from it a gas must be for delivery by density to work. */
export const AIR_MR = 29;
const LIGHT = 20;
const HEAVY = 36;

/** The methods that collect a gas properly. */
export function methodsFor(gas: Gas): GasMethod[] {
  const { mr, soluble } = GASES[gas];
  return METHODS.filter((m) =>
    m === "over-water"
      ? !soluble
      : m === "upward-delivery"
        ? mr <= LIGHT
        : m === "downward-delivery"
          ? mr >= HEAVY
          : true,
  );
}

export type ApparatusStepBrief =
  | {
      kind: "apparatus-step";
      mode: "gas-collection";
      gas: Gas;
      method: GasMethod;
      /** A set-up drawn wrong on purpose, for a question asking what is wrong with it. */
      flawed: boolean;
      /** A letter written in place of the gas's formula, when the question asks which gas. */
      letter: string | null;
    }
  | {
      kind: "apparatus-step";
      mode: "condenser";
      setup: "reflux" | "distillation";
      /** Letters for the two water pipes, when the question asks which way the water goes. */
      letters: { waterIn: string; waterOut: string } | null;
    };
type GasBrief = Extract<ApparatusStepBrief, { mode: "gas-collection" }>;
type CondenserBrief = Extract<ApparatusStepBrief, { mode: "condenser" }>;

const H = { gas: 200, condenser: 220 };
const SUB = "₀₁₂₃₄₅₆₇₈₉";
const asFormula = (s: string) => s.trim().replace(/[0-9]/g, (d) => SUB[Number(d)]);

/** Where the gas comes in: the start of the delivery tube, its formula or letter written before it. */
const TUBE_X = 64;
const line = (what: string, a: Pt, c: Pt, cls: Part["cls"] = "qf-line"): Part => ({
  what,
  el: "line",
  cls,
  pts: [a, c],
});
const poly = (what: string, pts: Pt[]): Part => ({ what, el: "polyline", cls: "qf-line", pts });
const tube = (pts: Pt[]): Part => ({
  what: "delivery tube",
  el: "polyline",
  cls: "qf-data",
  heads: "end",
  pts,
});
function words(
  what: string,
  text: string,
  strong: boolean,
  at: Pt,
  anchor: "start" | "middle" | "end",
): Part {
  const cls = strong ? "qf-strong" : "qf-text";
  return {
    what,
    el: "text",
    cls,
    pts: [[at[0], at[1] + centred(text, cls).drop]],
    anchor,
    lines: [text],
  };
}

function gasLayout(b: GasBrief): Part[] {
  const name = b.letter ?? b.gas;
  const label = (y: number) => words("gas's name", name, !!b.letter, [TUBE_X - 8, y], "end");
  switch (b.method) {
    case "over-water":
      return [
        poly("water trough", [
          [120, 112],
          [120, 184],
          [320, 184],
          [320, 112],
        ]),
        line("water surface", [122, 128], [318, 128]),
        poly("gas jar, upside down", [
          [190, 164],
          [190, 40],
          [250, 40],
          [250, 164],
        ]),
        tube([
          [TUBE_X, 92],
          [150, 92],
          [150, 174],
          [220, 174],
          [220, 150],
        ]),
        label(92),
      ];
    case "upward-delivery":
      return [
        poly("gas jar, upside down", [
          [190, 160],
          [190, 36],
          [250, 36],
          [250, 160],
        ]),
        tube([
          [TUBE_X, 180],
          [220, 180],
          [220, 56],
        ]),
        label(180),
      ];
    case "downward-delivery":
      return [
        poly("gas jar, upright", [
          [190, 64],
          [190, 184],
          [250, 184],
          [250, 64],
        ]),
        tube([
          [TUBE_X, 40],
          [220, 40],
          [220, 164],
        ]),
        label(40),
      ];
    case "gas-syringe":
      return [
        poly("syringe barrel", [
          [330, 84],
          [150, 84],
          [150, 124],
          [330, 124],
        ]),
        line("syringe plunger", [240, 86], [240, 122]),
        line("syringe plunger's rod", [240, 104], [344, 104]),
        line("syringe plunger's handle", [344, 92], [344, 116]),
        tube([
          [TUBE_X, 104],
          [170, 104],
        ]),
        label(104),
      ];
  }
}

/** A point along the distillation condenser's tube, s from where it leaves the flask's neck, and off it by n. */
const START: Pt = [92, 84];
const [UX, UY] = [208 / Math.hypot(208, 68), 68 / Math.hypot(208, 68)];
const along = (s: number, n = 0): Pt => [START[0] + UX * s - UY * n, START[1] + UY * s + UX * n];
/** Where a curve of radius r about (cx, cy) meets the upright line at x, above its centre. */
const onCircle = (cx: number, cy: number, r: number, x: number) =>
  cy - Math.sqrt(r * r - (x - cx) ** 2);

function condenserLayout(b: CondenserBrief): Part[] {
  const hidden = !!b.letters;
  const pipe = (what: string, from: Pt, to: Pt): Part => ({
    what,
    el: "line",
    cls: "qf-data",
    pts: [from, to],
    ...(hidden ? {} : { heads: "end" as const }),
  });
  const inName = b.letters?.waterIn ?? "water in";
  const outName = b.letters?.waterOut ?? "water out";
  if (b.setup === "reflux") {
    const neck = onCircle(180, 170, 30, 172);
    return [
      { what: "flask", el: "circle", cls: "qf-line", pts: [[180, 170]], r: 30 },
      line("condenser's inner tube, left", [172, neck], [172, 20]),
      line("condenser's inner tube, right", [188, neck], [188, 20]),
      {
        what: "water jacket",
        el: "rect",
        cls: "qf-line",
        pts: [
          [160, 46],
          [200, 116],
        ],
      },
      // In at the bottom, towards the jacket; out at the top, away from it.
      pipe("water pipe in", [110, 106], [160, 106]),
      pipe("water pipe out", [200, 56], [250, 56]),
      words("water in label", inName, hidden, [104, 106], "end"),
      words("water out label", outName, hidden, [256, 56], "start"),
    ];
  }
  const neck = onCircle(84, 160, 30, 76);
  const wet = along(150, 12);
  const dry = along(70, -12);
  return [
    { what: "flask", el: "circle", cls: "qf-line", pts: [[84, 160]], r: 30 },
    line("flask's neck, left", [76, neck], [76, 60]),
    line("flask's neck, right", [92, neck], [92, 60]),
    line("thermometer", [84, 24], [84, 84]),
    { what: "thermometer's bulb", el: "circle", cls: "qf-line", pts: [[84, 88]], r: 4 },
    line("condenser's inner tube", START, along(218.8)),
    {
      what: "water jacket",
      el: "polygon",
      cls: "qf-line",
      pts: [along(50, -12), along(170, -12), along(170, 12), along(50, 12)],
    },
    poly("beaker", [
      [280, 132],
      [280, 196],
      [336, 196],
      [336, 132],
    ]),
    // In at the lower end, from below; out at the upper end, upwards.
    pipe("water pipe in", [wet[0], wet[1] + 36], wet),
    pipe("water pipe out", dry, [dry[0], dry[1] - 36]),
    words("water in label", inName, hidden, [wet[0], wet[1] + 48], "middle"),
    words("water out label", outName, hidden, [dry[0], dry[1] - 48], "middle"),
  ];
}

const layout = (b: ApparatusStepBrief) =>
  b.mode === "condenser" ? condenserLayout(b) : gasLayout(b);

type Vessel = {
  opens: "up" | "down" | "left" | "right";
  box: { x0: number; y0: number; x1: number; y1: number };
  closed: [Pt, Pt];
  width: number;
};
/**
 * Every open-ended container drawn in ink: a side with a wall standing from
 * each of its ends, both the same way. Which way the walls run is where it
 * opens: a gas jar's mouth, a trough's top, a syringe's plunger end.
 */
export function readVessels(d: Drawing): Vessel[] {
  const segs = d.segments.filter((s) => s.cls === "qf-line").map((s) => s.seg);
  const same = (a: Pt, c: Pt) => Math.abs(a[0] - c[0]) <= 0.75 && Math.abs(a[1] - c[1]) <= 0.75;
  const out: Vessel[] = [];
  for (const side of segs) {
    const across = Math.abs(side[0][1] - side[1][1]) <= 0.5;
    const upright = Math.abs(side[0][0] - side[1][0]) <= 0.5;
    if (!across && !upright) continue;
    // The far end of a wall from this end of the side, if one stands square to it.
    const wall = (end: Pt) =>
      segs
        .filter((w) => w !== side)
        .map((w) => (same(w[0], end) ? w[1] : same(w[1], end) ? w[0] : null))
        .find(
          (far): far is Pt =>
            !!far && (across ? Math.abs(far[0] - end[0]) <= 0.5 : Math.abs(far[1] - end[1]) <= 0.5),
        );
    const [a, c] = [wall(side[0]), wall(side[1])];
    if (!a || !c) continue;
    const da = across ? a[1] - side[0][1] : a[0] - side[0][0];
    const dc = across ? c[1] - side[1][1] : c[0] - side[1][0];
    if (Math.sign(da) !== Math.sign(dc) || Math.abs(da) < 20) continue;
    const opens = across ? (da < 0 ? "up" : "down") : da < 0 ? "left" : "right";
    const xs = [side[0][0], side[1][0], a[0], c[0]];
    const ys = [side[0][1], side[1][1], a[1], c[1]];
    out.push({
      opens,
      box: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) },
      closed: side,
      width: Math.hypot(side[1][0] - side[0][0], side[1][1] - side[0][1]),
    });
  }
  return out;
}

/** The gas method a drawing shows: a jar's mouth down in a trough, down alone, up, or a syringe on its side. */
export function methodShown(d: Drawing): GasMethod | null {
  const vessels = readVessels(d);
  const trough = vessels.some((v) => v.opens === "up" && v.width >= 150);
  const held = vessels.filter((v) => v.width < 150);
  if (held.length !== 1) return null;
  const v = held[0];
  if (v.opens === "left" || v.opens === "right") return "gas-syringe";
  if (v.opens === "up") return trough ? null : "downward-delivery";
  return trough ? "over-water" : "upward-delivery";
}

function gasProblems(b: GasBrief, d: Drawing, t: CheckTools): string[] {
  const out: string[] = [];
  const shown = methodShown(d);
  if (shown !== b.method)
    out.push(
      `The apparatus drawn collects the gas by ${shown ?? "no method it can read"}; the brief has ${b.method}`,
    );
  // The gas goes in under the name the brief gives it, and is delivered inside the vessel.
  const tubeArrow = d.arrows.find((a) => a.end && !a.start);
  if (!tubeArrow) return [...out, "The delivery tube has no arrow"];
  const name = t
    .pieces()
    .find(
      (p) =>
        p.anchor === "end" &&
        t.near(p.x, tubeArrow.from[0] - 8, 1) &&
        Math.abs(p.box.y0 + p.box.y1 - 2 * tubeArrow.from[1]) <= 2,
    );
  const want = b.letter ?? b.gas;
  if (name?.text !== want)
    out.push(`The gas going in is named "${name?.text ?? "nothing"}"; the brief has ${want}`);
  const vessel = readVessels(d).find((v) => v.width < 150);
  if (vessel) {
    const [x, y] = tubeArrow.to;
    const { box } = vessel;
    if (x <= box.x0 || x >= box.x1 || y <= box.y0 || y >= box.y1)
      out.push(
        `The delivery tube ends at ${t.at(tubeArrow.to)}, outside the vessel the gas is collected in`,
      );
    else if (
      (shown === "upward-delivery" || shown === "downward-delivery") &&
      toSegment(tubeArrow.to, vessel.closed) > 30
    )
      out.push("The delivery tube must reach to near the closed end of the gas jar");
  }
  // The method read off the drawing, held to the gas's own Mr and solubility.
  if (shown) {
    const right = methodsFor(b.gas).includes(shown);
    if (right === b.flawed)
      out.push(
        b.flawed
          ? `${shown} is a right way to collect ${b.gas}, but the brief says the set-up is flawed`
          : `${b.gas} cannot be collected by ${shown}`,
      );
  }
  return out;
}

function condenserProblems(b: CondenserBrief, d: Drawing, t: CheckTools): string[] {
  const out: string[] = [];
  const ink = d.segments.filter((s) => s.cls === "qf-line").map((s) => s.seg);
  const onJacket = (p: Pt) => ink.some((s) => toSegment(p, s) <= 0.75);
  // Each water pipe: its end on the jacket, and the label at its other end.
  const pipes = d.segments
    .filter((s) => s.cls === "qf-data")
    .map(({ seg }) => {
      const [jacket, outer] = onJacket(seg[1]) ? [seg[1], seg[0]] : [seg[0], seg[1]];
      const label = t.pieces().reduce<{ text: string; far: number } | null>((best, p) => {
        const far = toBox(outer, p.box);
        return far <= 14 && (!best || far < best.far) ? { text: p.text, far } : best;
      }, null)?.text;
      const arrow = d.arrows.find(
        (a) => t.near(a.from[0], seg[0][0]) && t.near(a.from[1], seg[0][1]),
      );
      return { jacket, outer, label, inwards: arrow ? onJacket(arrow.to) : null };
    });
  const inName = b.letters?.waterIn ?? "water in";
  const outName = b.letters?.waterOut ?? "water out";
  const into = pipes.find((p) => p.label === inName);
  const from = pipes.find((p) => p.label === outName);
  if (pipes.length !== 2 || !into || !from || !onJacket(into.jacket) || !onJacket(from.jacket)) {
    out.push(`The jacket needs two water pipes, labelled "${inName}" and "${outName}"`);
    return out;
  }
  if (into.jacket[1] <= from.jacket[1])
    out.push("The water must go in at the lower end of the jacket and out at the upper end");
  if (!b.letters && (into.inwards !== true || from.inwards !== false))
    out.push("The water pipes' arrows must point in at the inlet and out at the outlet");
  return out;
}

export const apparatusStep: FigureKind<ApparatusStepBrief> = {
  kind: "apparatus-step",
  name: "gas collection apparatus or a condenser",
  guide:
    'mode "gas-collection": gas: one of "H₂", "He", "CH₄", "NH₃", "N₂", "O₂", "HCl", "CO₂", "SO₂", "Cl₂"; method: "over-water", "upward-delivery", "downward-delivery" or "gas-syringe"; flawed: false, or true for a set-up drawn wrong on purpose for a question asking what is wrong with it; letter: null, or a capital letter written in place of the gas when the question asks which gas it is. The website holds each gas\'s Mr and solubility and refuses a method that does not suit the gas (over water only if it does not dissolve, upward delivery only if Mr 20 or less, downward only if Mr 36 or more, a syringe for any), or one that does when flawed is true. mode "condenser": setup: "reflux" or "distillation"; letters: null, or {"waterIn": "A", "waterOut": "B"} to hide which pipe is which. The website draws the apparatus and the gas or water going in; it writes no Mr, density, method name or reason.',
  read(b) {
    if (b.mode === "condenser") {
      if (b.setup !== "reflux" && b.setup !== "distillation")
        return { problem: 'needs setup "reflux" or "distillation"' };
      const l = b.letters as Record<string, unknown> | null | undefined;
      if (l != null) {
        if (
          typeof l !== "object" ||
          !isCapital(l.waterIn) ||
          !isCapital(l.waterOut) ||
          l.waterIn === l.waterOut
        )
          return {
            problem:
              'needs letters null, or two different capitals as {"waterIn": "A", "waterOut": "B"}',
          };
      }
      return {
        brief: {
          kind: "apparatus-step",
          mode: "condenser",
          setup: b.setup,
          letters: l ? { waterIn: l.waterIn as string, waterOut: l.waterOut as string } : null,
        },
      };
    }
    if (b.mode !== "gas-collection")
      return { problem: 'needs mode "gas-collection" or "condenser"' };
    const gas = typeof b.gas === "string" ? (asFormula(b.gas) as Gas) : null;
    if (!gas || !(gas in GASES))
      return { problem: `needs gas one of ${Object.keys(GASES).join(", ")}` };
    if (!METHODS.includes(b.method as GasMethod))
      return { problem: `needs method one of ${METHODS.join(", ")}` };
    const method = b.method as GasMethod;
    if (b.flawed != null && typeof b.flawed !== "boolean")
      return { problem: "needs flawed true or false" };
    const flawed = b.flawed === true;
    if (b.letter != null && !isCapital(b.letter))
      return { problem: "needs letter null or one capital letter" };
    const right = methodsFor(gas);
    if (!flawed && !right.includes(method))
      return {
        problem: `cannot collect ${gas} by ${method}: it suits ${right.join(", ")} (set flawed true only for a set-up the question says is wrong)`,
      };
    if (flawed && right.includes(method))
      return { problem: `is flawed, but ${method} is a right way to collect ${gas}` };
    return {
      brief: {
        kind: "apparatus-step",
        mode: "gas-collection",
        gas,
        method,
        flawed,
        letter: (b.letter as string | null) ?? null,
      },
    };
  },
  draw(b) {
    if (b.mode === "condenser") {
      const pipes = b.letters
        ? `two water pipes on the jacket, marked ${b.letters.waterIn} and ${b.letters.waterOut}`
        : "cooling water going into the jacket at its lower end and out at its upper end";
      return {
        svg: drawParts(H.condenser, condenserLayout(b)),
        alt:
          b.setup === "reflux"
            ? `A round-bottomed flask under an upright condenser, open at the top, with ${pipes}.`
            : `Distillation: a round-bottomed flask with a thermometer in its neck, a sloping condenser leading down to a beaker, with ${pipes}.`,
      };
    }
    const vessel = {
      "over-water":
        "a gas jar upside down in a trough of water, the delivery tube ending under its mouth",
      "upward-delivery": "a gas jar upside down, the delivery tube reaching up to near its top",
      "downward-delivery": "an upright gas jar, the delivery tube reaching down to near its bottom",
      "gas-syringe": "a gas syringe, the delivery tube going into its nozzle",
    }[b.method];
    return {
      svg: drawParts(H.gas, gasLayout(b)),
      alt: `Apparatus for collecting a gas: ${vessel}. The gas going in is labelled ${b.letter ?? b.gas}.`,
    };
  },
  check(b, d, t) {
    const out: string[] = [];
    const h = b.mode === "condenser" ? H.condenser : H.gas;
    if (d.H !== h) out.push(`The canvas is ${d.H} high; the apparatus is ${h}`);
    out.push(...partProblems(layout(b), d, t));
    out.push(...(b.mode === "condenser" ? condenserProblems(b, d, t) : gasProblems(b, d, t)));
    return out;
  },
  samples: [
    {
      subject: "chemistry",
      question: "Gas X is collected using the apparatus shown. Which of these could be gas X?",
      options: ["carbon dioxide", "chlorine", "hydrogen", "sulfur dioxide"],
      brief: {
        kind: "apparatus-step",
        mode: "gas-collection",
        gas: "H₂",
        method: "upward-delivery",
        flawed: false,
        letter: "X",
      },
    },
    {
      subject: "chemistry",
      question:
        "A student set up the apparatus shown to collect ammonia gas. Explain why this method is not suitable for collecting ammonia.",
      brief: {
        kind: "apparatus-step",
        mode: "gas-collection",
        gas: "NH₃",
        method: "over-water",
        flawed: true,
        letter: null,
      },
    },
    {
      subject: "chemistry",
      question:
        "The diagram shows a mixture being heated under reflux. Cold water flows through the condenser. Through which pipe, A or B, should the water enter? Explain your answer.",
      brief: {
        kind: "apparatus-step",
        mode: "condenser",
        setup: "reflux",
        letters: { waterIn: "A", waterOut: "B" },
      },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    if (r() < 0.25)
      return {
        kind: "apparatus-step",
        mode: "condenser",
        setup: pick(["reflux", "distillation"]),
        letters: r() < 0.4 ? { waterIn: "A", waterOut: pick(["B", "A"]) } : null,
      };
    const gas = pick([...Object.keys(GASES), "Ar"]);
    const flawed = r() < 0.2;
    const right = gas in GASES ? methodsFor(gas as Gas) : [...METHODS];
    const wrong = METHODS.filter((m) => !right.includes(m));
    // Mostly a method that suits the brief, now and then any method, which read may refuse.
    const method = r() < 0.2 ? pick(METHODS) : flawed && wrong.length ? pick(wrong) : pick(right);
    return {
      kind: "apparatus-step",
      mode: "gas-collection",
      gas: r() < 0.2 ? gas.replace(/[₀-₉]/g, (d) => String(SUB.indexOf(d))) : gas,
      method,
      flawed,
      letter: r() < 0.25 ? pick(["X", "Y", "Z"]) : null,
    };
  },
};

function isCapital(v: unknown): v is string {
  return isAskedLetter(v) && /^[A-Z]$/.test(v);
}
