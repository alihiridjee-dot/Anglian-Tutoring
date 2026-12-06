/**
 * A metallic lattice diagram showing either a pure metal (regular rows of
 * cations surrounded by the EXACT stoichiometric count of delocalised
 * electrons = cations × charge) or a substitutional alloy where larger solute
 * atoms visibly distort the regular layers and prevent them sliding.
 */
import { svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type MetalLatticeBrief = {
  kind: "metal-lattice";
  mode: "pure" | "alloy";
  /** Cation charge (+1, +2 or +3) for pure metal mode. */
  charge?: 1 | 2 | 3;
  /** Short caption under the lattice, e.g. "Pure magnesium (Mg²⁺)" or "Alloy (disrupted layers)". */
  label?: string;
};

/** Exact charge-neutrality verification: total delocalised electrons = cations × charge. */
export function verifyMetalNeutrality(cations: number, charge: number, electrons: number): boolean {
  return cations > 0 && charge >= 1 && charge <= 3 && electrons === cations * charge;
}

const H = 220;

function layout(b: MetalLatticeBrief): {
  marks: Mark[];
  words: Word[];
  cations: number;
  electrons: number;
} {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const charge = b.charge ?? 1;
  const chargeStr = charge === 1 ? "+" : `${charge}+`;

  if (b.mode === "pure") {
    // 3 rows × 4 columns = 12 regular cations -> exact 12 * charge delocalised electrons!
    const rows = 3;
    const cols = 4;
    const x0 = 96;
    const dx = 56;
    const y0 = 44;
    const dy = 52;
    const cations = rows * cols;
    const electrons = cations * charge;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = x0 + c * dx;
        const cy = y0 + r * dy;
        marks.push({
          name: `cation r${r}c${c}`,
          tag: "circle",
          cls: "qf-box",
          pts: [[cx, cy]],
          r: 15,
        });
        words.push({
          text: chargeStr,
          cls: "qf-strong",
          x: cx,
          y: cy + 5.5,
          anchor: "middle",
        });

        // Place exact `charge` delocalised electrons around each cation cell (clear of cation circles!)
        const offsets: [number, number][] =
          charge === 1
            ? [[28, 22]]
            : charge === 2
              ? [
                  [28, 22],
                  [-28, -22],
                ]
              : [
                  [28, 22],
                  [-28, -22],
                  [28, -22],
                ];
        offsets.forEach(([ox, oy], k) => {
          const ex = Math.max(48, Math.min(312, cx + ox));
          const ey = Math.max(20, Math.min(172, cy + oy));
          marks.push({
            name: `electron r${r}c${c}-${k}`,
            tag: "circle",
            cls: "qf-dot",
            pts: [[ex, ey]],
            r: 3,
          });
        });
      }
    }

    words.push({
      text: b.label ?? `${cations} ions (${chargeStr}), ${electrons} e⁻`,
      cls: "qf-small",
      x: 180,
      y: 204,
      anchor: "middle",
    });

    return { marks, words, cations, electrons };
  }

  // Alloy mode: 3 layers with two larger foreign solute atoms disrupting slip planes
  const hostAtoms: [number, number][] = [
    [76, 48],
    [122, 46],
    [224, 42],
    [274, 48],
    [80, 96],
    [126, 98],
    [228, 94],
    [276, 98],
    [78, 146],
    [128, 148],
    [180, 152],
    [232, 146],
    [278, 148],
  ];
  const soluteAtoms: [number, number][] = [
    [174, 72],
    [176, 120],
  ];
  hostAtoms.forEach(([x, y], i) => {
    marks.push({ name: `host atom ${i}`, tag: "circle", cls: "qf-box", pts: [[x, y]], r: 15 });
  });
  soluteAtoms.forEach(([x, y], i) => {
    marks.push({ name: `solute atom ${i}`, tag: "circle", cls: "qf-dot", pts: [[x, y]], r: 21 });
  });

  words.push({
    text: b.label ?? "Alloy: distorted layers",
    cls: "qf-small",
    x: 180,
    y: 204,
    anchor: "middle",
  });

  return { marks, words, cations: hostAtoms.length, electrons: hostAtoms.length };
}

export const metalLattice: FigureKind<MetalLatticeBrief> = {
  kind: "metal-lattice",
  name: "a metallic lattice diagram",
  guide: `  metal-lattice:
    {"kind":"metal-lattice","mode":"pure","charge":2,"label":"Pure Mg: 12 Mg²⁺ ions, 24 delocalised e⁻"}
    Metallic bonding or alloy lattice: mode "pure" (charge 1, 2 or 3; draws exact cations × charge delocalised electrons) or "alloy" (distorted layers blocking slip).`,
  read(raw) {
    const b = raw as Partial<MetalLatticeBrief>;
    if (b.mode !== "pure" && b.mode !== "alloy") return { problem: "mode must be pure or alloy" };
    const charge = b.charge ?? 1;
    if (b.mode === "pure" && charge !== 1 && charge !== 2 && charge !== 3)
      return { problem: "charge must be 1, 2 or 3" };
    if (b.label != null && (typeof b.label !== "string" || b.label.trim().length > 28))
      return { problem: "label must be 28 characters or fewer" };
    return {
      brief: {
        kind: "metal-lattice",
        mode: b.mode,
        charge: b.mode === "pure" ? charge : undefined,
        label: b.label?.trim(),
      },
    };
  },
  draw(b) {
    const { marks, words, cations, electrons } = layout(b);
    return {
      svg: svgOf(H, [...marks.map(markSvg), ...words.map(wordSvg)]),
      alt:
        b.mode === "pure"
          ? `A regular metallic lattice of ${cations} positive metal ions of charge ${b.charge ?? 1}+ surrounded by ${electrons} delocalised electrons.`
          : "An alloy lattice showing larger solute atoms wedged between host metal atoms, distorting the regular layers.",
    };
  },
  check(b, d, t) {
    const { marks, words, cations, electrons } = layout(b);
    const errs = heldToLayout(marks, words, d, t, "metallic lattice");
    if (b.mode === "pure" && !verifyMetalNeutrality(cations, b.charge ?? 1, electrons))
      errs.push("Charge neutrality failed: electron count does not match cations × charge");
    return errs;
  },
  samples: [
    {
      subject: "chemistry",
      question:
        "Explain why magnesium (Mg²⁺) has a higher melting point and greater electrical conductivity than sodium (Na⁺), using the metallic lattice model.",
      brief: {
        kind: "metal-lattice",
        mode: "pure",
        charge: 2,
        label: "Mg: 12 Mg²⁺ ions, 24 e⁻",
      },
    },
    {
      subject: "chemistry",
      question:
        "Use the particle diagram of an alloy to explain why steel is much harder than pure iron.",
      brief: {
        kind: "metal-lattice",
        mode: "alloy",
        label: "Alloy: distorted layers",
      },
    },
  ],
  random(rng) {
    if (rng() < 0.4) {
      return { kind: "metal-lattice", mode: "alloy" };
    }
    const charge = ([1, 2, 3] as const)[Math.floor(rng() * 3)];
    return { kind: "metal-lattice", mode: "pure", charge };
  },
};
