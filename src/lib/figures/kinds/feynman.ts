/**
 * A Feynman particle-interaction diagram drawn cleanly with time running
 * upward: incoming particles enter from the bottom, a wavy exchange boson
 * connects the vertices, and outgoing particles leave at the top. Every
 * interaction is double-checked for exact conservation of charge Q, baryon
 * number B and electron lepton number Le at every vertex.
 */
import { ARROW_DEFS } from "../figure";
import type { Pt } from "../figureCheck";
import { svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type FeynmanInteraction =
  "beta-minus" | "beta-plus" | "electron-capture" | "em-repulsion" | "pair-production";

export type FeynmanBrief = {
  kind: "feynman";
  interaction: FeynmanInteraction;
  /** Hide the exchange boson label as "?" for exam recall questions. */
  hideBoson?: boolean;
};

type QuantumNums = { q: number; b: number; le: number };

const PARTICLE_Q: Record<string, QuantumNums> = {
  n: { q: 0, b: 1, le: 0 },
  p: { q: 1, b: 1, le: 0 },
  "e⁻": { q: -1, b: 0, le: 1 },
  "e⁺": { q: 1, b: 0, le: -1 },
  νₑ: { q: 0, b: 0, le: 1 },
  ν̄ₑ: { q: 0, b: 0, le: -1 },
  "W⁻": { q: -1, b: 0, le: 0 },
  "W⁺": { q: 1, b: 0, le: 0 },
  γ: { q: 0, b: 0, le: 0 },
};

type Spec = {
  boson: string;
  vertices: { in: string[]; out: string[] }[];
  caption: string;
};

const SPECS: Record<FeynmanInteraction, Spec> = {
  "beta-minus": {
    boson: "W⁻",
    vertices: [
      { in: ["n"], out: ["p", "W⁻"] },
      { in: ["W⁻"], out: ["e⁻", "ν̄ₑ"] },
    ],
    caption: "Beta-minus decay",
  },
  "beta-plus": {
    boson: "W⁺",
    vertices: [
      { in: ["p"], out: ["n", "W⁺"] },
      { in: ["W⁺"], out: ["e⁺", "νₑ"] },
    ],
    caption: "Beta-plus decay",
  },
  "electron-capture": {
    boson: "W⁺",
    vertices: [
      { in: ["p"], out: ["n", "W⁺"] },
      { in: ["e⁻", "W⁺"], out: ["νₑ"] },
    ],
    caption: "Electron capture",
  },
  "em-repulsion": {
    boson: "γ",
    vertices: [
      { in: ["e⁻"], out: ["e⁻", "γ"] },
      { in: ["e⁻", "γ"], out: ["e⁻"] },
    ],
    caption: "Electromagnetic repulsion",
  },
  "pair-production": {
    boson: "γ",
    vertices: [{ in: ["γ"], out: ["e⁻", "e⁺"] }],
    caption: "Pair production",
  },
};

/** Verify exact conservation of Q, B and Le at every vertex of an interaction. */
export function verifyVertexConservation(interaction: FeynmanInteraction): boolean {
  const spec = SPECS[interaction];
  for (const v of spec.vertices) {
    const sum = (ps: string[]) =>
      ps.reduce(
        (acc, p) => {
          const qn = PARTICLE_Q[p];
          return { q: acc.q + qn.q, b: acc.b + qn.b, le: acc.le + qn.le };
        },
        { q: 0, b: 0, le: 0 },
      );
    const a = sum(v.in);
    const b = sum(v.out);
    if (a.q !== b.q || a.b !== b.b || a.le !== b.le) return false;
  }
  return true;
}

/** Generate a wavy polyline between two endpoints for an exchange boson. */
function wavyPts(a: Pt, b: Pt, cycles = 5, amp = 6): Pt[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const steps = cycles * 4;
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const off = Math.sin(t * cycles * 2 * Math.PI) * amp;
    pts.push([a[0] + dx * t + nx * off, a[1] + dy * t + ny * off]);
  }
  return pts;
}

const H = 240;

function layout(b: FeynmanBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const spec = SPECS[b.interaction];
  const bosonLabel = b.hideBoson ? "?" : spec.boson;

  // Time arrow along far left
  marks.push({
    name: "time axis",
    tag: "line",
    cls: "qf-thin",
    pts: [
      [28, 198],
      [28, 42],
    ],
    head: "end",
  });
  words.push({ text: "time", cls: "qf-small", x: 28, y: 30, anchor: "middle" });

  if (b.interaction === "beta-minus" || b.interaction === "beta-plus") {
    const isMinus = b.interaction === "beta-minus";
    const v1: Pt = [128, 130];
    const v2: Pt = [228, 102];
    // Incoming baryon
    marks.push({
      name: "incoming baryon",
      tag: "line",
      cls: "qf-line",
      pts: [[94, 206], v1],
      head: "end",
    });
    // Outgoing baryon
    marks.push({
      name: "outgoing baryon",
      tag: "line",
      cls: "qf-line",
      pts: [v1, [94, 42]],
      head: "end",
    });
    // W boson
    marks.push({
      name: "exchange boson",
      tag: "polyline",
      cls: "qf-data",
      pts: wavyPts(v1, v2, 4, 6),
    });
    // Outgoing leptons from v2
    marks.push({
      name: "outgoing lepton 1",
      tag: "line",
      cls: "qf-line",
      pts: [v2, [274, 42]],
      head: "end",
    });
    marks.push({
      name: "outgoing lepton 2",
      tag: "line",
      cls: "qf-line",
      pts: [v2, [310, 128]],
      head: "end",
    });

    words.push({ text: isMinus ? "n" : "p", cls: "qf-strong", x: 82, y: 214, anchor: "end" });
    words.push({ text: isMinus ? "p" : "n", cls: "qf-strong", x: 82, y: 42, anchor: "end" });
    words.push({ text: bosonLabel, cls: "qf-strong", x: 176, y: 98, anchor: "middle" });
    words.push({ text: isMinus ? "e⁻" : "e⁺", cls: "qf-strong", x: 284, y: 42, anchor: "start" });
    words.push({ text: isMinus ? "ν̄ₑ" : "νₑ", cls: "qf-strong", x: 318, y: 132, anchor: "start" });
  } else if (b.interaction === "electron-capture" || b.interaction === "em-repulsion") {
    const isEc = b.interaction === "electron-capture";
    const v1: Pt = [132, 120];
    const v2: Pt = [232, 120];
    marks.push({
      name: "left incoming",
      tag: "line",
      cls: "qf-line",
      pts: [[86, 204], v1],
      head: "end",
    });
    marks.push({
      name: "left outgoing",
      tag: "line",
      cls: "qf-line",
      pts: [v1, [86, 38]],
      head: "end",
    });
    marks.push({
      name: "right incoming",
      tag: "line",
      cls: "qf-line",
      pts: [[278, 204], v2],
      head: "end",
    });
    marks.push({
      name: "right outgoing",
      tag: "line",
      cls: "qf-line",
      pts: [v2, [278, 38]],
      head: "end",
    });
    marks.push({
      name: "exchange boson",
      tag: "polyline",
      cls: "qf-data",
      pts: wavyPts(v1, v2, 4, 6),
    });

    words.push({ text: isEc ? "p" : "e⁻", cls: "qf-strong", x: 76, y: 210, anchor: "end" });
    words.push({ text: isEc ? "n" : "e⁻", cls: "qf-strong", x: 76, y: 40, anchor: "end" });
    words.push({ text: "e⁻", cls: "qf-strong", x: 288, y: 210, anchor: "start" });
    words.push({ text: isEc ? "νₑ" : "e⁻", cls: "qf-strong", x: 288, y: 40, anchor: "start" });
    words.push({ text: bosonLabel, cls: "qf-strong", x: 182, y: 102, anchor: "middle" });
  } else {
    // pair-production: photon from bottom -> e- and e+ leaving top
    const v: Pt = [184, 122];
    marks.push({
      name: "incoming photon",
      tag: "polyline",
      cls: "qf-data",
      pts: wavyPts([184, 206], v, 4, 6),
    });
    marks.push({
      name: "outgoing electron",
      tag: "line",
      cls: "qf-line",
      pts: [v, [118, 44]],
      head: "end",
    });
    marks.push({
      name: "outgoing positron",
      tag: "line",
      cls: "qf-line",
      pts: [v, [250, 44]],
      head: "end",
    });

    words.push({ text: bosonLabel, cls: "qf-strong", x: 204, y: 174, anchor: "start" });
    words.push({ text: "e⁻", cls: "qf-strong", x: 108, y: 42, anchor: "end" });
    words.push({ text: "e⁺", cls: "qf-strong", x: 260, y: 42, anchor: "start" });
  }

  return { marks, words };
}

const VALID: readonly FeynmanInteraction[] = [
  "beta-minus",
  "beta-plus",
  "electron-capture",
  "em-repulsion",
  "pair-production",
];

export const feynman: FigureKind<FeynmanBrief> = {
  kind: "feynman",
  name: "a Feynman diagram",
  guide: `  feynman:
    {"kind":"feynman","interaction":"beta-minus","hideBoson":false}
    Feynman diagram (time upward) with exact Q, B and Le vertex conservation. interaction: "beta-minus", "beta-plus", "electron-capture", "em-repulsion" or "pair-production".`,
  read(raw) {
    const b = raw as Partial<FeynmanBrief>;
    if (!VALID.includes(b.interaction as FeynmanInteraction))
      return { problem: `interaction must be one of ${VALID.join(", ")}` };
    const interaction = b.interaction as FeynmanInteraction;
    if (!verifyVertexConservation(interaction))
      return { problem: "quantum number conservation failed at a vertex" };
    return { brief: { kind: "feynman", interaction, hideBoson: !!b.hideBoson } };
  },
  draw(b) {
    const { marks, words } = layout(b);
    return {
      svg: svgOf(H, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `A Feynman diagram for ${SPECS[b.interaction].caption} with time upward${b.hideBoson ? " and the exchange boson hidden as a question mark" : ` mediated by a ${SPECS[b.interaction].boson} exchange particle`}.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    const errs = heldToLayout(marks, words, d, t, "Feynman diagram");
    if (!verifyVertexConservation(b.interaction))
      errs.push("Quantum number conservation failed at a vertex");
    return errs;
  },
  samples: [
    {
      subject: "physics",
      question:
        "The Feynman diagram represents beta-minus decay. Name the exchange particle labelled ? and explain how charge is conserved at the left-hand vertex.",
      brief: { kind: "feynman", interaction: "beta-minus", hideBoson: true },
    },
    {
      subject: "physics",
      question:
        "The Feynman diagram shows electron capture by a proton. State the exchange boson and the outgoing lepton.",
      brief: { kind: "feynman", interaction: "electron-capture", hideBoson: false },
    },
  ],
  random(rng) {
    return {
      kind: "feynman",
      interaction: VALID[Math.floor(rng() * VALID.length)],
      hideBoson: rng() < 0.4,
    };
  },
};
