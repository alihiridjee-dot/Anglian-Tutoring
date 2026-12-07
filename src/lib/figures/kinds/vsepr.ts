/**
 * The shape of a molecule or ion, as an exam draws it: the atoms as bold
 * letters, each bond a line (a double bond two lines) in the plane of the
 * page, a solid wedge coming out of it or a hashed wedge going into it, and
 * each lone pair two dots. The brief picks a species from a table the code
 * holds, so the atoms, pairs, bond orders, charge and bond angle always agree;
 * the angle arc spans two bonds that lie in the plane of the page, drawn at
 * that angle, so the number written on it is the angle the picture shows.
 */
import type { Pt } from "../figureCheck";
import { svgOf } from "../figureSvg";
import { isAskedLetter } from "./checked";
import type { FigureKind } from "./kind";
import { canvasHeight } from "./linework";
import { boxOf, centred, heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

/** One species: its atoms, its pairs round the central atom, and the angle an exam gives. */
export type Species = {
  central: string;
  outer: string;
  bondingPairs: number;
  lonePairs: number;
  /** Every bond's order: 1, or 2 for CO₂ and SO₂'s double bonds. */
  order: 1 | 2;
  /** The ion's charge: 0, or +1 for NH₄⁺ and H₃O⁺. */
  charge: 0 | 1;
  /** The bond angle an exam gives, in degrees: the one marked on the picture. */
  angle: number;
};

/** The species the website draws, by formula. */
export const SPECIES: Record<string, Species> = {
  "BeCl₂": {
    central: "Be",
    outer: "Cl",
    bondingPairs: 2,
    lonePairs: 0,
    order: 1,
    charge: 0,
    angle: 180,
  },
  "CO₂": {
    central: "C",
    outer: "O",
    bondingPairs: 2,
    lonePairs: 0,
    order: 2,
    charge: 0,
    angle: 180,
  },
  "BF₃": {
    central: "B",
    outer: "F",
    bondingPairs: 3,
    lonePairs: 0,
    order: 1,
    charge: 0,
    angle: 120,
  },
  "BCl₃": {
    central: "B",
    outer: "Cl",
    bondingPairs: 3,
    lonePairs: 0,
    order: 1,
    charge: 0,
    angle: 120,
  },
  "SO₂": {
    central: "S",
    outer: "O",
    bondingPairs: 2,
    lonePairs: 1,
    order: 2,
    charge: 0,
    angle: 119,
  },
  "CH₄": {
    central: "C",
    outer: "H",
    bondingPairs: 4,
    lonePairs: 0,
    order: 1,
    charge: 0,
    angle: 109.5,
  },
  "SiH₄": {
    central: "Si",
    outer: "H",
    bondingPairs: 4,
    lonePairs: 0,
    order: 1,
    charge: 0,
    angle: 109.5,
  },
  "CCl₄": {
    central: "C",
    outer: "Cl",
    bondingPairs: 4,
    lonePairs: 0,
    order: 1,
    charge: 0,
    angle: 109.5,
  },
  "NH₄⁺": {
    central: "N",
    outer: "H",
    bondingPairs: 4,
    lonePairs: 0,
    order: 1,
    charge: 1,
    angle: 109.5,
  },
  "NH₃": {
    central: "N",
    outer: "H",
    bondingPairs: 3,
    lonePairs: 1,
    order: 1,
    charge: 0,
    angle: 107,
  },
  "H₃O⁺": {
    central: "O",
    outer: "H",
    bondingPairs: 3,
    lonePairs: 1,
    order: 1,
    charge: 1,
    angle: 107,
  },
  "H₂O": {
    central: "O",
    outer: "H",
    bondingPairs: 2,
    lonePairs: 2,
    order: 1,
    charge: 0,
    angle: 104.5,
  },
  "PCl₅": {
    central: "P",
    outer: "Cl",
    bondingPairs: 5,
    lonePairs: 0,
    order: 1,
    charge: 0,
    angle: 90,
  },
  "PF₅": {
    central: "P",
    outer: "F",
    bondingPairs: 5,
    lonePairs: 0,
    order: 1,
    charge: 0,
    angle: 90,
  },
  "SF₆": {
    central: "S",
    outer: "F",
    bondingPairs: 6,
    lonePairs: 0,
    order: 1,
    charge: 0,
    angle: 90,
  },
};

export type VseprBrief = {
  kind: "vsepr";
  /** A formula from SPECIES. */
  species: string;
  /** The bond angle: null for no arc, "value" for its number on the arc, or a letter the question asks for. */
  angle: null | "value" | string;
};

type Style = "plane" | "wedge" | "hash";
/**
 * Where each pair points, in degrees on the page (0 is right, 90 down): the
 * bonds, then the lone pairs, and the arc as [first bond, second bond, the
 * direction its middle faces]. Two plane bonds are always drawn exactly the
 * species' angle apart, so the arc between them is the angle it is marked.
 */
function geometry(s: Species): {
  bonds: [number, Style][];
  lones: number[];
  arc: [number, number, number];
} {
  const half = s.angle / 2;
  switch (`${s.bondingPairs}:${s.lonePairs}`) {
    case "2:0":
      return {
        bonds: [
          [180, "plane"],
          [0, "plane"],
        ],
        lones: [],
        arc: [0, 1, -90],
      };
    case "3:0":
      return {
        bonds: [
          [-90, "plane"],
          [90 + half, "plane"],
          [90 - half, "plane"],
        ],
        lones: [],
        arc: [2, 1, 90],
      };
    case "2:1":
      return {
        bonds: [
          [90 + half, "plane"],
          [90 - half, "plane"],
        ],
        lones: [-90],
        arc: [1, 0, 90],
      };
    case "4:0":
      return {
        bonds: [
          [90 + half, "plane"],
          [90 - half, "plane"],
          [-35, "wedge"],
          [-145, "hash"],
        ],
        lones: [],
        arc: [1, 0, 90],
      };
    case "3:1":
      return {
        bonds: [
          [90 + half, "plane"],
          [90 - half, "plane"],
          [-25, "wedge"],
        ],
        lones: [-115],
        arc: [1, 0, 90],
      };
    case "2:2":
      return {
        bonds: [
          [90 + half, "plane"],
          [90 - half, "plane"],
        ],
        lones: [-125, -55],
        arc: [1, 0, 90],
      };
    case "5:0":
      return {
        bonds: [
          [-90, "plane"],
          [90, "plane"],
          [180, "plane"],
          [30, "wedge"],
          [-30, "hash"],
        ],
        lones: [],
        arc: [0, 2, -135],
      };
    default:
      return {
        bonds: [
          [-90, "plane"],
          [90, "plane"],
          [180, "plane"],
          [0, "plane"],
          [135, "wedge"],
          [-45, "hash"],
        ],
        lones: [],
        arc: [0, 2, -135],
      };
  }
}

/** Centre to outer atom. */
const BOND = 112;
/** A bond line stops this far from an atom's centre, clear of its letters. */
const GAP = 15;
const ARC = 32;
/** A double bond's two lines, each this far either side of the bond. */
const DOUBLE = 3.5;
const rad = (deg: number) => (deg * Math.PI) / 180;
const dir = (deg: number): Pt => [Math.cos(rad(deg)), Math.sin(rad(deg))];
const LETTER_TEXT = (s: Species, b: VseprBrief) =>
  b.angle === "value" ? `${s.angle}°` : (b.angle ?? "");

/** The arc's sweep: from its first bond's direction, by this many degrees, through its middle. */
function sweep(from: number, to: number, mid: number): number {
  const d = (((to - from) % 360) + 360) % 360;
  const hits = (by: number) => {
    const m = from + by / 2;
    return Math.abs(((((m - mid) % 360) + 540) % 360) - 180) < 1;
  };
  return hits(d) ? d : d - 360;
}

/** The figure about the origin, then moved so it fills a canvas of its own height. */
function layout(b: VseprBrief): { H: number; marks: Mark[]; words: Word[] } {
  const s = SPECIES[b.species];
  const g = geometry(s);
  const marks: Mark[] = [];
  const words: Word[] = [];
  const atom = (text: string, [x, y]: Pt, name: string) => {
    const c = centred(text, "qf-strong");
    words.push({ text, cls: "qf-strong", x, y: y + c.drop, anchor: "middle", name });
  };
  atom(s.central, [0, 0], "central atom");
  g.bonds.forEach(([deg, style], i) => {
    const [ux, uy] = dir(deg);
    const [px, py] = [-uy, ux];
    const a: Pt = [ux * GAP, uy * GAP];
    const e: Pt = [ux * (BOND - GAP), uy * (BOND - GAP)];
    const n = i + 1;
    if (style === "plane") {
      const offsets = s.order === 2 ? [-DOUBLE, DOUBLE] : [0];
      offsets.forEach((o, k) =>
        marks.push({
          name: s.order === 2 ? `bond ${n}, line ${k + 1}` : `bond ${n}`,
          tag: "line",
          cls: "qf-line",
          pts: [
            [a[0] + px * o, a[1] + py * o],
            [e[0] + px * o, e[1] + py * o],
          ],
        }),
      );
    } else if (style === "wedge")
      marks.push({
        name: `wedge bond ${n}`,
        tag: "polygon",
        cls: "qf-ink",
        pts: [a, [e[0] + px * 6, e[1] + py * 6], [e[0] - px * 6, e[1] - py * 6]],
      });
    else {
      const ticks: Pt[] = [];
      for (let k = 1; k <= 6; k++) {
        const f = k / 7;
        const w = 1.5 + f * 5;
        const [mx, my] = [a[0] + (e[0] - a[0]) * f, a[1] + (e[1] - a[1]) * f];
        ticks.push([mx + px * w, my + py * w], [mx - px * w, my - py * w]);
      }
      marks.push({ name: `hashed bond ${n}`, tag: "path", cls: "qf-line", pts: ticks });
    }
    atom(s.outer, [ux * BOND, uy * BOND], `${s.outer} atom on bond ${n}`);
  });
  g.lones.forEach((deg, i) => {
    const [ux, uy] = dir(deg);
    const [px, py] = [-uy, ux];
    for (const [k, side] of [-1, 1].entries())
      marks.push({
        name: `lone pair ${i + 1}, electron ${k + 1}`,
        tag: "circle",
        cls: "qf-ink",
        pts: [[ux * 34 + px * 5 * side, uy * 34 + py * 5 * side]],
        r: 2.6,
      });
  });
  if (b.angle !== null) {
    const [i, j, mid] = g.arc;
    const from = g.bonds[i][0];
    const by = sweep(from, g.bonds[j][0], mid);
    const pts = Array.from({ length: 17 }, (_, k) => {
      const [x, y] = dir(from + (by * k) / 16);
      return [x * ARC, y * ARC] as Pt;
    });
    marks.push({ name: "bond angle arc", tag: "polyline", cls: "qf-data", pts });
    const text = LETTER_TEXT(s, b);
    const cls = b.angle === "value" ? "qf-text" : "qf-strong";
    const c = centred(text, cls);
    const [mx, my] = dir(mid);
    const r = ARC + 6 + Math.abs(c.halfW * mx) + Math.abs(c.halfH * my);
    words.push({ text, cls, x: mx * r, y: my * r + c.drop, anchor: "middle", name: "bond angle" });
  }
  // The extent of everything but the brackets, which go round it.
  const boxes = words.map(boxOf);
  const ptsAll = marks.flatMap((m) =>
    m.pts.map(([x, y]) => ({ x0: x - 3, x1: x + 3, y0: y - 3, y1: y + 3 })),
  );
  const all = [...boxes, ...ptsAll];
  let [x0, x1, y0, y1] = [
    Math.min(...all.map((q) => q.x0)),
    Math.max(...all.map((q) => q.x1)),
    Math.min(...all.map((q) => q.y0)),
    Math.max(...all.map((q) => q.y1)),
  ];
  if (s.charge) {
    const [l, r, t, u] = [x0 - 10, x1 + 10, y0 - 8, y1 + 8];
    marks.push(
      {
        name: "left bracket",
        tag: "polyline",
        cls: "qf-line",
        pts: [
          [l + 8, t],
          [l, t],
          [l, u],
          [l + 8, u],
        ],
      },
      {
        name: "right bracket",
        tag: "polyline",
        cls: "qf-line",
        pts: [
          [r - 8, t],
          [r, t],
          [r, u],
          [r - 8, u],
        ],
      },
    );
    words.push({
      text: "+",
      cls: "qf-strong",
      x: r + 4,
      y: t + 8,
      anchor: "start",
      name: "charge",
    });
    [x0, x1, y0, y1] = [l, r + 18, t - 6, u];
  }
  const H = canvasHeight(y1 - y0 + 24);
  const [dx, dy] = [180 - (x0 + x1) / 2, H / 2 - (y0 + y1) / 2];
  const move = ([x, y]: Pt): Pt => [x + dx, y + dy];
  return {
    H,
    marks: marks.map((m) => ({ ...m, pts: m.pts.map(move) })),
    words: words.map((w) => ({ ...w, x: w.x + dx, y: w.y + dy })),
  };
}

/** A formula as the table writes it: digits as subscripts, a + as a superscript. */
const formula = (v: string) =>
  v
    .trim()
    .replace(/[0-9]/g, (c) => "₀₁₂₃₄₅₆₇₈₉"[Number(c)])
    .replace(/\+$/, "⁺");
const NUMBER_WORD = ["no", "one", "two", "three", "four", "five", "six"];

/** The angle between two directions, in degrees, 0 to 180. */
const between = (a: Pt, b: Pt) =>
  (Math.acos(
    Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b)))),
  ) *
    180) /
  Math.PI;

export const vsepr: FigureKind<VseprBrief> = {
  kind: "vsepr",
  name: "the shape of a molecule or ion",
  guide: `species: one of ${Object.keys(SPECIES).join(", ")}; angle: null for none, "value" for the bond angle marked on an arc between two bonds in the plane of the page (the website knows each species' bonds, lone pairs and angle), or one letter for the angle the question asks for. The shape is never named on the picture.`,
  read(b, fits) {
    const key = typeof b.species === "string" ? formula(b.species) : "";
    if (!SPECIES[key])
      return { problem: `needs species, one of ${Object.keys(SPECIES).join(", ")}` };
    const angle = typeof b.angle === "string" ? b.angle.trim() : b.angle;
    if (angle !== null && angle !== "value" && !isAskedLetter(angle))
      return { problem: 'needs angle null, "value" or one letter' };
    const brief: VseprBrief = { kind: "vsepr", species: key, angle: angle as VseprBrief["angle"] };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const { H, marks, words } = layout(b);
    const s = SPECIES[b.species];
    const g = geometry(s);
    const count = (st: Style) => g.bonds.filter(([, x]) => x === st).length;
    const plane = count("plane");
    const parts = [
      `${NUMBER_WORD[plane]} in the plane of the page`,
      ...(count("wedge") ? ["one a solid wedge coming towards you"] : []),
      ...(count("hash") ? ["one a hashed wedge going away from you"] : []),
    ];
    const bonds = `${NUMBER_WORD[s.bondingPairs]} ${s.order === 2 ? "double " : ""}bonds to ${s.outer} atoms (${parts.join(", ")})`;
    const lones = s.lonePairs
      ? ` and ${NUMBER_WORD[s.lonePairs]} lone ${s.lonePairs === 1 ? "pair" : "pairs"}`
      : "";
    const ion = s.charge ? ", in square brackets with a + charge" : "";
    const angle =
      b.angle === null
        ? ""
        : ` The angle between two bonds in the plane of the page is marked ${b.angle === "value" ? `${s.angle}°` : b.angle}.`;
    return {
      svg: svgOf(H, [...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `A diagram of ${b.species}: the central ${s.central} atom with ${bonds}${lones}${ion}.${angle}`,
    };
  },
  check(b, d, t) {
    const { H, marks, words } = layout(b);
    const s = SPECIES[b.species];
    const out = heldToLayout(marks, words, d, t, "molecule");
    if (d.H !== H) out.push(`The canvas is ${d.H} high; the molecule needs ${H}`);
    // Counted off the drawing: the central atom, the bonds round it, the lone-pair dots, the angle.
    const centre = t.pieces().find((p) => p.cls === "qf-strong" && p.text === s.central);
    if (!centre) return [...out, `The central ${s.central} atom is not written`];
    const c: Pt = [centre.x, centre.y - centred(s.central, "qf-strong").drop];
    const lines = d.segments.filter(
      (q) =>
        q.cls === "qf-line" &&
        d.shapes.some(
          (sh) =>
            sh.name === "line" &&
            sh.cls === "qf-line" &&
            t.near(sh.at[0], q.seg[0][0]) &&
            t.near(sh.at[1], q.seg[0][1]),
        ),
    );
    // A bond's lines run out from the centre; two lines side by side are one double bond.
    const away = lines.map(({ seg: [p, q] }) => {
      const [n, f] =
        Math.hypot(p[0] - c[0], p[1] - c[1]) < Math.hypot(q[0] - c[0], q[1] - c[1])
          ? [p, q]
          : [q, p];
      return [f[0] - n[0], f[1] - n[1]] as Pt;
    });
    const groups: Pt[][] = [];
    for (const v of away) {
      const g = groups.find((gr) => between(gr[0], v) < 1);
      if (g) g.push(v);
      else groups.push([v]);
    }
    const wedges = d.shapes.filter((sh) => sh.name === "polygon" && sh.cls === "qf-ink").length;
    const hashes = d.shapes.filter((sh) => sh.name === "path" && sh.cls === "qf-line").length;
    const bonds = groups.length + wedges + hashes;
    if (bonds !== s.bondingPairs)
      out.push(`The drawing has ${bonds} bonds; ${b.species} has ${s.bondingPairs} bonding pairs`);
    if (groups.some((g) => g.length !== s.order))
      out.push(
        `A bond in the plane of the page is not drawn as a ${s.order === 2 ? "double" : "single"} bond`,
      );
    const outer = t.pieces().filter((p) => p.cls === "qf-strong" && p.text === s.outer).length;
    if (outer !== s.bondingPairs)
      out.push(`The drawing has ${outer} ${s.outer} atoms; ${b.species} has ${s.bondingPairs}`);
    const dots = d.shapes.filter((sh) => sh.name === "circle" && sh.cls === "qf-ink").length;
    if (dots !== 2 * s.lonePairs)
      out.push(
        `The drawing has ${dots} lone-pair dots; ${b.species} has ${s.lonePairs} lone pairs`,
      );
    const charge = t.pieces().filter((p) => p.text === "+").length;
    if (charge !== s.charge) out.push(`The charge drawn does not match ${b.species}`);
    const arcs = d.dataLines.filter((l) => l.cls === "qf-data");
    if ((b.angle !== null) !== (arcs.length === 1)) out.push("The angle arc is missing or doubled");
    if (b.angle !== null && arcs.length === 1) {
      const pts = arcs[0].pts;
      const ends = [pts[0], pts[pts.length - 1]].map(([x, y]) => [x - c[0], y - c[1]] as Pt);
      // The arc runs between two single plane bonds, and spans the angle it is marked.
      const onBond = (e: Pt) => groups.some((g) => between(g[0], e) < 1);
      if (!ends.every(onBond))
        out.push("The angle arc does not run between two bonds in the plane of the page");
      const mid = pts[Math.floor(pts.length / 2)];
      const span =
        between(ends[0], [mid[0] - c[0], mid[1] - c[1]]) +
        between([mid[0] - c[0], mid[1] - c[1]], ends[1]);
      if (Math.abs(span - s.angle) > 0.5)
        out.push(`The angle arc spans ${t.fmt(span)}°; ${b.species}'s bond angle is ${s.angle}°`);
      const written = t.pieces().filter((p) => p.text === LETTER_TEXT(s, b));
      if (written.length !== 1) out.push(`The angle is not written as "${LETTER_TEXT(s, b)}"`);
    }
    if (t.pieces().some((p) => /°/.test(p.text) && b.angle !== "value"))
      out.push("An angle is written that the brief does not show");
    return out;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "The diagram shows the shape of an ammonia molecule. Explain why the bond angle in ammonia is smaller than the bond angle in methane.",
      brief: { kind: "vsepr", species: "NH₃", angle: "value" },
    },
    {
      subject: "chemistry",
      question:
        "The diagram shows the shape of a water molecule. State the size of the bond angle θ and explain why it has this value.",
      brief: { kind: "vsepr", species: "H₂O", angle: "θ" },
    },
    {
      subject: "chemistry",
      question: "Name the shape of the sulfur hexafluoride molecule shown in the diagram.",
      brief: { kind: "vsepr", species: "SF₆", angle: null },
    },
  ],
  random(r) {
    const keys = Object.keys(SPECIES);
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    // ASCII formulae too, as a writer may type them.
    const key = pick(keys);
    return {
      kind: "vsepr",
      species:
        r() < 0.3
          ? key.replace(/[₀-₉]/g, (c) => String("₀₁₂₃₄₅₆₇₈₉".indexOf(c))).replace("⁺", "+")
          : key,
      angle: pick([null, "value", "value", "θ", "x"]),
    };
  },
};
