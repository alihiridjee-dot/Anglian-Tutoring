/**
 * Verified chemistry lab apparatus diagrams:
 * 1) Gas collection — deterministically verified against air Mr = 29 and water
 *    solubility (over-water requires insoluble; downward-delivery requires Mr > 29;
 *    upward-delivery requires Mr < 29).
 * 2) Reflux / Simple distillation condenser — strictly enforces counter-current
 *    cooling (water IN at bottom, water OUT at top) and open top on reflux.
 */
import { ARROW_DEFS } from "../figure";
import { label, svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type GasMethod = "over-water" | "downward-delivery" | "upward-delivery";

export type ApparatusStepBrief =
  | {
      kind: "apparatus-step";
      mode: "gas-collection";
      gas: string;
      mr: number;
      soluble: boolean;
      method: GasMethod;
    }
  | {
      kind: "apparatus-step";
      mode: "condenser";
      setup: "reflux" | "distillation";
    };

export const AIR_MR = 29;

/** Checks whether the requested gas-collection method is physically valid for this gas. */
export function verifyGasCollection(
  mr: number,
  soluble: boolean,
  method: GasMethod,
): { ok: boolean; reason: string } {
  if (method === "over-water") {
    return soluble
      ? { ok: false, reason: "Soluble gas cannot be collected over water" }
      : { ok: true, reason: "Insoluble gas collected by displacement of water" };
  }
  if (method === "downward-delivery") {
    return mr > AIR_MR
      ? { ok: true, reason: `Denser than air (Mr ${mr} > ${AIR_MR})` }
      : { ok: false, reason: `Downward delivery requires Mr > ${AIR_MR} (denser than air)` };
  }
  return mr < AIR_MR
    ? { ok: true, reason: `Less dense than air (Mr ${mr} < ${AIR_MR})` }
    : { ok: false, reason: `Upward delivery requires Mr < ${AIR_MR} (less dense than air)` };
}

const H = 240;

function layout(b: ApparatusStepBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];

  if (b.mode === "gas-collection") {
    if (b.method === "over-water") {
      // Water trough
      marks.push({
        name: "water trough",
        tag: "polyline",
        cls: "qf-line",
        pts: [
          [104, 126],
          [104, 184],
          [260, 184],
          [260, 126],
        ],
      });
      // Water surface
      marks.push({
        name: "water surface",
        tag: "line",
        cls: "qf-data",
        pts: [
          [106, 148],
          [258, 148],
        ],
      });
      // Inverted measuring cylinder (open at bottom under water)
      marks.push({
        name: "inverted cylinder",
        tag: "polyline",
        cls: "qf-line",
        pts: [
          [158, 162],
          [158, 48],
          [206, 48],
          [206, 162],
        ],
      });
      // Gas trapped at top of cylinder
      marks.push({
        name: "gas meniscus",
        tag: "line",
        cls: "qf-data",
        pts: [
          [160, 102],
          [204, 102],
        ],
      });
      // Delivery tube entering under cylinder mouth
      marks.push({
        name: "delivery tube",
        tag: "polyline",
        cls: "qf-data2",
        pts: [
          [60, 118],
          [88, 118],
          [88, 172],
          [182, 172],
          [182, 152],
        ],
        head: "end",
      });
      words.push({ text: `${b.gas} in`, cls: "qf-small", x: 54, y: 122, anchor: "end" });
      words.push({ text: `${b.gas} gas`, cls: "qf-strong", x: 182, y: 34, anchor: "middle" });
      words.push({ text: "Water", cls: "qf-small", x: 268, y: 162, anchor: "start" });
      words.push({
        text: "Over water (insoluble)",
        cls: "qf-small",
        x: 180,
        y: 214,
        anchor: "middle",
      });
    } else if (b.method === "downward-delivery") {
      // Upright gas jar (open top, closed bottom)
      marks.push({
        name: "upright gas jar",
        tag: "polyline",
        cls: "qf-line",
        pts: [
          [154, 56],
          [154, 180],
          [214, 180],
          [214, 56],
        ],
      });
      // Delivery tube reaching near bottom of jar
      marks.push({
        name: "delivery tube",
        tag: "polyline",
        cls: "qf-data2",
        pts: [
          [76, 44],
          [184, 44],
          [184, 160],
        ],
        head: "end",
      });
      words.push({ text: `${b.gas} in`, cls: "qf-small", x: 70, y: 48, anchor: "end" });
      words.push({ text: "Upright jar", cls: "qf-small", x: 226, y: 98, anchor: "start" });
      words.push({
        text: `Mr = ${label(b.mr)} > 29`,
        cls: "qf-strong",
        x: 226,
        y: 122,
        anchor: "start",
      });
      words.push({
        text: "Downward delivery (denser)",
        cls: "qf-small",
        x: 180,
        y: 210,
        anchor: "middle",
      });
    } else {
      // Upward delivery: inverted gas jar (closed top, open bottom)
      marks.push({
        name: "inverted gas jar",
        tag: "polyline",
        cls: "qf-line",
        pts: [
          [154, 168],
          [154, 44],
          [214, 44],
          [214, 168],
        ],
      });
      // Delivery tube reaching near top inside inverted jar
      marks.push({
        name: "delivery tube",
        tag: "polyline",
        cls: "qf-data2",
        pts: [
          [76, 178],
          [184, 178],
          [184, 66],
        ],
        head: "end",
      });
      words.push({ text: `${b.gas} in`, cls: "qf-small", x: 70, y: 182, anchor: "end" });
      words.push({ text: "Inverted jar", cls: "qf-small", x: 226, y: 94, anchor: "start" });
      words.push({
        text: `Mr = ${label(b.mr)} < 29`,
        cls: "qf-strong",
        x: 226,
        y: 118,
        anchor: "start",
      });
      words.push({
        text: "Upward delivery (less dense)",
        cls: "qf-small",
        x: 180,
        y: 210,
        anchor: "middle",
      });
    }
    return { marks, words };
  }

  // Condenser mode: heating under reflux OR simple distillation
  if (b.setup === "reflux") {
    // Round-bottom flask
    marks.push({ name: "reaction flask", tag: "circle", cls: "qf-box", pts: [[180, 158]], r: 24 });
    // Vertical inner condenser tube (OPEN top!)
    marks.push({
      name: "inner tube left",
      tag: "line",
      cls: "qf-line",
      pts: [
        [173, 134],
        [173, 36],
      ],
    });
    marks.push({
      name: "inner tube right",
      tag: "line",
      cls: "qf-line",
      pts: [
        [187, 134],
        [187, 36],
      ],
    });
    // Outer water jacket
    marks.push({
      name: "water jacket",
      tag: "polygon",
      cls: "qf-thin",
      pts: [
        [160, 52],
        [200, 52],
        [200, 122],
        [160, 122],
      ],
    });
    // Counter-current cooling: water IN at bottom, water OUT at top
    marks.push({
      name: "water in arrow",
      tag: "line",
      cls: "qf-data",
      pts: [
        [118, 114],
        [158, 114],
      ],
      head: "end",
    });
    marks.push({
      name: "water out arrow",
      tag: "line",
      cls: "qf-data",
      pts: [
        [200, 62],
        [240, 62],
      ],
      head: "end",
    });
    // Heat arrow under flask
    marks.push({
      name: "heat arrow",
      tag: "line",
      cls: "qf-data2",
      pts: [
        [180, 204],
        [180, 186],
      ],
      head: "end",
    });
    words.push({ text: "Open top (no bung)", cls: "qf-strong", x: 180, y: 22, anchor: "middle" });
    words.push({ text: "Water out", cls: "qf-small", x: 246, y: 66, anchor: "start" });
    words.push({ text: "Water in", cls: "qf-small", x: 112, y: 118, anchor: "end" });
    words.push({ text: "Heat", cls: "qf-small", x: 180, y: 220, anchor: "middle" });
  } else {
    // Simple distillation: flask -> thermometer -> sloping condenser -> receiver
    marks.push({
      name: "distillation flask",
      tag: "circle",
      cls: "qf-box",
      pts: [[84, 152]],
      r: 22,
    });
    // Neck + sidearm
    marks.push({
      name: "flask neck",
      tag: "polyline",
      cls: "qf-line",
      pts: [
        [78, 130],
        [78, 66],
        [90, 66],
        [90, 130],
      ],
    });
    // Thermometer bulb at sidearm height
    marks.push({
      name: "thermometer stem",
      tag: "line",
      cls: "qf-data2",
      pts: [
        [84, 34],
        [84, 88],
      ],
    });
    // Sloping Liebig condenser inner tube
    marks.push({
      name: "condenser tube",
      tag: "line",
      cls: "qf-line",
      pts: [
        [90, 86],
        [258, 136],
      ],
      head: "end",
    });
    // Outer water jacket polygon around slope
    marks.push({
      name: "condenser jacket",
      tag: "polygon",
      cls: "qf-thin",
      pts: [
        [124, 84],
        [232, 116],
        [224, 140],
        [116, 108],
      ],
    });
    // Counter-current cooling: water IN at lower right, water OUT at upper left
    marks.push({
      name: "water in arrow",
      tag: "line",
      cls: "qf-data",
      pts: [
        [220, 166],
        [220, 140],
      ],
      head: "end",
    });
    marks.push({
      name: "water out arrow",
      tag: "line",
      cls: "qf-data",
      pts: [
        [136, 86],
        [136, 60],
      ],
      head: "end",
    });
    // Receiving beaker
    marks.push({
      name: "receiving beaker",
      tag: "polyline",
      cls: "qf-line",
      pts: [
        [264, 146],
        [264, 184],
        [308, 184],
        [308, 146],
      ],
    });
    // Heat arrow
    marks.push({
      name: "heat arrow",
      tag: "line",
      cls: "qf-data2",
      pts: [
        [84, 198],
        [84, 178],
      ],
      head: "end",
    });
    words.push({ text: "Thermometer", cls: "qf-small", x: 84, y: 24, anchor: "middle" });
    words.push({ text: "Water out", cls: "qf-small", x: 146, y: 58, anchor: "start" });
    words.push({ text: "Water in", cls: "qf-small", x: 220, y: 184, anchor: "middle" });
    words.push({ text: "Distillate", cls: "qf-small", x: 286, y: 202, anchor: "middle" });
    words.push({ text: "Heat", cls: "qf-small", x: 84, y: 214, anchor: "middle" });
  }

  return { marks, words };
}

export const apparatusStep: FigureKind<ApparatusStepBrief> = {
  kind: "apparatus-step",
  name: "a lab apparatus diagram",
  guide: `  apparatus-step:
    {"kind":"apparatus-step","mode":"gas-collection","gas":"CO₂","mr":44,"soluble":true,"method":"downward-delivery"}
    {"kind":"apparatus-step","mode":"condenser","setup":"reflux"}
    Verified lab apparatus: gas-collection checks Mr vs air (29) and water solubility; condenser enforces water IN at bottom and OUT at top (plus open top for reflux).`,
  read(raw) {
    const b = raw as Partial<ApparatusStepBrief>;
    if (b.mode === "condenser") {
      if (b.setup !== "reflux" && b.setup !== "distillation")
        return { problem: "condenser setup must be reflux or distillation" };
      return { brief: { kind: "apparatus-step", mode: "condenser", setup: b.setup } };
    }
    if (b.mode === "gas-collection") {
      if (typeof b.gas !== "string" || !b.gas.trim() || b.gas.trim().length > 8)
        return { problem: "gas must be 1–8 chars" };
      if (typeof b.mr !== "number" || !(b.mr >= 1 && b.mr <= 250))
        return { problem: "mr must be 1–250" };
      if (typeof b.soluble !== "boolean") return { problem: "soluble must be boolean" };
      if (
        b.method !== "over-water" &&
        b.method !== "downward-delivery" &&
        b.method !== "upward-delivery"
      )
        return { problem: "method must be over-water, downward-delivery or upward-delivery" };
      const check = verifyGasCollection(b.mr, b.soluble, b.method);
      if (!check.ok) return { problem: check.reason };
      return {
        brief: {
          kind: "apparatus-step",
          mode: "gas-collection",
          gas: b.gas.trim(),
          mr: b.mr,
          soluble: b.soluble,
          method: b.method,
        },
      };
    }
    return { problem: "mode must be gas-collection or condenser" };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const alt =
      b.mode === "condenser"
        ? b.setup === "reflux"
          ? "Heating under reflux apparatus with open top vertical Liebig condenser, cold water entering at the bottom and leaving at the top."
          : "Simple distillation apparatus with thermometer at the sidearm, sloping Liebig condenser with counter-current cooling water entering at the lower end, and receiving beaker."
        : `Gas collection apparatus collecting ${b.gas} (Mr = ${b.mr}) by ${b.method.replace("-", " ")}.`;
    return {
      svg: svgOf(H, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    const errs = heldToLayout(marks, words, d, t, "lab apparatus diagram");
    if (b.mode === "gas-collection") {
      const v = verifyGasCollection(b.mr, b.soluble, b.method);
      if (!v.ok) errs.push(v.reason);
    }
    return errs;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "Explain why ammonia (NH₃, Mr = 17, very soluble in water) is collected by upward delivery as shown rather than over water.",
      brief: {
        kind: "apparatus-step",
        mode: "gas-collection",
        gas: "NH₃",
        mr: 17,
        soluble: true,
        method: "upward-delivery",
      },
    },
    {
      subject: "chemistry",
      question:
        "State why the top of the reflux condenser must remain open and why cold water enters at the bottom of the jacket.",
      brief: { kind: "apparatus-step", mode: "condenser", setup: "reflux" },
    },
  ],
  random(rng) {
    const presets: ApparatusStepBrief[] = [
      {
        kind: "apparatus-step",
        mode: "gas-collection",
        gas: "O₂",
        mr: 32,
        soluble: false,
        method: "over-water",
      },
      {
        kind: "apparatus-step",
        mode: "gas-collection",
        gas: "CO₂",
        mr: 44,
        soluble: true,
        method: "downward-delivery",
      },
      {
        kind: "apparatus-step",
        mode: "gas-collection",
        gas: "NH₃",
        mr: 17,
        soluble: true,
        method: "upward-delivery",
      },
      { kind: "apparatus-step", mode: "condenser", setup: "reflux" },
      { kind: "apparatus-step", mode: "condenser", setup: "distillation" },
    ];
    return presets[Math.floor(rng() * presets.length)];
  },
};
