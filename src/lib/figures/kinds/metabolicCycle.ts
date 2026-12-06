/**
 * The Calvin cycle or the Krebs cycle as a ring of round stops, clockwise
 * from the top: the carbon number of each compound inside its stop ("5C"),
 * its name beside it, arrows round the ring, and the molecules that join or
 * leave the cycle on short arrows in and out. The compounds and their carbon
 * numbers come from the table below; the brief picks the cycle and which
 * names or numbers to hide as letters. The checker reads every number back
 * off the drawing and works each step's carbon sum from what is written.
 */
import { isAskedLetter } from "./checked";
import { arc, besideStop, clockwise, fromBox, onRing, textBox } from "./batchBioE";
import type { Pt } from "../figureCheck";
import { and } from "../figureSvg";
import type { FigureKind } from "./kind";
import { drawParts, partProblems, type Part } from "./parts";

export type MetabolicPathway = "calvin" | "krebs";

export type MetabolicCycleBrief = {
  kind: "metabolic-cycle";
  pathway: MetabolicPathway;
  /** Stop names and carbon numbers shown as a letter, by the stop's key. */
  hide: { names: Record<string, string>; carbons: Record<string, string> };
};

type Stop = { key: string; name: string | null; carbons: number };
/** A molecule joining (in) or leaving (out) the cycle at a step: the step from stop `step` to the next. */
type Side = { step: number; dir: "in" | "out"; name: string; carbons: number | null };
/** One step's carbon count, per three turns of the cycle: [what, how many] on each side. */
type Sum = { from: [string, number][]; to: [string, number][] };

export const CYCLES: Record<
  MetabolicPathway,
  { stops: Stop[]; sides: Side[]; sums: Sum[]; centre: Pt; R: number }
> = {
  calvin: {
    stops: [
      { key: "RuBP", name: "RuBP", carbons: 5 },
      { key: "GP", name: "GP", carbons: 3 },
      { key: "TP", name: "TP", carbons: 3 },
    ],
    sides: [
      { step: 0, dir: "in", name: "CO₂", carbons: 1 },
      { step: 2, dir: "out", name: "glucose", carbons: null },
    ],
    // Three RuBP fix three CO₂ into six GP; six TP give back three RuBP, and one TP leaves.
    sums: [
      {
        from: [
          ["RuBP", 3],
          ["CO₂", 3],
        ],
        to: [["GP", 6]],
      },
      { from: [["GP", 6]], to: [["TP", 6]] },
      {
        from: [["TP", 6]],
        to: [
          ["RuBP", 3],
          ["TP", 1],
        ],
      },
    ],
    centre: [180, 112],
    R: 62,
  },
  krebs: {
    stops: [
      { key: "oxaloacetate", name: "oxaloacetate", carbons: 4 },
      { key: "citrate", name: "citrate", carbons: 6 },
      { key: "5C compound", name: null, carbons: 5 },
      { key: "4C compound", name: null, carbons: 4 },
    ],
    sides: [
      { step: 0, dir: "in", name: "acetyl CoA", carbons: 2 },
      { step: 1, dir: "out", name: "CO₂", carbons: 1 },
      { step: 2, dir: "out", name: "CO₂", carbons: 1 },
    ],
    sums: [
      {
        from: [
          ["oxaloacetate", 1],
          ["acetyl CoA", 1],
        ],
        to: [["citrate", 1]],
      },
      {
        from: [["citrate", 1]],
        to: [
          ["5C compound", 1],
          ["CO₂", 1],
        ],
      },
      {
        from: [["5C compound", 1]],
        to: [
          ["4C compound", 1],
          ["CO₂", 1],
        ],
      },
      { from: [["4C compound", 1]], to: [["oxaloacetate", 1]] },
    ],
    centre: [140, 100],
    R: 56,
  },
};

const H = 200;
/** A stop's radius, and how far its name sits outside it. */
const STOP_R = 16;
const NAME_GAP = 6;
/** An arrow in or out runs radially between these distances from the ring's centre, past R. */
const SIDE_NEAR = 6;
const SIDE_FAR = 36;

const sideText = (s: Side) => (s.carbons === null ? s.name : `${s.name} (${s.carbons}C)`);

function layout(b: MetabolicCycleBrief): Part[] {
  const { stops, sides, centre, R } = CYCLES[b.pathway];
  const n = stops.length;
  const angle = (i: number) => (2 * Math.PI * i) / n;
  const trim = (STOP_R + 5) / R;
  const parts: Part[] = [];
  stops.forEach((s, i) => {
    const at = onRing(centre, R, angle(i));
    const carbons = b.hide.carbons[s.key];
    parts.push(
      { what: `stop for ${s.key}`, el: "circle", cls: "qf-box", pts: [at], r: STOP_R },
      {
        what: `carbon number of ${s.key}`,
        el: "text",
        cls: "qf-strong",
        pts: [[at[0], at[1] + 5.5]],
        anchor: "middle",
        lines: [carbons ?? `${s.carbons}C`],
      },
    );
    const name = b.hide.names[s.key] ?? s.name;
    if (name) {
      const cls = b.hide.names[s.key] ? "qf-strong" : "qf-text";
      const p = besideStop(at, angle(i), STOP_R, NAME_GAP, [name], cls);
      parts.push({
        what: `name of ${s.key}`,
        el: "text",
        cls,
        pts: [[p.x, p.y]],
        anchor: p.anchor,
        lines: [name],
      });
    }
    parts.push({
      what: `arrow from ${s.key} to ${stops[(i + 1) % n].key}`,
      el: "polyline",
      cls: "qf-line",
      pts: arc(centre, R, angle(i) + trim, angle(i + 1) - trim),
      heads: "end",
    });
  });
  for (const s of sides) {
    const a = angle(s.step + 0.5);
    const [near, far] = [onRing(centre, R + SIDE_NEAR, a), onRing(centre, R + SIDE_FAR, a)];
    parts.push({
      what: `arrow for ${s.name} ${s.dir === "in" ? "joining" : "leaving"} the cycle`,
      el: "line",
      cls: "qf-line",
      pts: s.dir === "in" ? [far, near] : [near, far],
      heads: "end",
    });
    const up = Math.cos(a) > 0;
    const right = Math.sin(a) > 0;
    parts.push({
      what: `label for ${s.name}`,
      el: "text",
      cls: "qf-text",
      pts: [[far[0] + (right ? 3 : -3), far[1] + (up ? -2 : 13)]],
      anchor: right ? "start" : "end",
      lines: [sideText(s)],
    });
  }
  return parts;
}

/** A stop's carbon number as written, or null for anything else. */
const carbonsOf = (s: string) => (/^(\d+)C$/.test(s) ? Number(s.slice(0, -1)) : null);

const PATHWAYS: MetabolicPathway[] = ["calvin", "krebs"];

export const metabolicCycle: FigureKind<MetabolicCycleBrief> = {
  kind: "metabolic-cycle",
  name: "a metabolic cycle",
  guide:
    'pathway: "calvin" (stops RuBP, GP, TP; CO₂ in, glucose out) or "krebs" (stops oxaloacetate, citrate, "5C compound", "4C compound"; acetyl CoA in, CO₂ out twice). The website draws the cycle as a ring of round stops, clockwise from the top, each compound\'s carbon number inside its stop ("5C") and its name beside it (the 5C and 4C compounds have no name). hide: {names: {}, carbons: {}}: a letter for each stop name or carbon number the question asks for, by stop ({"names": {"GP": "X"}} or {"carbons": {"citrate": "Y"}}); letters differ and are not C.',
  read(raw, fits) {
    const pathway = raw.pathway as MetabolicPathway;
    if (!PATHWAYS.includes(pathway)) return { problem: 'needs pathway "calvin" or "krebs"' };
    const { stops } = CYCLES[pathway];
    const hide = (raw.hide ?? { names: {}, carbons: {} }) as Record<string, unknown>;
    if (!hide || typeof hide !== "object" || Array.isArray(hide))
      return { problem: "needs hide as {names: {}, carbons: {}}" };
    const extra = Object.keys(hide).find((k) => k !== "names" && k !== "carbons");
    if (extra) return { problem: `has hide.${extra}; hide holds only names and carbons` };
    const brief: MetabolicCycleBrief = {
      kind: "metabolic-cycle",
      pathway,
      hide: { names: {}, carbons: {} },
    };
    const used = new Set<string>();
    for (const part of ["names", "carbons"] as const) {
      const map = (hide[part] ?? {}) as Record<string, unknown>;
      if (!map || typeof map !== "object" || Array.isArray(map))
        return { problem: `needs hide.${part} as {stop: letter}` };
      for (const [key, letter] of Object.entries(map)) {
        const stop = stops.find((s) => s.key === key);
        if (!stop)
          return {
            problem: `has hide.${part}.${key}, which is not a stop of the ${pathway} cycle (${and(stops.map((s) => s.key))})`,
          };
        if (part === "names" && !stop.name)
          return { problem: `hides the name of the ${key}, which has no name drawn` };
        if (!isAskedLetter(letter) || letter === "C")
          return { problem: "needs one letter (not C) for each name or number hidden" };
        if (used.has(letter)) return { problem: "uses the same letter twice" };
        used.add(letter);
        brief.hide[part][key] = letter;
      }
    }
    const problems = fits(brief);
    return problems.length ? { problem: problems[0] } : { brief };
  },
  draw(b) {
    const { stops, sides } = CYCLES[b.pathway];
    const stopText = (s: Stop) => {
      const name = b.hide.names[s.key] ?? s.name;
      const carbons = b.hide.carbons[s.key] ?? `${s.carbons}C`;
      return name ? `${name} (${carbons})` : carbons;
    };
    return {
      svg: drawParts(H, layout(b)),
      alt: `A cycle of ${stops.length} round stops joined by arrows going clockwise, each stop marked with a carbon number: ${stops.map(stopText).join(", then ")}, then back to the first. ${and(sides.map((s) => `${sideText(s)} ${s.dir === "in" ? "joins" : "leaves"} between ${stopText(stops[s.step])} and ${stopText(stops[(s.step + 1) % stops.length])}`))}.`,
    };
  },
  check(b, d, t) {
    const out = partProblems(layout(b), d, t);
    const { stops, sides, sums } = CYCLES[b.pathway];
    const n = stops.length;
    // The stops as drawn, in ring order.
    const circles = d.shapes.filter((s) => s.name === "circle" && s.cls === "qf-box");
    if (circles.length !== n) {
      out.push(`The cycle has ${circles.length} stops drawn; the ${b.pathway} cycle has ${n}`);
      return out;
    }
    const ring = clockwise(circles.map((c) => c.at)).map((i) => circles[i]);
    const texts = t.pieces();
    const read = new Map<string, number>();
    ring.forEach((c, i) => {
      const s = stops[i];
      const inside = texts.filter(
        (p) => Math.hypot(p.x - c.at[0], p.y - 5.5 - c.at[1]) < c.r && p.anchor === "middle",
      );
      const want = b.hide.carbons[s.key] ?? `${s.carbons}C`;
      if (inside.length !== 1 || inside[0].text !== want) {
        out.push(
          `Stop ${i + 1} round the cycle (the ${s.key}) should hold "${want}"; it holds ${inside.map((p) => `"${p.text}"`).join(" ") || "nothing"}`,
        );
        return;
      }
      const v = carbonsOf(inside[0].text);
      if (v !== null) read.set(s.key, v);
    });
    // Each ring arrow from one stop to the next, clockwise.
    const nearStop = (p: Pt) =>
      ring.findIndex((c) => Math.hypot(p[0] - c.at[0], p[1] - c.at[1]) < c.r + 10);
    const steps = d.arrows.filter((a) => nearStop(a.from) >= 0 && nearStop(a.to) >= 0);
    for (let i = 0; i < n; i++)
      if (!steps.some((a) => nearStop(a.from) === i && nearStop(a.to) === (i + 1) % n))
        out.push(
          `No arrow runs from the ${stops[i].key} to the ${stops[(i + 1) % n].key}, the next stop clockwise`,
        );
    if (steps.length !== n) out.push(`The ring has ${steps.length} arrows between stops, not ${n}`);
    // The arrows in and out: which step each meets, which way, and the number written at its outer end.
    const c: Pt = [
      ring.reduce((s, q) => s + q.at[0], 0) / n,
      ring.reduce((s, q) => s + q.at[1], 0) / n,
    ];
    const R = Math.hypot(ring[0].at[0] - c[0], ring[0].at[1] - c[1]);
    const sideArrows = d.arrows.filter((a) => !steps.includes(a));
    const sideRead: { step: number; dir: "in" | "out"; name: string; carbons: number | null }[] =
      [];
    for (const a of sideArrows) {
      const dist = (p: Pt) => Math.hypot(p[0] - c[0], p[1] - c[1]);
      const dir = dist(a.to) < dist(a.from) ? "in" : "out";
      const outer = dir === "in" ? a.from : a.to;
      const inner = dir === "in" ? a.to : a.from;
      if (Math.abs(dist(inner) - R) > 10) continue;
      // Which step: the stop its inner end comes after, going clockwise.
      const order = clockwise([...ring.map((q) => q.at), inner]);
      const at = order.indexOf(n);
      const step = order[(at + n) % (n + 1)];
      const label = texts
        .map((p) => ({
          p,
          gap: fromBox(outer, textBox([p.text], p.cls, p.x, p.y, p.anchor as "start")),
        }))
        .sort((x, y) => x.gap - y.gap)[0];
      if (!label || label.gap > 8) {
        out.push(`The ${dir} arrow at ${t.at(outer)} has no label at its outer end`);
        continue;
      }
      const m = /^(.*?)(?: \((\d+)C\))?$/.exec(label.p.text)!;
      sideRead.push({ step, dir, name: m[1], carbons: m[2] ? Number(m[2]) : null });
    }
    for (const s of sides)
      if (
        !sideRead.some(
          (r) =>
            r.step === s.step && r.dir === s.dir && r.name === s.name && r.carbons === s.carbons,
        )
      )
        out.push(
          `No arrow ${s.dir === "in" ? "into" : "out of"} the step from the ${stops[s.step].key} to the ${stops[(s.step + 1) % n].key} is labelled "${sideText(s)}"`,
        );
    if (sideRead.length !== sides.length)
      out.push(`The cycle has ${sideRead.length} arrows in or out; it needs ${sides.length}`);
    // Every step's carbon, from the numbers written: what goes in equals what comes out.
    for (const s of sideRead) if (s.carbons !== null) read.set(s.name, s.carbons);
    sums.forEach((sum, i) => {
      const total = (side: [string, number][]) =>
        side.reduce(
          (acc, [k, m]) => (acc === null || !read.has(k) ? null : acc + m * read.get(k)!),
          0 as number | null,
        );
      const [a, z] = [total(sum.from), total(sum.to)];
      if (a !== null && z !== null && a !== z)
        out.push(
          `The carbon written does not add up at the step from the ${stops[i].key}: ${a} carbons in, ${z} out`,
        );
    });
    return out;
  },
  samples: [
    {
      subject: "biology",
      question:
        "The diagram shows the Calvin cycle. Name the compound labelled X and explain why it is needed for the cycle to continue.",
      brief: {
        kind: "metabolic-cycle",
        pathway: "calvin",
        hide: { names: { RuBP: "X" }, carbons: {} },
      },
    },
    {
      subject: "biology",
      question:
        "The diagram shows the Krebs cycle. How many carbon atoms are in one molecule of compound Y? Explain your answer using the diagram.",
      brief: {
        kind: "metabolic-cycle",
        pathway: "krebs",
        hide: { names: {}, carbons: { citrate: "Y" } },
      },
    },
    {
      subject: "biology",
      question:
        "The diagram shows the Calvin cycle. Name compound A and state the two products of the light-dependent reaction needed to make it from GP.",
      brief: {
        kind: "metabolic-cycle",
        pathway: "calvin",
        hide: { names: { TP: "A" }, carbons: {} },
      },
    },
  ],
  random(r) {
    const pathway: MetabolicPathway = r() < 0.5 ? "calvin" : "krebs";
    const { stops } = CYCLES[pathway];
    const letters = ["A", "B", "X", "Y", "Z"];
    const hide = { names: {} as Record<string, string>, carbons: {} as Record<string, string> };
    for (const s of stops) {
      if (s.name && r() < 0.3) hide.names[s.key] = letters.shift()!;
      if (r() < 0.25) hide.carbons[s.key] = letters.shift()!;
    }
    // Now and then a stop the cycle does not have, or C as a letter, which read refuses.
    if (r() < 0.1) hide.names.glucose = "Q";
    if (r() < 0.1) hide.carbons[stops[0].key] = "C";
    return { kind: "metabolic-cycle", pathway, hide };
  },
};
