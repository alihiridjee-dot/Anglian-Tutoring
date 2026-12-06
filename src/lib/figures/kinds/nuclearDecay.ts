/**
 * A short decay chain on an N–Z chart: neutron number N up, proton number Z
 * across, one dot per nuclide on whole-number grid points and an arrow for
 * each decay. The brief names a real radioactive nuclide and how many steps
 * to follow; the code follows its real chain from a table, so no nuclide can
 * decay in a way it doesn't. Any nuclide's name, and any decay's symbol, may
 * be hidden as a letter the question asks about.
 */
import type { Box, Pt } from "../figureCheck";
import type { FigureKind } from "./kind";
import { isAskedLetter } from "./checked";
import { placeLabels, type Placed } from "./batchPhysicsB";
import { toBox, type Seg } from "./linework";
import { drawParts, partProblems, type Part } from "./parts";

export type DecayMode = "alpha" | "beta-minus" | "beta-plus";

export type NuclearDecayBrief = {
  kind: "nuclear-decay";
  /** A radioactive nuclide from the table, as "U-238". */
  start: string;
  /** How many decays to follow down its real chain: 1 to 3. */
  steps: number;
  /** Nuclides written as a letter, by place in the chain: "0" the start, "1" after the first decay. */
  letters: Record<string, string>;
  /** Decays whose symbol is written as a letter, by step: "1" the first decay. */
  decayLetters: Record<string, string>;
};

type Nuclide = { name: string; z: number; a: number; mode: DecayMode | null };

/**
 * Real nuclides and how each decays (its main mode); null marks the end of a
 * chain here: stable, or a branch the chart doesn't follow (Bi-212, Th-229, Ac-227).
 */
export const NUCLIDES: Nuclide[] = [
  ["H-3", 1, 3, "beta-minus"],
  ["He-3", 2, 3, null],
  ["C-14", 6, 14, "beta-minus"],
  ["N-14", 7, 14, null],
  ["C-11", 6, 11, "beta-plus"],
  ["B-11", 5, 11, null],
  ["N-13", 7, 13, "beta-plus"],
  ["C-13", 6, 13, null],
  ["O-15", 8, 15, "beta-plus"],
  ["N-15", 7, 15, null],
  ["F-18", 9, 18, "beta-plus"],
  ["O-18", 8, 18, null],
  ["Na-22", 11, 22, "beta-plus"],
  ["Ne-22", 10, 22, null],
  ["K-40", 19, 40, "beta-minus"],
  ["Ca-40", 20, 40, null],
  ["Co-60", 27, 60, "beta-minus"],
  ["Ni-60", 28, 60, null],
  ["Sr-90", 38, 90, "beta-minus"],
  ["Y-90", 39, 90, "beta-minus"],
  ["Zr-90", 40, 90, null],
  ["Tc-99", 43, 99, "beta-minus"],
  ["Ru-99", 44, 99, null],
  ["I-131", 53, 131, "beta-minus"],
  ["Xe-131", 54, 131, null],
  ["Cs-137", 55, 137, "beta-minus"],
  ["Ba-137", 56, 137, null],
  // The uranium-238 series, down to stable lead-206.
  ["U-238", 92, 238, "alpha"],
  ["Th-234", 90, 234, "beta-minus"],
  ["Pa-234", 91, 234, "beta-minus"],
  ["U-234", 92, 234, "alpha"],
  ["Th-230", 90, 230, "alpha"],
  ["Ra-226", 88, 226, "alpha"],
  ["Rn-222", 86, 222, "alpha"],
  ["Po-218", 84, 218, "alpha"],
  ["Pb-214", 82, 214, "beta-minus"],
  ["Bi-214", 83, 214, "beta-minus"],
  ["Po-214", 84, 214, "alpha"],
  ["Pb-210", 82, 210, "beta-minus"],
  ["Bi-210", 83, 210, "beta-minus"],
  ["Po-210", 84, 210, "alpha"],
  ["Pb-206", 82, 206, null],
  // The thorium-232 series' first steps.
  ["Th-232", 90, 232, "alpha"],
  ["Ra-228", 88, 228, "beta-minus"],
  ["Ac-228", 89, 228, "beta-minus"],
  ["Th-228", 90, 228, "alpha"],
  ["Ra-224", 88, 224, "alpha"],
  ["Rn-220", 86, 220, "alpha"],
  ["Po-216", 84, 216, "alpha"],
  ["Pb-212", 82, 212, "beta-minus"],
  ["Bi-212", 83, 212, null],
  ["Am-241", 95, 241, "alpha"],
  ["Np-237", 93, 237, "alpha"],
  ["Pa-233", 91, 233, "beta-minus"],
  ["U-233", 92, 233, "alpha"],
  ["Th-229", 90, 229, null],
  ["Pu-239", 94, 239, "alpha"],
  ["U-235", 92, 235, "alpha"],
  ["Th-231", 90, 231, "beta-minus"],
  ["Pa-231", 91, 231, "alpha"],
  ["Ac-227", 89, 227, null],
].map(([name, z, a, mode]) => ({
  name: name as string,
  z: z as number,
  a: a as number,
  mode: mode as DecayMode | null,
}));

/** What each decay does to Z and N, and its symbol. */
export const DECAY: Record<DecayMode, { dz: number; dn: number; symbol: string }> = {
  alpha: { dz: -2, dn: -2, symbol: "α" },
  "beta-minus": { dz: 1, dn: -1, symbol: "β⁻" },
  "beta-plus": { dz: -1, dn: 1, symbol: "β⁺" },
};

const byName = new Map(NUCLIDES.map((n) => [n.name, n]));
const byZA = (z: number, a: number) => NUCLIDES.find((n) => n.z === z && n.a === a);

/** The real chain from a nuclide, `steps` decays long, or null when it ends sooner. */
export function decayChain(start: string, steps: number): Nuclide[] | null {
  const first = byName.get(start);
  if (!first) return null;
  const out = [first];
  for (let i = 0; i < steps; i++) {
    const n = out[out.length - 1];
    if (!n.mode) return null;
    const next = byZA(n.z + DECAY[n.mode].dz, n.a + DECAY[n.mode].dz + DECAY[n.mode].dn);
    if (!next) return null;
    out.push(next);
  }
  return out;
}

/** How many decays the table follows from a nuclide, up to 3. */
const stepsFrom = (start: string) => [3, 2, 1, 0].find((s) => decayChain(start, s) !== null) ?? 0;

const H = 220;
const AXIS = { x: 44, top: 22, y: 184, right: 326 } as const;
/** Where the outermost grid values sit: one whole unit inside each end. */
const PLOT = { right: 316, top: 30 } as const;
const TICK = 5;

/** The chart's scales: whole units of Z across and N up, one unit of room round the chain. */
function scales(chain: Nuclide[]) {
  const zs = chain.map((c) => c.z);
  const ns = chain.map((c) => c.a - c.z);
  const [z0, z1] = [Math.min(...zs) - 1.6, Math.max(...zs) + 1];
  const [n0, n1] = [Math.min(...ns) - 1.6, Math.max(...ns) + 1];
  return {
    zs,
    ns,
    z0,
    z1,
    n0,
    n1,
    x: (z: number) => AXIS.x + ((z - z0) / (z1 - z0)) * (PLOT.right - AXIS.x),
    y: (n: number) => AXIS.y - ((n - n0) / (n1 - n0)) * (AXIS.y - PLOT.top),
  };
}

/** How near a line comes to a box. */
const gapTo = ([a, c]: Seg, box: Box) =>
  Math.min(
    ...Array.from({ length: 11 }, (_, k) =>
      toBox([a[0] + ((c[0] - a[0]) * k) / 10, a[1] + ((c[1] - a[1]) * k) / 10], box),
    ),
  );

const nameOf = (b: NuclearDecayBrief, chain: Nuclide[], i: number) =>
  b.letters[String(i)] ?? chain[i].name;
const symbolOf = (b: NuclearDecayBrief, chain: Nuclide[], step: number) =>
  b.decayLetters[String(step)] ?? DECAY[chain[step - 1].mode!].symbol;

function layout(b: NuclearDecayBrief): Part[] {
  const chain = decayChain(b.start, b.steps)!;
  const s = scales(chain);
  const parts: Part[] = [
    {
      what: "N axis",
      el: "line",
      cls: "qf-line",
      pts: [
        [AXIS.x, AXIS.top],
        [AXIS.x, AXIS.y],
      ],
    },
    {
      what: "Z axis",
      el: "line",
      cls: "qf-line",
      pts: [
        [AXIS.x, AXIS.y],
        [AXIS.right, AXIS.y],
      ],
    },
    {
      what: "N axis title",
      el: "text",
      cls: "qf-text",
      pts: [[AXIS.x, 16]],
      anchor: "middle",
      lines: ["N"],
    },
    {
      what: "Z axis title",
      el: "text",
      cls: "qf-text",
      pts: [[AXIS.right + 8, AXIS.y + 5]],
      anchor: "start",
      lines: ["Z"],
    },
  ];
  const strokes: Seg[] = [
    [
      [AXIS.x, AXIS.top],
      [AXIS.x, AXIS.y],
    ],
    [
      [AXIS.x, AXIS.y],
      [AXIS.right, AXIS.y],
    ],
  ];
  // A tick at every whole unit; numbers only at the lowest and highest values plotted.
  for (let z = Math.ceil(s.z0); z <= s.z1; z++) {
    const x = s.x(z);
    parts.push({
      what: `tick at Z = ${z}`,
      el: "line",
      cls: "qf-line",
      pts: [
        [x, AXIS.y],
        [x, AXIS.y + TICK],
      ],
    });
    if (z === Math.min(...s.zs) || z === Math.max(...s.zs))
      parts.push({
        what: `Z tick number ${z}`,
        el: "text",
        cls: "qf-small",
        pts: [[x, AXIS.y + 20]],
        anchor: "middle",
        lines: [String(z)],
      });
  }
  for (let n = Math.ceil(s.n0); n <= s.n1; n++) {
    const y = s.y(n);
    parts.push({
      what: `tick at N = ${n}`,
      el: "line",
      cls: "qf-line",
      pts: [
        [AXIS.x - TICK, y],
        [AXIS.x, y],
      ],
    });
    if (n === Math.min(...s.ns) || n === Math.max(...s.ns))
      parts.push({
        what: `N tick number ${n}`,
        el: "text",
        cls: "qf-small",
        pts: [[AXIS.x - 9, y + 5]],
        anchor: "end",
        lines: [String(n)],
      });
  }
  // Grid lines only through the values a nuclide sits on.
  for (const z of new Set(s.zs))
    parts.push({
      what: `grid line at Z = ${z}`,
      el: "line",
      cls: "qf-thin",
      pts: [
        [s.x(z), PLOT.top - 4],
        [s.x(z), AXIS.y],
      ],
    });
  for (const n of new Set(s.ns))
    parts.push({
      what: `grid line at N = ${n}`,
      el: "line",
      cls: "qf-thin",
      pts: [
        [AXIS.x, s.y(n)],
        [PLOT.right + 4, s.y(n)],
      ],
    });

  const dots: Pt[] = chain.map((c) => [s.x(c.z), s.y(c.a - c.z)]);
  const mids: Pt[] = [];
  const arrows: Seg[] = [];
  for (let i = 1; i < chain.length; i++) {
    const [p, q] = [dots[i - 1], dots[i]];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ux, uy] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const from: Pt = [p[0] + ux * 8, p[1] + uy * 8];
    const to: Pt = [q[0] - ux * 8, q[1] - uy * 8];
    parts.push({
      what: `decay ${i} arrow (${chain[i - 1].mode})`,
      el: "line",
      cls: "qf-line",
      pts: [from, to],
      heads: "end",
    });
    strokes.push([from, to]);
    arrows.push([from, to]);
    mids.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
  }
  chain.forEach((c, i) =>
    parts.push({
      what: `dot for ${nameOf(b, chain, i)}`,
      el: "circle",
      cls: "qf-dot",
      pts: [dots[i]],
      r: 5,
    }),
  );
  const fixed: Placed[] = parts
    .filter((p) => p.el === "text")
    .map(
      (p) =>
        ({
          text: p.lines.join(" "),
          cls: p.cls,
          x: p.pts[0][0],
          y: p.pts[0][1],
          anchor: p.anchor,
        }) as Placed,
    );
  const labels = placeLabels(
    [
      ...mids.map((m, i) => ({
        text: symbolOf(b, chain, i + 1),
        cls: (b.decayLetters[String(i + 1)] ? "qf-strong" : "qf-text") as Placed["cls"],
        at: m,
        // Nearer its own arrow than any other, so it can't be read as another decay's.
        ok: (box: Box) =>
          arrows.every((a, j) => j === i || gapTo(arrows[i], box) + 3 < gapTo(a, box)),
      })),
      ...chain.map((c, i) => ({
        text: nameOf(b, chain, i),
        cls: (b.letters[String(i)] ? "qf-strong" : "qf-text") as Placed["cls"],
        at: dots[i],
      })),
    ],
    strokes,
    dots,
    { x0: AXIS.x + 2, y0: 4, x1: 356, y1: AXIS.y - 2 },
    fixed,
  );
  labels.forEach((l, i) =>
    parts.push({
      what: i < mids.length ? `label for decay ${i + 1}` : `label for nuclide ${i - mids.length}`,
      el: "text",
      cls: l.cls,
      pts: [[l.x, l.y]],
      anchor: l.anchor,
      lines: [l.text],
    }),
  );
  return parts;
}

/** Superscript and plain digits read as a number. */
const numberOf = (s: string) => (/^\d+$/.test(s) ? Number(s) : null);
const centre = (b: { x0: number; y0: number; x1: number; y1: number }): Pt => [
  (b.x0 + b.x1) / 2,
  (b.y0 + b.y1) / 2,
];

/**
 * The chain read back off the drawing: Z and N of each dot from the numbered
 * ticks, and each arrow's change in Z and N against what its decay must do.
 */
function measured(
  b: NuclearDecayBrief,
  d: Parameters<FigureKind["check"]>[1],
  t: Parameters<FigureKind["check"]>[2],
) {
  const out: string[] = [];
  const chain = decayChain(b.start, b.steps)!;
  const numbers = t.pieces().filter((p) => p.cls === "qf-small" && numberOf(p.text) !== null);
  const zTicks = numbers.filter((p) => p.anchor === "middle").map((p) => [p.x, numberOf(p.text)!]);
  const nTicks = numbers
    .filter((p) => p.anchor === "end")
    .map((p) => [centre(p.box)[1], numberOf(p.text)!]);
  if (zTicks.length < 2 || nTicks.length < 2)
    return ["The chart needs two numbered ticks on each axis"];
  const scale =
    ([[p1, v1], [p2, v2]]: number[][]) =>
    (p: number) =>
      v1 + ((p - p1) * (v2 - v1)) / (p2 - p1);
  const zOf = scale(zTicks);
  const nOf = scale(nTicks);
  const dots = d.shapes
    .filter((s) => s.name === "circle" && s.cls === "qf-dot")
    .map((s) => ({ at: s.at, z: zOf(s.at[0]), n: nOf(s.at[1]) }));
  for (const dot of dots)
    if (Math.abs(dot.z - Math.round(dot.z)) > 0.05 || Math.abs(dot.n - Math.round(dot.n)) > 0.05)
      out.push(
        `A nuclide at ${t.at(dot.at)} reads as Z = ${t.fmt(dot.z)}, N = ${t.fmt(dot.n)}: not on whole numbers`,
      );
  const found = chain.map((c) =>
    dots.find((dot) => Math.abs(dot.z - c.z) <= 0.05 && Math.abs(dot.n - (c.a - c.z)) <= 0.05),
  );
  chain.forEach((c, i) => {
    if (!found[i]) out.push(`No dot reads as ${c.name} (Z = ${c.z}, N = ${c.a - c.z})`);
  });
  if (dots.length !== chain.length)
    out.push(`The chart has ${dots.length} nuclides; the chain has ${chain.length}`);
  const texts = t
    .pieces()
    .filter((p) => numberOf(p.text) === null && p.text !== "N" && p.text !== "Z");
  const names = new Set(chain.map((_, i) => nameOf(b, chain, i)));
  const symbols = new Set([
    ...Object.values(DECAY).map((m) => m.symbol),
    ...Object.values(b.decayLetters),
  ]);
  // A name is the one nearest its dot among the names; a symbol, nearest its arrow among the symbols.
  const nearestText = (along: Pt[], among: Set<string>) =>
    texts
      .filter((l) => among.has(l.text))
      .map((l) => ({ l, gap: Math.min(...along.map((p) => toBox(p, l.box))) }))
      .sort((a, b) => a.gap - b.gap)[0]?.l;
  const drawn: { step: number; sym: string; from: Pt; to: Pt }[] = [];
  chain.forEach((c, i) => {
    const dot = found[i];
    if (!dot) return;
    const want = nameOf(b, chain, i);
    if (nearestText([dot.at], names)?.text !== want)
      out.push(`The label nearest ${want}'s dot is not "${want}"`);
    if (i === 0) return;
    const prev = found[i - 1];
    if (!prev) return;
    const arrow = d.arrows.find(
      (a) =>
        Math.hypot(a.from[0] - prev.at[0], a.from[1] - prev.at[1]) < 12 &&
        Math.hypot(a.to[0] - dot.at[0], a.to[1] - dot.at[1]) < 12,
    );
    if (!arrow) {
      out.push(`No arrow runs from ${nameOf(b, chain, i - 1)} to ${want}`);
      return;
    }
    const mode = chain[i - 1].mode!;
    const [dz, dn] = [Math.round(dot.z - prev.z), Math.round(dot.n - prev.n)];
    if (dz !== DECAY[mode].dz || dn !== DECAY[mode].dn)
      out.push(
        `Decay ${i} changes Z by ${dz} and N by ${dn}; ${mode} changes them by ${DECAY[mode].dz} and ${DECAY[mode].dn}`,
      );
    drawn.push({ step: i, sym: symbolOf(b, chain, i), from: arrow.from, to: arrow.to });
  });
  // Each symbol belongs to the arrow it sits nearest: it must be that decay's, and every arrow has one.
  const toArrow = (box: Box, a: (typeof drawn)[number]) => gapTo([a.from, a.to], box);
  const labelled = new Set<number>();
  for (const l of texts.filter((l) => symbols.has(l.text))) {
    const near = [...drawn].sort((a, c) => toArrow(l.box, a) - toArrow(l.box, c))[0];
    if (!near) continue;
    if (near.sym !== l.text)
      out.push(`"${l.text}" sits by decay ${near.step}'s arrow, which is ${near.sym}`);
    else labelled.add(near.step);
  }
  for (const a of drawn)
    if (!labelled.has(a.step)) out.push(`Decay ${a.step}'s arrow has no "${a.sym}" beside it`);
  return out;
}

export const nuclearDecay: FigureKind<NuclearDecayBrief> = {
  kind: "nuclear-decay",
  name: "an N–Z nuclear decay chart",
  guide:
    'a chart of neutron number N against proton number Z with a short decay chain. start: a radioactive nuclide, one of H-3, C-14, C-11, N-13, O-15, F-18, Na-22, K-40, Co-60, Sr-90, Y-90, Tc-99, I-131, Cs-137, Am-241, Np-237, Pu-239, U-235, U-238 or any nuclide of its series down to Po-210, Th-232 or its series down to Pb-212; steps: 1 to 3 decays to follow. The website follows the real chain (U-238 decays by alpha to Th-234, then beta-minus) and plots each nuclide on whole numbers; a chain ending sooner is refused (Co-60 decays once, to stable Ni-60). letters: {} or a letter for each nuclide the question asks about, by place ("0" the start, "1" after one decay: {"1": "X"}); decayLetters: {} or a letter for each decay whose type is asked ({"2": "P"}). Not N or Z.',
  read(raw, fits) {
    if (typeof raw.start !== "string" || !byName.get(raw.start.trim())?.mode)
      return { problem: 'needs start: a radioactive nuclide from the list, as "U-238"' };
    const start = raw.start.trim();
    const steps = raw.steps;
    if (!Number.isInteger(steps) || (steps as number) < 1 || (steps as number) > 3)
      return { problem: "needs steps: 1 to 3" };
    if ((steps as number) > stepsFrom(start))
      return {
        problem: `${start}'s chain ends after ${stepsFrom(start)} decay${stepsFrom(start) === 1 ? "" : "s"}`,
      };
    const used = new Set<string>();
    const lettersOf = (v: unknown, keys: string[], what: string) => {
      if (v === undefined) return {};
      if (!v || typeof v !== "object" || Array.isArray(v))
        return `needs ${what}: {} or letters by place`;
      const out: Record<string, string> = {};
      for (const [k, l] of Object.entries(v)) {
        if (!keys.includes(k)) return `${what} has a place "${k}" the chain doesn't have`;
        const letter = typeof l === "string" ? l.trim() : l;
        if (
          !isAskedLetter(letter) ||
          !/^[A-Z]$/.test(letter) ||
          letter === "N" ||
          letter === "Z" ||
          used.has(letter)
        )
          return `${what} needs a different capital letter for each (not N or Z)`;
        used.add(letter);
        out[k] = letter;
      }
      return out;
    };
    const n = steps as number;
    const letters = lettersOf(
      raw.letters,
      Array.from({ length: n + 1 }, (_, i) => String(i)),
      "letters",
    );
    if (typeof letters === "string") return { problem: letters };
    const decayLetters = lettersOf(
      raw.decayLetters,
      Array.from({ length: n }, (_, i) => String(i + 1)),
      "decayLetters",
    );
    if (typeof decayLetters === "string") return { problem: decayLetters };
    const brief: NuclearDecayBrief = {
      kind: "nuclear-decay",
      start,
      steps: n,
      letters,
      decayLetters,
    };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const chain = decayChain(b.start, b.steps)!;
    const names = chain.map((_, i) => nameOf(b, chain, i));
    const decays = chain.slice(1).map((_, i) => symbolOf(b, chain, i + 1));
    return {
      svg: drawParts(H, layout(b)),
      alt: `A graph of neutron number N against proton number Z. ${chain.length} nuclides are plotted, joined by decay arrows in turn: ${names.join(", then ")}. The arrows are labelled ${decays.join(", ")}.`,
    };
  },
  check(b, d, t) {
    const out: string[] = [];
    if (d.H !== H) out.push(`The canvas is ${d.H} high; the chart is ${H}`);
    out.push(...measured(b, d, t));
    out.push(...partProblems(layout(b), d, t));
    return out;
  },
  samples: [
    {
      subject: "physics",
      question:
        "The graph shows the first two decays in the uranium-238 decay series. Identify nuclide X and name the type of decay labelled P.",
      brief: {
        kind: "nuclear-decay",
        start: "U-238",
        steps: 2,
        letters: { "2": "X" },
        decayLetters: { "2": "P" },
      },
    },
    {
      subject: "physics",
      question:
        "Fluorine-18 is used in PET scans. The graph shows how its nucleus changes when it decays. Write the nuclear equation for this decay and identify the particle emitted.",
      options: ["an alpha particle", "an electron", "a positron", "a gamma ray"],
      brief: {
        kind: "nuclear-decay",
        start: "F-18",
        steps: 1,
        letters: {},
        decayLetters: { "1": "P" },
      },
    },
    {
      subject: "physics",
      question:
        "Radon-222 decays in three steps to nuclide Y. Use the graph to find the proton number and nucleon number of Y.",
      brief: {
        kind: "nuclear-decay",
        start: "Rn-222",
        steps: 3,
        letters: { "3": "Y" },
        decayLetters: {},
      },
    },
  ],
  random(r) {
    const starts = NUCLIDES.filter((n) => n.mode);
    const start = starts[Math.floor(r() * starts.length)].name;
    const steps = 1 + Math.floor(r() * Math.max(1, stepsFrom(start)));
    const letters: Record<string, string> = {};
    const decayLetters: Record<string, string> = {};
    const pool = ["W", "X", "Y", "V"];
    for (let i = 0; i <= steps; i++) if (r() < 0.3) letters[String(i)] = pool[i];
    for (let i = 1; i <= steps; i++)
      if (r() < 0.3) decayLetters[String(i)] = ["P", "Q", "R"][i - 1];
    return { kind: "nuclear-decay", start, steps: r() < 0.05 ? 4 : steps, letters, decayLetters };
  },
};
