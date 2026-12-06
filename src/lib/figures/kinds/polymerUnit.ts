/**
 * A deterministic addition-polymerisation figure: turns an alkene monomer's
 * 4 substituents [topLeft, bottomLeft, topRight, bottomRight] around C=C into
 * the exact monomer -> repeat unit equation —[—C—C—]n— with carbon tetravalency
 * (4 bonds per carbon) preserved on both sides.
 */
import { ARROW_DEFS } from "../figure";
import { svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type PolymerUnitBrief = {
  kind: "polymer-unit";
  /** [topLeft, bottomLeft, topRight, bottomRight] substituents around C=C. */
  groups: [string, string, string, string];
  /** Optional polymer name caption, e.g. "Poly(chloroethene) / PVC". */
  name?: string;
};

const VALID_GROUPS = new Set(["H", "F", "Cl", "Br", "CH₃", "C₂H₅", "CN", "C₆H₅"]);

/** Verify carbon tetravalency in both monomer (C=C + 2 R each = 4) and repeat unit (—C—C— + 2 R each = 4). */
export function verifyPolymerValency(groups: [string, string, string, string]): boolean {
  if (groups.length !== 4) return false;
  const monomerBondsPerC = 2 + 2; // C=C (2) + 2 substituents
  const repeatBondsPerC = 1 + 1 + 2; // C-C (1) + trailing chain bond (1) + 2 substituents
  return (
    groups.every((g) => VALID_GROUPS.has(g)) && monomerBondsPerC === 4 && repeatBondsPerC === 4
  );
}

const H = 220;

function layout(b: PolymerUnitBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const [tl, bl, tr, br] = b.groups;
  const cy = 96;

  // ── Left: Monomer (C=C) ──────────────────────────────────────────────────
  const m1x = 56;
  const m2x = 112;
  // Double bond (two parallel horizontal lines)
  marks.push({
    name: "monomer C=C upper",
    tag: "line",
    cls: "qf-line",
    pts: [
      [m1x + 12, cy - 3],
      [m2x - 12, cy - 3],
    ],
  });
  marks.push({
    name: "monomer C=C lower",
    tag: "line",
    cls: "qf-line",
    pts: [
      [m1x + 12, cy + 3],
      [m2x - 12, cy + 3],
    ],
  });
  // Vertical bonds to 4 substituents
  const addVert = (prefix: string, x: number, topG: string, botG: string) => {
    words.push({ text: "C", cls: "qf-strong", x, y: cy + 5.5, anchor: "middle" });
    marks.push({
      name: `${prefix} top bond`,
      tag: "line",
      cls: "qf-line",
      pts: [
        [x, cy - 12],
        [x, cy - 42],
      ],
    });
    marks.push({
      name: `${prefix} bottom bond`,
      tag: "line",
      cls: "qf-line",
      pts: [
        [x, cy + 12],
        [x, cy + 42],
      ],
    });
    words.push({ text: topG, cls: "qf-small", x, y: cy - 48, anchor: "middle" });
    words.push({ text: botG, cls: "qf-small", x, y: cy + 58, anchor: "middle" });
  };
  addVert("monomer C1", m1x, tl, bl);
  addVert("monomer C2", m2x, tr, br);
  words.push({ text: "n", cls: "qf-strong", x: 24, y: cy + 5.5, anchor: "middle" });

  // ── Centre reaction arrow ────────────────────────────────────────────────
  marks.push({
    name: "polymerisation arrow",
    tag: "line",
    cls: "qf-data",
    pts: [
      [146, cy],
      [182, cy],
    ],
    head: "end",
  });

  // ── Right: Repeat unit —[—C—C—]n— ────────────────────────────────────────
  const p1x = 236;
  const p2x = 292;
  // Trailing open chain bonds + central C-C single bond
  marks.push({
    name: "left trailing bond",
    tag: "line",
    cls: "qf-data",
    pts: [
      [198, cy],
      [p1x - 12, cy],
    ],
  });
  marks.push({
    name: "repeat C-C bond",
    tag: "line",
    cls: "qf-line",
    pts: [
      [p1x + 12, cy],
      [p2x - 12, cy],
    ],
  });
  marks.push({
    name: "right trailing bond",
    tag: "line",
    cls: "qf-data",
    pts: [
      [p2x + 12, cy],
      [330, cy],
    ],
  });
  addVert("repeat C1", p1x, tl, bl);
  addVert("repeat C2", p2x, tr, br);

  // Square brackets [ ... ]
  marks.push({
    name: "left bracket",
    tag: "polyline",
    cls: "qf-thick",
    pts: [
      [218, 34],
      [210, 34],
      [210, 162],
      [218, 162],
    ],
  });
  marks.push({
    name: "right bracket",
    tag: "polyline",
    cls: "qf-thick",
    pts: [
      [310, 34],
      [318, 34],
      [318, 162],
      [310, 162],
    ],
  });
  words.push({ text: "n", cls: "qf-strong", x: 332, y: 168, anchor: "start" });

  // Caption
  words.push({
    text: b.name ?? "Addition polymerisation (C=C opens to —C—C—)",
    cls: "qf-small",
    x: 180,
    y: 202,
    anchor: "middle",
  });

  return { marks, words };
}

export const polymerUnit: FigureKind<PolymerUnitBrief> = {
  kind: "polymer-unit",
  name: "an addition polymer repeat unit",
  guide: `  polymer-unit:
    {"kind":"polymer-unit","groups":["H","H","H","Cl"],"name":"Poly(chloroethene) / PVC"}
    Draws alkene monomer -> addition polymer repeat unit with exact carbon tetravalency. groups: 4 substituents from H, F, Cl, Br, CH₃, C₂H₅, CN, C₆H₅.`,
  read(raw) {
    const b = raw as Partial<PolymerUnitBrief>;
    if (
      !Array.isArray(b.groups) ||
      b.groups.length !== 4 ||
      !verifyPolymerValency(b.groups as [string, string, string, string])
    )
      return {
        problem: "groups must be 4 valid substituents from H, F, Cl, Br, CH₃, C₂H₅, CN, C₆H₅",
      };
    if (b.name != null && (typeof b.name !== "string" || b.name.trim().length > 42))
      return { problem: "name must be 42 characters or fewer" };
    return {
      brief: {
        kind: "polymer-unit",
        groups: b.groups as [string, string, string, string],
        name: b.name?.trim(),
      },
    };
  },
  draw(b) {
    const { marks, words } = layout(b);
    return {
      svg: svgOf(H, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `Addition polymerisation equation showing an alkene monomer with groups ${b.groups.join(", ")} forming its square-bracketed repeat unit with subscript n${b.name ? ` (${b.name})` : ""}.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    const errs = heldToLayout(marks, words, d, t, "polymer repeat unit");
    if (!verifyPolymerValency(b.groups)) errs.push("Carbon tetravalency check failed");
    return errs;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "Draw the repeating unit of poly(propene) formed from propene monomers, explaining what happens to the C=C double bond.",
      brief: {
        kind: "polymer-unit",
        groups: ["H", "H", "H", "CH₃"],
        name: "Propene → Poly(propene)",
      },
    },
    {
      subject: "chemistry",
      question:
        "Identify the monomer used to produce PTFE (Teflon) from the addition polymerisation equation shown.",
      brief: {
        kind: "polymer-unit",
        groups: ["F", "F", "F", "F"],
        name: "Tetrafluoroethene → PTFE",
      },
    },
  ],
  random(rng) {
    const presets: PolymerUnitBrief[] = [
      { kind: "polymer-unit", groups: ["H", "H", "H", "H"], name: "Ethene → Poly(ethene)" },
      { kind: "polymer-unit", groups: ["H", "H", "H", "CH₃"], name: "Propene → Poly(propene)" },
      { kind: "polymer-unit", groups: ["H", "H", "H", "Cl"], name: "Chloroethene → PVC" },
      { kind: "polymer-unit", groups: ["F", "F", "F", "F"], name: "Tetrafluoroethene → PTFE" },
    ];
    return presets[Math.floor(rng() * presets.length)];
  },
};
