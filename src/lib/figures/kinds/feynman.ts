/**
 * A Feynman diagram of a weak or electromagnetic interaction, time running up
 * the page: each particle a straight line with an arrow along it showing its
 * direction of travel (antiparticles too, the AQA way), coming in from the
 * bottom to a vertex or leaving it towards the top, and the exchange particle
 * a wavy line between the two vertices. The vertex that emits a W is drawn
 * lower, earlier, than the one that absorbs it. One particle may be hidden as
 * a letter the question asks about.
 */
import type { Pt } from "../figureCheck";
import type { FigureKind } from "./kind";
import { isAskedLetter } from "./checked";
import { toBox } from "./linework";
import { drawParts, partProblems, type Part } from "./parts";

export type FeynmanInteraction =
  | "beta-minus"
  | "beta-plus"
  | "electron-capture"
  | "electron-proton"
  | "neutrino-neutron"
  | "antineutrino-proton"
  | "em-repulsion";

/** Where a particle's line ends away from its vertex: its place on the card. */
export type Slot = "bottom left" | "top left" | "bottom right" | "top right" | "top middle";

export type FeynmanBrief = {
  kind: "feynman";
  interaction: FeynmanInteraction;
  /** The one particle shown as a letter: a place, or "boson" for the exchange particle; null for none. */
  hide: Slot | "boson" | null;
  /** The letter written in its place. */
  letter: string | null;
};

/** Charge, baryon number and (electron) lepton number of every particle the diagrams use. */
export const PARTICLES: Record<string, { q: number; b: number; l: number }> = {
  p: { q: 1, b: 1, l: 0 },
  n: { q: 0, b: 1, l: 0 },
  "e⁻": { q: -1, b: 0, l: 1 },
  "e⁺": { q: 1, b: 0, l: -1 },
  νₑ: { q: 0, b: 0, l: 1 },
  ν̄ₑ: { q: 0, b: 0, l: -1 },
  "W⁻": { q: -1, b: 0, l: 0 },
  "W⁺": { q: 1, b: 0, l: 0 },
  γ: { q: 0, b: 0, l: 0 },
};

type Line = { slot: Slot; particle: string; side: "left" | "right"; way: "in" | "out" };
type Spec = { boson: string; lines: Line[]; left: number; right: number };

const IN = (slot: Slot, particle: string, side: Line["side"]): Line => ({
  slot,
  particle,
  side,
  way: "in",
});
const OUT = (slot: Slot, particle: string, side: Line["side"]): Line => ({
  slot,
  particle,
  side,
  way: "out",
});

/**
 * Each interaction: its exchange particle, its lines, and the height of each
 * vertex (the emitter of a W is lower: earlier).
 */
export const SPECS: Record<FeynmanInteraction, Spec> = {
  "beta-minus": {
    boson: "W⁻",
    lines: [
      IN("bottom left", "n", "left"),
      OUT("top left", "p", "left"),
      OUT("top middle", "e⁻", "right"),
      OUT("top right", "ν̄ₑ", "right"),
    ],
    left: 144,
    right: 104,
  },
  "beta-plus": {
    boson: "W⁺",
    lines: [
      IN("bottom left", "p", "left"),
      OUT("top left", "n", "left"),
      OUT("top middle", "e⁺", "right"),
      OUT("top right", "νₑ", "right"),
    ],
    left: 144,
    right: 104,
  },
  "electron-capture": {
    boson: "W⁺",
    lines: [
      IN("bottom left", "p", "left"),
      OUT("top left", "n", "left"),
      IN("bottom right", "e⁻", "right"),
      OUT("top right", "νₑ", "right"),
    ],
    left: 136,
    right: 104,
  },
  "electron-proton": {
    boson: "W⁻",
    lines: [
      IN("bottom left", "p", "left"),
      OUT("top left", "n", "left"),
      IN("bottom right", "e⁻", "right"),
      OUT("top right", "νₑ", "right"),
    ],
    left: 104,
    right: 136,
  },
  "neutrino-neutron": {
    boson: "W⁻",
    lines: [
      IN("bottom left", "n", "left"),
      OUT("top left", "p", "left"),
      IN("bottom right", "νₑ", "right"),
      OUT("top right", "e⁻", "right"),
    ],
    left: 136,
    right: 104,
  },
  "antineutrino-proton": {
    boson: "W⁺",
    lines: [
      IN("bottom left", "p", "left"),
      OUT("top left", "n", "left"),
      IN("bottom right", "ν̄ₑ", "right"),
      OUT("top right", "e⁺", "right"),
    ],
    left: 136,
    right: 104,
  },
  "em-repulsion": {
    boson: "γ",
    lines: [
      IN("bottom left", "e⁻", "left"),
      OUT("top left", "e⁻", "left"),
      IN("bottom right", "e⁻", "right"),
      OUT("top right", "e⁻", "right"),
    ],
    left: 120,
    right: 120,
  },
};
const INTERACTIONS = Object.keys(SPECS) as FeynmanInteraction[];

const H = 240;
const VX = { left: 130, right: 230 } as const;
/** Where each place's line ends: below the vertices for a particle coming in, above for one going out. */
const ENDS: Record<Slot, Pt> = {
  "bottom left": [90, 206],
  "top left": [90, 34],
  "bottom right": [270, 206],
  "top right": [300, 34],
  "top middle": [194, 34],
};
const TIME = { x: 26, from: 200, to: 52 } as const;

/** A wavy line from a to b: whole waves, so it starts and ends on the straight line between them. */
function wavy(a: Pt, b: Pt, waves = 4, amp = 6): Pt[] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(dx, dy);
  const [nx, ny] = [-dy / len, dx / len];
  return Array.from({ length: waves * 8 + 1 }, (_, i) => {
    const t = i / (waves * 8);
    const off = Math.sin(t * waves * 2 * Math.PI) * amp;
    return [a[0] + dx * t + nx * off, a[1] + dy * t + ny * off] as Pt;
  });
}

const shown = (b: FeynmanBrief, slot: Slot | "boson", particle: string) =>
  b.hide === slot ? b.letter! : particle;

function layout(b: FeynmanBrief): Part[] {
  const spec = SPECS[b.interaction];
  const vertex = { left: [VX.left, spec.left] as Pt, right: [VX.right, spec.right] as Pt };
  const parts: Part[] = [
    {
      what: "time arrow",
      el: "line",
      cls: "qf-line",
      pts: [
        [TIME.x, TIME.from],
        [TIME.x, TIME.to],
      ],
      heads: "end",
    },
    {
      what: "time label",
      el: "text",
      cls: "qf-small",
      pts: [[TIME.x, TIME.to - 12]],
      anchor: "middle",
      lines: ["time"],
    },
  ];
  for (const l of spec.lines) {
    const v = vertex[l.side];
    const end = ENDS[l.slot];
    const mid: Pt = [(v[0] + end[0]) / 2, (v[1] + end[1]) / 2];
    const [from, to] = l.way === "in" ? [end, v] : [v, end];
    parts.push(
      {
        what: `${l.slot} line, arrow half`,
        el: "line",
        cls: "qf-line",
        pts: [from, mid],
        heads: "end",
      },
      { what: `${l.slot} line, plain half`, el: "line", cls: "qf-line", pts: [mid, to] },
    );
    const name = shown(b, l.slot, l.particle);
    parts.push({
      what: `${l.slot} particle`,
      el: "text",
      cls: b.hide === l.slot ? "qf-strong" : "qf-text",
      pts: [[end[0], l.way === "in" ? end[1] + 20 : end[1] - 10]],
      anchor: "middle",
      lines: [name],
    });
  }
  const wave = wavy(vertex.left, vertex.right);
  parts.push({ what: "exchange particle", el: "polyline", cls: "qf-data", pts: wave });
  // Its label on the upper side of the wave's middle.
  const [dx, dy] = [vertex.right[0] - vertex.left[0], vertex.right[1] - vertex.left[1]];
  const len = Math.hypot(dx, dy);
  const [ux, uy] = [dy / len, -dx / len];
  const mid: Pt = [(vertex.left[0] + vertex.right[0]) / 2, (vertex.left[1] + vertex.right[1]) / 2];
  parts.push({
    what: "exchange particle's label",
    el: "text",
    cls: b.hide === "boson" ? "qf-strong" : "qf-text",
    pts: [[mid[0] + ux * 20, mid[1] + uy * 20 + 5]],
    anchor: "middle",
    lines: [shown(b, "boson", spec.boson)],
  });
  return parts;
}

type Drawing = Parameters<FigureKind["check"]>[1];
type Tools = Parameters<FigureKind["check"]>[2];

/**
 * The interaction read back off the drawing: each particle line found from
 * its arrow, which way it travels, the symbol written at its free end, and
 * charge, baryon number and lepton number summed at each end of the wavy line.
 */
function measured(b: FeynmanBrief, d: Drawing, t: Tools): string[] {
  const out: string[] = [];
  const spec = SPECS[b.interaction];
  const wave = d.dataLines.filter((l) => l.cls === "qf-data");
  if (wave.length !== 1) return ["The diagram needs one wavy exchange line"];
  const w = wave[0].pts;
  const vertices = [w[0], w[w.length - 1]];
  const at = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= 1;
  const pieces = t.pieces();
  const nearestText = (p: Pt) =>
    pieces
      .map((l) => ({ l, gap: toBox(p, l.box) }))
      .filter((x) => x.gap <= 20)
      .sort((a, c) => a.gap - c.gap)[0]?.l.text;
  // The letter stands for the particle the interaction has in that place.
  const meaning = (text: string | undefined, slot: Slot | "boson") =>
    text !== undefined && b.hide === slot && text === b.letter
      ? slot === "boson"
        ? spec.boson
        : spec.lines.find((l) => l.slot === slot)!.particle
      : text;
  const lines: { far: Pt; vertex: number; way: "in" | "out"; particle: string }[] = [];
  for (const a of d.arrows) {
    const rest = d.segments.find(
      (s) =>
        s.cls === "qf-line" &&
        (at(s.seg[0], a.to) || at(s.seg[1], a.to)) &&
        !(at(s.seg[0], a.from) || at(s.seg[1], a.from)),
    );
    if (!rest) continue;
    const other = at(rest.seg[0], a.to) ? rest.seg[1] : rest.seg[0];
    const fromVertex = vertices.findIndex((v) => at(v, a.from));
    const toVertex = vertices.findIndex((v) => at(v, other));
    if (fromVertex < 0 && toVertex < 0) continue;
    const way = fromVertex >= 0 ? "out" : "in";
    const far = way === "out" ? other : a.from;
    const vertex = way === "out" ? fromVertex : toVertex;
    const v = vertices[vertex];
    if (way === "out" && !(far[1] < v[1] - 1))
      out.push(
        `The line leaving the vertex at ${t.at(v)} for ${t.at(far)} runs back in time: it must end higher up`,
      );
    if (way === "in" && !(far[1] > v[1] + 1))
      out.push(
        `The line coming into the vertex at ${t.at(v)} from ${t.at(far)} starts later than the vertex: it must start lower down`,
      );
    const slot = spec.lines.find(
      (l) => Math.hypot(ENDS[l.slot][0] - far[0], ENDS[l.slot][1] - far[1]) < 30,
    )?.slot;
    const read = meaning(nearestText(far), slot ?? "bottom left");
    if (!read || !PARTICLES[read]) {
      out.push(`The line ending at ${t.at(far)} has no particle symbol at its end`);
      continue;
    }
    lines.push({ far, vertex, way, particle: read });
  }
  const want = spec.lines.map((l) => l.particle).sort();
  const got = lines.map((l) => l.particle).sort();
  if (want.join(" ") !== got.join(" "))
    out.push(
      `The diagram's particles are ${got.join(", ")}; ${b.interaction} has ${want.join(", ")}`,
    );
  const boson = meaning(nearestText(w[Math.floor(w.length / 2)]), "boson");
  if (!boson || !PARTICLES[boson] || PARTICLES[boson].b || PARTICLES[boson].l) {
    out.push("The wavy line has no exchange particle written beside it");
    return out;
  }
  const sum = (v: number, way: "in" | "out") =>
    lines
      .filter((l) => l.vertex === v && l.way === way)
      .reduce(
        (s, l) => ({
          q: s.q + PARTICLES[l.particle].q,
          b: s.b + PARTICLES[l.particle].b,
          l: s.l + PARTICLES[l.particle].l,
        }),
        { q: 0, b: 0, l: 0 },
      );
  const change = [0, 1].map((v) => {
    const [i, o] = [sum(v, "in"), sum(v, "out")];
    return { q: i.q - o.q, b: i.b - o.b, l: i.l - o.l };
  });
  const q = PARTICLES[boson].q;
  change.forEach((c, v) => {
    if (c.b !== 0) out.push(`Baryon number is not conserved at the vertex at ${t.at(vertices[v])}`);
    if (c.l !== 0) out.push(`Lepton number is not conserved at the vertex at ${t.at(vertices[v])}`);
  });
  // The emitter gives the boson its charge; the absorber takes it back.
  const emitter = change.findIndex((c) => c.q === q);
  const absorber = 1 - emitter;
  if (emitter < 0 || change[absorber].q !== -q)
    out.push(`Charge is not conserved at the vertices with a ${boson} between them`);
  else if (q !== 0 && !(vertices[emitter][1] > vertices[absorber][1] + 1))
    out.push(
      `The ${boson} must be emitted before it is absorbed: its emitting vertex must be lower`,
    );
  return out;
}

const SLOTS: Slot[] = ["bottom left", "top left", "bottom right", "top right", "top middle"];

export const feynman: FigureKind<FeynmanBrief> = {
  kind: "feynman",
  name: "a Feynman diagram",
  guide:
    'a Feynman diagram, time running up the page, arrows showing each particle\'s direction of travel. interaction: "beta-minus", "beta-plus", "electron-capture" (W⁺ from the proton), "electron-proton" (an electron–proton collision, W⁻ from the electron), "neutrino-neutron", "antineutrino-proton" or "em-repulsion" (two electrons, a photon); the website draws its particles and exchange particle. hide: null, or the one particle the question asks about: "boson", or its place: "bottom left" or "top left" (the hadron, or the left electron), "bottom right" (not in a decay), "top middle" (a decay\'s electron or positron), "top right"; letter: one capital letter written in its place, other than W.',
  read(raw, fits) {
    if (!INTERACTIONS.includes(raw.interaction as FeynmanInteraction))
      return { problem: `needs interaction: one of ${INTERACTIONS.join(", ")}` };
    const interaction = raw.interaction as FeynmanInteraction;
    const hide = raw.hide ?? null;
    const places = SPECS[interaction].lines.map((l) => l.slot);
    if (hide !== null && hide !== "boson" && !places.includes(hide as Slot))
      return { problem: `needs hide: null, "boson" or one of ${places.join(", ")}` };
    const letter = typeof raw.letter === "string" ? raw.letter.trim() : null;
    if (hide !== null && !(isAskedLetter(letter) && /^[A-VX-Z]$/.test(letter)))
      return { problem: "needs a letter: one capital letter other than W" };
    const brief: FeynmanBrief = {
      kind: "feynman",
      interaction,
      hide: hide as FeynmanBrief["hide"],
      letter: hide === null ? null : letter,
    };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const spec = SPECS[b.interaction];
    const named = (ls: Line[]) => ls.map((l) => shown(b, l.slot, l.particle)).join(" and ");
    return {
      svg: drawParts(H, layout(b)),
      alt: `A Feynman diagram with time running up the page. ${named(spec.lines.filter((l) => l.way === "in"))} come${spec.lines.filter((l) => l.way === "in").length === 1 ? "s" : ""} in at the bottom; ${named(spec.lines.filter((l) => l.way === "out"))} leave at the top. A wavy line labelled ${shown(b, "boson", spec.boson)} joins the two vertices.`,
    };
  },
  check(b, d, t) {
    const out: string[] = [];
    if (d.H !== H) out.push(`The canvas is ${d.H} high; the diagram is ${H}`);
    out.push(...measured(b, d, t));
    out.push(...partProblems(layout(b), d, t));
    return out;
  },
  samples: [
    {
      subject: "physics",
      question:
        "The diagram shows beta-minus decay. Name the exchange particle X and show that charge is conserved at each vertex.",
      brief: { kind: "feynman", interaction: "beta-minus", hide: "boson", letter: "X" },
    },
    {
      subject: "physics",
      question:
        "The diagram shows electron capture. Identify the particle Y and state the interaction responsible.",
      options: [
        "an electron neutrino, weak",
        "an electron antineutrino, weak",
        "a positron, electromagnetic",
        "a photon, electromagnetic",
      ],
      brief: { kind: "feynman", interaction: "electron-capture", hide: "top right", letter: "Y" },
    },
    {
      subject: "physics",
      question:
        "An electron antineutrino interacts with a proton, as shown. Identify particle X and show that lepton number is conserved.",
      brief: { kind: "feynman", interaction: "antineutrino-proton", hide: "top left", letter: "X" },
    },
  ],
  random(r) {
    const interaction = INTERACTIONS[Math.floor(r() * INTERACTIONS.length)];
    const places = [...SLOTS, "boson", null, null] as (Slot | "boson" | null)[];
    const hide = places[Math.floor(r() * places.length)];
    return {
      kind: "feynman",
      interaction,
      hide,
      letter: hide ? ["X", "Y", "P"][Math.floor(r() * 3)] : null,
    };
  },
};
