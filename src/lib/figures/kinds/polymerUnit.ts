/**
 * Addition polymerisation: an alkene monomer, its four groups round the C=C,
 * and the repeat unit it gives, in square brackets with a bond out through
 * each bracket and the n. Either side may be drawn alone, so a question can
 * show the monomer and ask for the repeat unit, or the other way round. The
 * picture names nothing: the question does. The groups come from a closed
 * list, each joined to its carbon by one bond, and the checker counts the
 * bonds that end at every carbon it finds on the drawing.
 */
import type { CheckTools, Drawing, Pt } from "../figureCheck";
import type { FigureKind } from "./kind";
import { centred } from "./marks";
import { drawParts, partProblems, type Part } from "./parts";

/** The groups a carbon may carry: each joined to it by one single bond. */
export const POLYMER_GROUPS = ["H", "F", "Cl", "Br", "CH₃", "C₂H₅", "CN", "C₆H₅"] as const;
type Group = (typeof POLYMER_GROUPS)[number];
const SHOWS = ["both", "monomer", "repeat-unit"] as const;

export type PolymerUnitBrief = {
  kind: "polymer-unit";
  /** [top left, bottom left, top right, bottom right] round the C=C. */
  groups: [Group, Group, Group, Group];
  show: (typeof SHOWS)[number];
};

const H = 200;
const CY = 100;
/** How far a bond stops short of an atom's letter, across and up or down. */
const GAP_X = 10;
const GAP_Y = 11;
/** The double bond's two lines, either side of the carbons' centre line. */
const DOUBLE = 4;
/** Within this of a carbon's centre, a bond's end is one that carbon makes. */
const REACH = 14;
const C_DROP = centred("C", "qf-strong").drop;

/** Where each side is drawn: its two carbons, and how long its up and down bonds are. */
type Place = { x1: number; x2: number; v: number };
function places(show: PolymerUnitBrief["show"]): { monomer?: Place; repeat?: Place } {
  if (show === "both")
    return { monomer: { x1: 50, x2: 106, v: 26 }, repeat: { x1: 236, x2: 292, v: 26 } };
  const big = { x1: 138, x2: 222, v: 34 };
  return show === "monomer" ? { monomer: big } : { repeat: big };
}

/** A group's label, centred above or below its carbon beyond its bond. */
function groupText(g: Group, x: number, v: number, up: boolean, what: string): Part {
  const { halfH, drop } = centred(g, "qf-text");
  const y = up ? CY - v - 3 - halfH : CY + v + 3 + halfH;
  return { what, el: "text", cls: "qf-text", pts: [[x, y + drop]], anchor: "middle", lines: [g] };
}

/** A carbon, its two groups and their bonds. */
function carbon(x: number, v: number, top: Group, bottom: Group, side: string): Part[] {
  return [
    {
      what: `${side} carbon`,
      el: "text",
      cls: "qf-strong",
      pts: [[x, CY + C_DROP]],
      anchor: "middle",
      lines: ["C"],
    },
    {
      what: `${side} carbon's bond up`,
      el: "line",
      cls: "qf-line",
      pts: [
        [x, CY - GAP_Y],
        [x, CY - v],
      ],
    },
    {
      what: `${side} carbon's bond down`,
      el: "line",
      cls: "qf-line",
      pts: [
        [x, CY + GAP_Y],
        [x, CY + v],
      ],
    },
    groupText(top, x, v, true, `group above the ${side} carbon`),
    groupText(bottom, x, v, false, `group below the ${side} carbon`),
  ];
}

function layout(b: PolymerUnitBrief): Part[] {
  const [tl, bl, tr, br] = b.groups;
  const { monomer, repeat } = places(b.show);
  const parts: Part[] = [];
  if (monomer) {
    const { x1, x2, v } = monomer;
    parts.push(...carbon(x1, v, tl, bl, "monomer's left"));
    parts.push(...carbon(x2, v, tr, br, "monomer's right"));
    for (const dy of [-DOUBLE, DOUBLE])
      parts.push({
        what: `monomer's C=C line ${dy < 0 ? "above" : "below"}`,
        el: "line",
        cls: "qf-line",
        pts: [
          [x1 + GAP_X, CY + dy],
          [x2 - GAP_X, CY + dy],
        ],
      });
  }
  if (monomer && repeat) {
    parts.push({
      what: "n before the monomer",
      el: "text",
      cls: "qf-text",
      pts: [[14, CY + centred("n", "qf-text").drop]],
      anchor: "middle",
      lines: ["n"],
    });
    parts.push({
      what: "arrow",
      el: "line",
      cls: "qf-line",
      heads: "end",
      pts: [
        [140, CY],
        [178, CY],
      ],
    });
  }
  if (repeat) {
    const { x1, x2, v } = repeat;
    const out = 44; // the bonds through the brackets reach this far out
    const bracket = 30; // and the brackets stand this far out
    const [top, bottom] = [CY - v - 28, CY + v + 28];
    parts.push(...carbon(x1, v, tl, bl, "repeat unit's left"));
    parts.push(...carbon(x2, v, tr, br, "repeat unit's right"));
    parts.push(
      {
        what: "repeat unit's C–C bond",
        el: "line",
        cls: "qf-line",
        pts: [
          [x1 + GAP_X, CY],
          [x2 - GAP_X, CY],
        ],
      },
      {
        what: "bond out through the left bracket",
        el: "line",
        cls: "qf-line",
        pts: [
          [x1 - out, CY],
          [x1 - GAP_X, CY],
        ],
      },
      {
        what: "bond out through the right bracket",
        el: "line",
        cls: "qf-line",
        pts: [
          [x2 + GAP_X, CY],
          [x2 + out, CY],
        ],
      },
      {
        what: "left bracket",
        el: "polyline",
        cls: "qf-line",
        pts: [
          [x1 - bracket + 8, top],
          [x1 - bracket, top],
          [x1 - bracket, bottom],
          [x1 - bracket + 8, bottom],
        ],
      },
      {
        what: "right bracket",
        el: "polyline",
        cls: "qf-line",
        pts: [
          [x2 + bracket - 8, top],
          [x2 + bracket, top],
          [x2 + bracket, bottom],
          [x2 + bracket - 8, bottom],
        ],
      },
      {
        what: "n after the bracket",
        el: "text",
        cls: "qf-text",
        pts: [[x2 + bracket + 4, bottom]],
        anchor: "start",
        lines: ["n"],
      },
    );
  }
  return parts;
}

/** A group as written, with its digits as subscripts: "CH3" reads as "CH₃". */
const asGroup = (v: unknown) =>
  typeof v === "string"
    ? v.trim().replace(/[0-9]/g, (d) => String.fromCharCode(0x2080 + Number(d)))
    : null;

/**
 * What the drawing shows, read off it: each carbon (a bold C), the bond ends
 * within reach of it (a double bond's two lines count two), the group written
 * straight above and below it, and how many lines join it to its partner.
 */
export function readCarbons(d: Drawing, t: CheckTools) {
  const pieces = t.pieces();
  const lines = d.segments.filter((s) => s.cls === "qf-line");
  const ends = (c: Pt) =>
    lines.reduce(
      (n, s) => n + s.seg.filter((e) => Math.hypot(e[0] - c[0], e[1] - c[1]) <= REACH).length,
      0,
    );
  const groupAt = (c: Pt, up: boolean) =>
    pieces
      .filter((p) => p.text !== "C" && p.text !== "n" && Math.abs(p.x - c[0]) <= 1)
      .filter((p) => (up ? p.y < c[1] : p.y > c[1]))
      .sort((a, b) => Math.abs(a.y - c[1]) - Math.abs(b.y - c[1]))[0]?.text;
  const carbons = pieces
    .filter((p) => p.text === "C" && p.cls === "qf-strong")
    .map((p) => [p.x, p.y - C_DROP] as Pt)
    .sort((a, b) => a[0] - b[0]);
  const joining = (a: Pt, b: Pt) =>
    lines.filter((s) => {
      const [p, q] = s.seg;
      const at = (e: Pt, c: Pt) => Math.hypot(e[0] - c[0], e[1] - c[1]) <= REACH;
      return (at(p, a) && at(q, b)) || (at(p, b) && at(q, a));
    }).length;
  return carbons.map((c, i) => ({
    at: c,
    bonds: ends(c),
    top: groupAt(c, true),
    bottom: groupAt(c, false),
    toNext: i + 1 < carbons.length ? joining(c, carbons[i + 1]) : 0,
  }));
}

export const polymerUnit: FigureKind<PolymerUnitBrief> = {
  kind: "polymer-unit",
  name: "an addition polymer's monomer and repeat unit",
  guide:
    'groups: the four groups round the monomer\'s C=C as [top left, bottom left, top right, bottom right], each one of "H", "F", "Cl", "Br", "CH₃", "C₂H₅", "CN", "C₆H₅" (propene is ["H","H","H","CH₃"]); show: "both" (the monomer, an arrow and the repeat unit in brackets with n), "monomer" (the monomer alone, for a question that asks for the repeat unit) or "repeat-unit" (the repeat unit alone, for a question that asks for the monomer). The website draws the bonds and brackets; the picture names neither the monomer nor the polymer, so the question names whatever the student is not asked for.',
  read(b) {
    if ("name" in b && b.name != null)
      return { problem: "has a name: the picture names nothing, so the question must" };
    if (!Array.isArray(b.groups) || b.groups.length !== 4)
      return { problem: "needs groups, four of them" };
    const groups = b.groups.map(asGroup);
    const wrong = groups.find((g) => !POLYMER_GROUPS.includes(g as Group));
    if (wrong !== undefined)
      return {
        problem: `has a group "${String(wrong)}" that is not one of ${POLYMER_GROUPS.join(", ")}`,
      };
    if (!SHOWS.includes(b.show as PolymerUnitBrief["show"]))
      return { problem: 'needs show "both", "monomer" or "repeat-unit"' };
    return {
      brief: {
        kind: "polymer-unit",
        groups: groups as PolymerUnitBrief["groups"],
        show: b.show as PolymerUnitBrief["show"],
      },
    };
  },
  draw(b) {
    const [tl, bl, tr, br] = b.groups;
    const groups = `${tl} and ${bl} on the left carbon and ${tr} and ${br} on the right`;
    const alt = {
      both: `An addition polymerisation. On the left, n molecules of an alkene: two carbons joined by a C=C double bond, with ${groups}. An arrow. On the right, the repeat unit in square brackets with n: the same two carbons joined by a single bond, with the same groups, and a bond out through each bracket.`,
      monomer: `An alkene molecule: two carbons joined by a C=C double bond, with ${groups}.`,
      "repeat-unit": `The repeat unit of an addition polymer in square brackets with n: two carbons joined by a single bond, with ${groups}, and a bond out through each bracket.`,
    }[b.show];
    return { svg: drawParts(H, layout(b)), alt };
  },
  check(b, d, t) {
    const out: string[] = [];
    if (d.H !== H) out.push(`The canvas is ${d.H} high; the figure is ${H}`);
    out.push(...partProblems(layout(b), d, t));
    // Read back off the drawing: every carbon makes four bonds, and both sides carry the brief's groups.
    const carbons = readCarbons(d, t);
    const sides =
      b.show === "both"
        ? (["monomer", "repeat unit"] as const)
        : ([b.show === "monomer" ? "monomer" : "repeat unit"] as const);
    if (carbons.length !== 2 * sides.length)
      out.push(`The drawing has ${carbons.length} carbons; it should have ${2 * sides.length}`);
    for (const c of carbons)
      if (c.bonds !== 4) out.push(`The carbon at ${t.at(c.at)} makes ${c.bonds} bonds, not 4`);
    const [tl, bl, tr, br] = b.groups;
    sides.forEach((side, i) => {
      const [left, right] = [carbons[2 * i], carbons[2 * i + 1]];
      if (!left || !right) return;
      const want = side === "monomer" ? 2 : 1;
      if (left.toNext !== want)
        out.push(
          `The ${side}'s carbons are joined by ${left.toNext} lines; a ${want === 2 ? "C=C double" : "C–C single"} bond is ${want}`,
        );
      const read = [left.top, left.bottom, right.top, right.bottom];
      if ([tl, bl, tr, br].some((g, j) => read[j] !== g))
        out.push(
          `The ${side} carries ${read.map((g) => g ?? "nothing").join(", ")}; the brief's groups are ${b.groups.join(", ")}`,
        );
    });
    return out;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "The diagram shows a molecule of chloroethene. Chloroethene molecules join together to form the polymer poly(chloroethene). Draw the repeat unit of poly(chloroethene).",
      brief: { kind: "polymer-unit", groups: ["H", "H", "H", "Cl"], show: "monomer" },
    },
    {
      subject: "chemistry",
      question:
        "The diagram shows the repeat unit of a polymer made by addition polymerisation. Name the monomer it is made from.",
      brief: { kind: "polymer-unit", groups: ["H", "H", "H", "CH₃"], show: "repeat-unit" },
    },
    {
      subject: "chemistry",
      question:
        "The equation shows how the polymer PTFE is made. Explain why this is an addition polymerisation and why PTFE is unreactive.",
      brief: { kind: "polymer-unit", groups: ["F", "F", "F", "F"], show: "both" },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const group = () => (r() < 0.5 ? "H" : pick(POLYMER_GROUPS));
    // Now and then a group off the list, or a caption, which read refuses.
    const odd = r();
    return {
      kind: "polymer-unit",
      groups: [group(), group(), group(), odd < 0.05 ? "OH" : group()],
      show: pick(SHOWS),
      ...(odd > 0.95 ? { name: "Poly(ethene)" } : {}),
    };
  },
};
