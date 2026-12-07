/**
 * A transformer: one iron core (two ink rectangles) with a zig-zag coil on
 * each side, the primary on the left and the secondary on the right. Each
 * side has its voltage and its number of turns written beside it; the one the
 * question asks for is a bold letter. The coil with more turns is drawn with
 * more zig-zags (never the reverse), and the four values must satisfy
 * Vs / Vp = Ns / Np exactly.
 */
import { TEXT_SIZE, textWidth } from "../figure";
import type { Pt } from "../figureCheck";
import { label } from "../figureSvg";
import { isAskedLetter, printsExactly } from "./checked";
import type { FigureKind } from "./kind";
import { drawParts, partProblems, type Part } from "./parts";

type Value = "vp" | "vs" | "np" | "ns";
const VALUES: Value[] = ["vp", "vs", "np", "ns"];

export type TransformerBrief = {
  kind: "transformer";
  /** Primary and secondary voltage, in V. */
  vp: number;
  vs: number;
  /** Primary and secondary turns. */
  np: number;
  ns: number;
  /** {} or one value the question asks for and its letter: {"vs": "V"}. */
  letters: Partial<Record<Value, string>>;
};

const H = 200;
const CORE = { x0: 130, x1: 230, y0: 24, y1: 176, w: 28 } as const;
const COIL = { y0: 44, y1: 156, reach: 10 } as const;
const LEFT_TEXT = 110;
const RIGHT_TEXT = 250;
const TEXT = TEXT_SIZE["qf-text"]!;

/** A whole number as an exam paper writes it: 500, 1600, 20 000. */
const grouped = (v: number) => {
  const [whole, part] = label(v).split(".");
  return `${whole.length > 4 ? whole.replace(/\B(?=(\d{3})+$)/g, " ") : whole}${part ? `.${part}` : ""}`;
};
const textOf = (b: TransformerBrief, k: Value) =>
  b.letters[k] ?? (k[0] === "v" ? `${grouped(b[k])} V` : `${grouped(b[k])} turns`);

/** Zig-zags drawn on each coil: more on the side with more turns, at most 9. */
export function drawnTurns(np: number, ns: number): [number, number] {
  if (np === ns) return [5, 5];
  const more = Math.min(
    9,
    4 + Math.max(1, Math.round(2 * Math.log2(Math.max(np, ns) / Math.min(np, ns)))),
  );
  return np > ns ? [more, 4] : [4, more];
}

/** A coil's zig-zag across its limb of the core, from its outer side in and back. */
function coil(side: "left" | "right", turns: number): Pt[] {
  const [outer, inner] =
    side === "left"
      ? [CORE.x0 - COIL.reach, CORE.x0 + CORE.w + COIL.reach]
      : [CORE.x1 + COIL.reach, CORE.x1 - CORE.w - COIL.reach];
  const step = (COIL.y1 - COIL.y0) / turns;
  const pts: Pt[] = [[outer, COIL.y0]];
  for (let i = 0; i < turns; i++)
    pts.push([inner, COIL.y0 + (i + 0.5) * step], [outer, COIL.y0 + (i + 1) * step]);
  return pts;
}

function layout(b: TransformerBrief): Part[] {
  const [tp, ts] = drawnTurns(b.np, b.ns);
  const text = (k: Value, x: number, y: number, anchor: "start" | "end"): Part => ({
    what: `${k === "vp" ? "primary voltage" : k === "vs" ? "secondary voltage" : k === "np" ? "primary turns" : "secondary turns"}`,
    el: "text",
    cls: b.letters[k] ? "qf-strong" : "qf-text",
    pts: [[x, y]],
    anchor,
    lines: [textOf(b, k)],
  });
  return [
    {
      what: "core",
      el: "rect",
      cls: "qf-line",
      pts: [
        [CORE.x0, CORE.y0],
        [CORE.x1, CORE.y1],
      ],
    },
    {
      what: "core's window",
      el: "rect",
      cls: "qf-line",
      pts: [
        [CORE.x0 + CORE.w, CORE.y0 + CORE.w],
        [CORE.x1 - CORE.w, CORE.y1 - CORE.w],
      ],
    },
    { what: "primary coil", el: "polyline", cls: "qf-data", pts: coil("left", tp) },
    { what: "secondary coil", el: "polyline", cls: "qf-data", pts: coil("right", ts) },
    text("vp", LEFT_TEXT, 94, "end"),
    text("np", LEFT_TEXT, 118, "end"),
    text("vs", RIGHT_TEXT, 94, "start"),
    text("ns", RIGHT_TEXT, 118, "start"),
  ];
}

/** A value read back off the drawing: "25 000 V" → 25000; a letter → null. */
const valueOf = (s: string | undefined) => {
  const m = s?.match(/^(\d[\d ]*(?:\.\d+)?) (?:V|turns)$/);
  return m ? Number(m[1].replace(/ /g, "")) : null;
};

export const transformer: FigureKind<TransformerBrief> = {
  kind: "transformer",
  name: "a transformer",
  guide:
    'an iron core with the primary coil on the left and the secondary on the right. vp, vs: the voltages in V, above 0 with at most 2 decimal places; np, ns: the turns, whole numbers from 10 to 20000; Vs / Vp must equal Ns / Np exactly; letters: {} or the one value the question asks for and its letter ({"vs": "V"}), written in bold in its place. The website draws more zig-zags on the coil with more turns.',
  read(b, fits) {
    for (const k of ["vp", "vs"] as const)
      if (typeof b[k] !== "number" || !printsExactly(b[k]) || (b[k] as number) < 0.01)
        return { problem: `${k} must be a voltage above 0, with at most 2 decimal places` };
    for (const k of ["np", "ns"] as const)
      if (!Number.isInteger(b[k]) || (b[k] as number) < 10 || (b[k] as number) > 20000)
        return { problem: `${k} must be a whole number of turns from 10 to 20000` };
    const letters = (b.letters ?? {}) as Record<string, unknown> | null;
    if (!letters || typeof letters !== "object" || Array.isArray(letters))
      return { problem: "needs letters, {} for none" };
    const keys = Object.keys(letters);
    if (keys.length > 1) return { problem: "hides more than one value: give one letter at most" };
    if (keys.some((k) => !VALUES.includes(k as Value) || !isAskedLetter(letters[k])))
      return { problem: 'letters may hide one of vp, vs, np or ns with one letter ({"vs": "V"})' };
    const brief: TransformerBrief = {
      kind: "transformer",
      vp: b.vp as number,
      vs: b.vs as number,
      np: b.np as number,
      ns: b.ns as number,
      letters: letters as TransformerBrief["letters"],
    };
    if (Math.abs(brief.vs * brief.np - brief.vp * brief.ns) > 1e-9 * brief.vp * brief.ns)
      return {
        problem: `Vs / Vp must equal Ns / Np exactly: ${brief.vp} V × ${brief.ns} / ${brief.np} is ${Number(((brief.vp * brief.ns) / brief.np).toPrecision(8))} V, not ${brief.vs} V`,
      };
    if (VALUES.some((k) => textWidth(textOf(brief, k), TEXT) > LEFT_TEXT - 4))
      return { problem: "has a value too long to write beside its coil" };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    return {
      svg: drawParts(H, layout(b)),
      alt: `A transformer: an iron core with a coil on each side. The primary coil, on the left, is marked ${textOf(b, "vp")} and ${textOf(b, "np")}; the secondary coil, on the right, ${textOf(b, "vs")} and ${textOf(b, "ns")}.`,
    };
  },
  check(b, d, t) {
    const out = partProblems(layout(b), d, t);
    // The coil with more turns is drawn with more zig-zags: count them off the drawing.
    const coils = d.dataLines.filter((l) => l.cls === "qf-data");
    const mid = (CORE.x0 + CORE.x1) / 2;
    const side = (left: boolean) =>
      coils.find((c) => c.pts.every((p) => (left ? p[0] < mid : p[0] > mid)));
    const zigs = (c: { pts: Pt[] } | undefined, left: boolean) => {
      if (!c) return 0;
      const outer = left
        ? Math.min(...c.pts.map((p) => p[0]))
        : Math.max(...c.pts.map((p) => p[0]));
      return c.pts.filter((p) => Math.abs(p[0] - outer) <= 0.6).length - 1;
    };
    const [zp, zs] = [zigs(side(true), true), zigs(side(false), false)];
    const want = Math.sign(b.np - b.ns);
    if (Math.sign(zp - zs) !== want)
      out.push(
        `The primary coil is drawn with ${zp} turns and the secondary with ${zs}; with ${b.np} and ${b.ns} turns the ${want > 0 ? "primary must have more" : want < 0 ? "secondary must have more" : "two must match"}`,
      );
    // The four printed values, read off the drawing, must satisfy Vs / Vp = Ns / Np.
    const at = (x: number, y: number, anchor: string) =>
      valueOf(
        t.pieces().find((p) => p.anchor === anchor && t.near(p.x, x, 1) && t.near(p.y, y, 1))?.text,
      );
    const [vp, np, vs, ns] = [
      at(LEFT_TEXT, 94, "end"),
      at(LEFT_TEXT, 118, "end"),
      at(RIGHT_TEXT, 94, "start"),
      at(RIGHT_TEXT, 118, "start"),
    ];
    if (
      vp !== null &&
      np !== null &&
      vs !== null &&
      ns !== null &&
      Math.abs(vs * np - vp * ns) > 1e-9 * vp * ns
    )
      out.push(
        `The printed values ${label(vp)} V, ${np} turns, ${label(vs)} V and ${ns} turns do not satisfy Vs / Vp = Ns / Np`,
      );
    return out;
  },
  samples: [
    {
      subject: "physics",
      question:
        "The diagram shows a transformer connected to the 230 V mains. Calculate the output voltage V.",
      brief: { kind: "transformer", vp: 230, vs: 23, np: 500, ns: 50, letters: { vs: "V" } },
    },
    {
      subject: "physics",
      question:
        "A transformer at a power station increases the voltage, as shown. Calculate the number of turns N on the secondary coil.",
      brief: {
        kind: "transformer",
        vp: 25000,
        vs: 400000,
        np: 100,
        ns: 1600,
        letters: { ns: "N" },
      },
    },
    {
      subject: "physics",
      question:
        "The transformer shown is 100% efficient. The current in the secondary coil is 0.5 A. Calculate the current in the primary coil.",
      brief: { kind: "transformer", vp: 12, vs: 48, np: 200, ns: 800, letters: {} },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const np = pick([
      10, 20, 40, 50, 100, 120, 200, 250, 400, 500, 800, 1000, 1200, 2000, 5000, 10000, 20000,
    ]);
    const ratio = pick([0.05, 0.1, 0.2, 0.25, 0.5, 1, 1.5, 2, 4, 5, 8, 10, 20]);
    const ns = Math.round(np * ratio);
    const vp = pick([1.5, 6, 12, 24, 110, 230, 240, 400, 11000, 25000, 33000, 132000]);
    const vs = Number(((vp * ns) / np).toFixed(2));
    const hide = pick([null, null, ...VALUES]);
    return {
      kind: "transformer",
      vp,
      vs,
      np,
      ns,
      letters: hide ? { [hide]: hide[0] === "v" ? "V" : "N" } : {},
    };
  },
};
