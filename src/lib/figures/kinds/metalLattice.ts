/**
 * Metallic bonding: a pure metal as a regular 3 × 3 grid of positive ions,
 * each a round stop with its charge inside, and exactly ions × charge
 * delocalised electrons, each a dot at its own place between the ions; or an
 * alloy, rows of atoms pushed out of line by two larger atoms of another
 * metal. The brief picks the metal from a table, so the charge is the metal's.
 * Nothing is written but the charges.
 */
import type { Pt } from "../figureCheck";
import { svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { canvasHeight } from "./linework";
import { centred, heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

/** The metals drawn, each with the charge on its ions. */
export const METALS: Record<string, 1 | 2 | 3> = { Li: 1, Na: 1, K: 1, Mg: 2, Ca: 2, Al: 3 };

export type MetalLatticeBrief = {
  kind: "metal-lattice";
  mode: "pure" | "alloy";
  /** For a pure metal: one of METALS. */
  metal?: string;
};

/** Ion to ion. */
const STEP = 84;
const ION = 21;
const DOT = 3.5;
const HOST = 25;
const LARGE = 34;

const chargeText = (n: number) => (n === 1 ? "+" : `${n}+`);

/**
 * Where the electrons go: the points half a step apart over the grid and a
 * half step round it, but the ions' own, taken farthest first from those
 * already taken, so any number up to 40 spreads evenly and no two share a place.
 */
function electronSpots(n: number): Pt[] {
  const free: Pt[] = [];
  for (let i = -1; i <= 5; i++)
    for (let j = -1; j <= 5; j++) if (i % 2 || j % 2) free.push([(i * STEP) / 2, (j * STEP) / 2]);
  const taken: Pt[] = [
    free.splice(
      free.findIndex(([x, y]) => x === STEP / 2 && y === STEP / 2),
      1,
    )[0],
  ];
  while (taken.length < n) {
    let best = 0;
    let far = -1;
    free.forEach(([x, y], k) => {
      const d = Math.min(...taken.map(([a, b]) => Math.hypot(x - a, y - b)));
      if (d > far + 1e-9) [best, far] = [k, d];
    });
    taken.push(free.splice(best, 1)[0]);
  }
  return taken;
}

/** The alloy's atoms about its middle: [x, y, larger]. Atoms beside the larger ones are pushed out of their rows. */
const ALLOY: [number, number, boolean][] = [
  ...[-96, -48, 0, 48, 96].map(
    (x) => [x, Math.abs(x) === 48 ? -52 : -44, false] as [number, number, boolean],
  ),
  [-100, 0, false],
  [-48, 0, true],
  [0, 0, false],
  [48, 0, true],
  [100, 0, false],
  ...[-96, -48, 0, 48, 96].map(
    (x) => [x, Math.abs(x) === 48 ? 52 : 44, false] as [number, number, boolean],
  ),
];
const SCALE = 1.36;

function layout(b: MetalLatticeBrief): { H: number; marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  if (b.mode === "alloy") {
    const H = canvasHeight(2 * (52 + HOST / SCALE) * SCALE + 24);
    ALLOY.forEach(([x, y, large], i) =>
      marks.push({
        name: large ? `larger atom ${i}` : `metal atom ${i}`,
        tag: "circle",
        cls: large ? "qf-dot" : "qf-box",
        pts: [[180 + x * SCALE, H / 2 + y * SCALE]],
        r: large ? LARGE : HOST,
      }),
    );
    return { H, marks, words };
  }
  const charge = METALS[b.metal!];
  const H = canvasHeight(3 * STEP + 2 * DOT + 24);
  const [ox, oy] = [180 - STEP, H / 2 - STEP];
  const text = chargeText(charge);
  const c = centred(text, "qf-strong");
  for (let r = 0; r < 3; r++)
    for (let k = 0; k < 3; k++) {
      const [x, y] = [ox + k * STEP, oy + r * STEP];
      marks.push({
        name: `ion ${3 * r + k + 1}`,
        tag: "circle",
        cls: "qf-box",
        pts: [[x, y]],
        r: ION,
      });
      words.push({
        text,
        cls: "qf-strong",
        x,
        y: y + c.drop,
        anchor: "middle",
        name: `charge on ion ${3 * r + k + 1}`,
      });
    }
  electronSpots(9 * charge).forEach(([x, y], i) =>
    marks.push({
      name: `electron ${i + 1}`,
      tag: "circle",
      cls: "qf-dot",
      pts: [[ox + x, oy + y]],
      r: DOT,
    }),
  );
  return { H, marks, words };
}

export const metalLattice: FigureKind<MetalLatticeBrief> = {
  kind: "metal-lattice",
  name: "metallic bonding or an alloy",
  guide:
    'mode: "pure" for a metal\'s regular lattice of positive ions in a sea of delocalised electrons, or "alloy" for rows of atoms pushed out of line by larger atoms of a second metal; metal: for "pure", one of Li, Na, K, Mg, Ca, Al (the website writes its ions\' charge in each and draws that many electrons per ion), left out for "alloy". Nothing else is written on the picture.',
  read(b, fits) {
    if (b.mode !== "pure" && b.mode !== "alloy") return { problem: 'needs mode "pure" or "alloy"' };
    let brief: MetalLatticeBrief;
    if (b.mode === "pure") {
      const metal = typeof b.metal === "string" ? b.metal.trim() : "";
      if (!METALS[metal])
        return { problem: `needs metal, one of ${Object.keys(METALS).join(", ")}` };
      brief = { kind: "metal-lattice", mode: "pure", metal };
    } else brief = { kind: "metal-lattice", mode: "alloy" };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const { H, marks, words } = layout(b);
    const svg = svgOf(H, [...marks.map(markSvg), ...words.map(wordSvg)]);
    if (b.mode === "alloy")
      return {
        svg,
        alt: "Three rows of metal atoms with two larger atoms of a different metal among them, pushing the rows out of line.",
      };
    const charge = METALS[b.metal!];
    return {
      svg,
      alt: `A metal lattice: nine positive ions in a regular square grid, each marked ${chargeText(charge)}, with ${9 * charge} delocalised electrons drawn as dots between them.`,
    };
  },
  check(b, d, t) {
    const { H, marks, words } = layout(b);
    const out = heldToLayout(marks, words, d, t, "metal lattice");
    if (d.H !== H) out.push(`The canvas is ${d.H} high; the lattice is ${H}`);
    // Counted off the drawing: the circles, what is written in them, and the dots between.
    const big = d.shapes.filter((s) => s.name === "circle" && s.cls === "qf-box");
    const dots = d.shapes.filter((s) => s.name === "circle" && s.cls === "qf-dot");
    const apart = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (b.mode === "alloy") {
      if (t.pieces().length) out.push("An alloy has nothing written on it");
      if (dots.length !== 2 || dots.some((s) => !big.every((h) => s.r > h.r)))
        out.push("The alloy needs two atoms larger than the rest");
      const all = [...big, ...dots];
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++)
          if (apart(all[i].at, all[j].at) < all[i].r + all[j].r - 0.5)
            out.push(`The atoms at ${t.at(all[i].at)} and ${t.at(all[j].at)} overlap`);
      const rows = new Set(big.map((s) => Math.round(s.at[1])));
      if (rows.size <= 3) out.push("The alloy's rows are not pushed out of line");
      return out;
    }
    const want = METALS[b.metal!];
    const charges = big.map((s) => {
      const inside = t.pieces().filter((p) => apart([p.x, p.y], s.at) < s.r);
      return inside.length === 1
        ? (({ "+": 1, "2+": 2, "3+": 3 } as Record<string, number>)[inside[0].text] ?? 0)
        : 0;
    });
    if (charges.some((q) => q !== want))
      out.push(`Every ion must have its charge, ${chargeText(want)}, written inside it`);
    const total = charges.reduce((s, q) => s + q, 0);
    if (dots.length !== total)
      out.push(
        `The drawing has ${dots.length} electrons; ${big.length} ions with these charges need ${total}`,
      );
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++)
        if (apart(dots[i].at, dots[j].at) < 4)
          out.push(`Two electrons share the place ${t.at(dots[i].at)}`);
      if (big.some((s) => apart(dots[i].at, s.at) < s.r + dots[i].r))
        out.push(`The electron at ${t.at(dots[i].at)} sits on an ion`);
    }
    return out;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "The diagram shows the structure of magnesium. Explain why magnesium has a higher melting point than sodium.",
      brief: { kind: "metal-lattice", mode: "pure", metal: "Mg" },
    },
    {
      subject: "chemistry",
      question:
        "The diagram shows the particles in an alloy. Explain why the alloy is harder than the pure metal.",
      brief: { kind: "metal-lattice", mode: "alloy" },
    },
    {
      subject: "chemistry",
      question:
        "The diagram shows the structure of aluminium. Explain why aluminium conducts electricity when it is solid.",
      brief: { kind: "metal-lattice", mode: "pure", metal: "Al" },
    },
  ],
  random(r) {
    if (r() < 0.25) return { kind: "metal-lattice", mode: "alloy" };
    // Mostly the table's metals, sometimes one it leaves out.
    const metals = [...Object.keys(METALS), "Fe", "Cu", "Xx"];
    return {
      kind: "metal-lattice",
      mode: "pure",
      metal: metals[Math.floor(r() * (r() < 0.9 ? 6 : metals.length))],
    };
  },
};
