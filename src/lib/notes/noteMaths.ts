import type { ChromatogramDiagram, Note, NoteBlock, TlcDiagram } from "./noteFormat";

/**
 * The maths behind a note. Every number a road note's figures show is worked
 * out here from the figure's own data, and the page draws from the same
 * functions, so a picture and its readout can't disagree. noteMathsProblems
 * then holds the note to it: each figure's numbers must be possible and its
 * drawing must measure back to them, and every sum written out in the text
 * ("6.0 ÷ 8.0 = 0.75", "50 ÷ (20 + 50 + 30) × 100 = 50%") must be right.
 */

export const f1 = (n: number) => n.toFixed(1);

/** An Rf value: distance ÷ solvent front, to 2 decimal places. */
export const rfOf = (spot: number, front: number) => (spot / front).toFixed(2);

// ── TLC ─────────────────────────────────────────────────────────────────────

/** Where a plate is drawn: the baseline, the plate's top, and how many units 1 cm is. */
export function tlcGeometry(d: TlcDiagram) {
  const BASE = 250;
  const TOP = 22;
  // The front sits 20 units under the plate's top, whatever its length.
  const S = (BASE - TOP - 20) / d.front;
  return { BASE, TOP, S, frontY: BASE - d.front * S, spotY: (cm: number) => BASE - cm * S };
}

/** What the plate shows: which standards sit level with the mixture's spots. */
export function tlcReading(d: TlcDiagram) {
  const [mix, ...standards] = d.lanes;
  const matchOf = (cm: number) =>
    standards.find((l) => l.spots.some((s) => Math.abs(s - cm) < 1e-9));
  const found: string[] = [];
  for (const s of mix.spots) {
    const m = matchOf(s);
    if (m && !found.includes(m.name)) found.push(m.name);
  }
  return {
    mix,
    standards,
    found,
    absent: standards.map((l) => l.name).filter((n) => !found.includes(n)),
    unmatched: mix.spots.filter((s) => !matchOf(s)).length,
  };
}

const placesOf = (n: number) => (String(n).split(".")[1] ?? "").length;

function tlcProblems(d: TlcDiagram, at: string): string[] {
  const errs: string[] = [];
  if (!(d.front >= 3 && d.front <= 10) || placesOf(d.front) > 1)
    errs.push(`${at}: the solvent front must be 3–10 cm, to 1 decimal place`);
  const names = d.lanes.map((l) => l.name);
  if (new Set(names).size !== names.length) errs.push(`${at}: lane names must all be different`);
  const g = tlcGeometry(d);
  for (const l of d.lanes) {
    const sorted = [...l.spots].sort((a, b) => a - b);
    for (const s of sorted) {
      if (!(s >= 0.5 && s <= d.front - 0.5) || placesOf(s) > 1)
        errs.push(
          `${at}: ${l.name} spot ${s} cm must sit 0.5 cm clear of the baseline and front, to 1 decimal place`,
        );
      // The drawing measures back to the number it was drawn from.
      if (Math.abs((g.BASE - g.spotY(s)) / g.S - s) > 1e-9)
        errs.push(`${at}: ${l.name} spot ${s} cm is not drawn where it should be`);
    }
    if (sorted.some((s, i) => i > 0 && s - sorted[i - 1] < 0.8))
      errs.push(`${at}: ${l.name} has spots under 0.8 cm apart, so they would overlap`);
  }
  if (g.frontY < g.TOP) errs.push(`${at}: the solvent front is drawn off the plate`);
  if (d.mode === "run" && tlcReading(d).unmatched)
    errs.push(`${at}: every spot of the mixture must sit level with a standard`);
  return errs;
}

// ── Gas chromatogram ────────────────────────────────────────────────────────

/** The detector signal one peak gives at time t. Its area is the peak's `area`. */
export function peakSignal(
  d: ChromatogramDiagram,
  p: ChromatogramDiagram["peaks"][number],
  t: number,
) {
  const k = 1 / (d.width * Math.sqrt(2 * Math.PI));
  return p.area * k * Math.exp(-((t - p.t) ** 2) / (2 * d.width ** 2));
}

/** Each peak's share of the mixture, as a whole-number percentage. */
export function peakShares(d: ChromatogramDiagram): number[] {
  const total = d.peaks.reduce((s, p) => s + p.area, 0);
  return d.peaks.map((p) => Math.round((p.area / total) * 100));
}

/** The sum for one peak's share: "50 ÷ (20 + 50 + 30) × 100 = 50%". */
export function shareSum(d: ChromatogramDiagram, i: number) {
  return `${d.peaks[i].area} ÷ (${d.peaks.map((p) => p.area).join(" + ")}) × 100 = ${peakShares(d)[i]}%`;
}

function chromatogramProblems(d: ChromatogramDiagram, at: string): string[] {
  const errs: string[] = [];
  if (!Number.isInteger(d.tmax) || d.tmax < 2 || d.tmax > 30)
    errs.push(`${at}: tmax must be a whole number of minutes, 2–30`);
  if (!(d.width > 0 && d.width <= d.tmax / 10))
    errs.push(`${at}: width must be above 0 and at most a tenth of tmax`);
  const names = d.peaks.map((p) => p.name);
  if (new Set(names).size !== names.length) errs.push(`${at}: peak names must all be different`);
  d.peaks.forEach((p, i) => {
    if (!Number.isInteger(p.area) || p.area <= 0)
      errs.push(`${at}: peak ${p.name} needs a whole-number area above 0`);
    if (!(p.t >= 4 * d.width && p.t <= d.tmax - 4 * d.width))
      errs.push(`${at}: peak ${p.name} at ${p.t} min runs off the chart`);
    const prev = d.peaks[i - 1];
    if (prev && !(p.t - prev.t > 6 * d.width))
      errs.push(`${at}: peaks ${prev.name} and ${p.name} overlap, or are out of time order`);
    // The drawn peak holds the area it says it does.
    let area = 0;
    const h = d.width / 400;
    for (let t = p.t - 6 * d.width; t < p.t + 6 * d.width; t += h) area += peakSignal(d, p, t) * h;
    if (Math.abs(area - p.area) / p.area > 0.005)
      errs.push(`${at}: peak ${p.name} is drawn with area ${area.toFixed(2)}, not ${p.area}`);
  });
  if (peakShares(d).reduce((s, x) => s + x, 0) !== 100)
    errs.push(`${at}: the peaks' rounded percentages must add up to 100`);
  return errs;
}

// ── Sums in the text ────────────────────────────────────────────────────────

/** Every piece of text in a value, with **bold** markers taken out. */
function texts(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v.replace(/\*\*/g, ""));
  else if (Array.isArray(v)) v.forEach((x) => texts(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => texts(x, out));
  return out;
}

const NUM = String.raw`\d+(?:\.\d+)?`;
// Only a sum that stands on its own: nothing multiplied or divided into it
// before ("0.4 × 80 ÷ 0.005"), and its answer not a power of ten ("= 2.5 × 10⁻³").
const BEFORE = String.raw`(?<![\d.,)(×÷+\-−*/^]\s?)`;
const AFTER = String.raw`(?![\d.]\d|\s?[×÷*/^])`;
const DIVIDE = new RegExp(String.raw`${BEFORE}(${NUM}) ÷ (${NUM}) = (${NUM})${AFTER}`, "g");
const SHARE = new RegExp(String.raw`${BEFORE}(${NUM}) ÷ \(([\d. +]+)\) × 100 = (${NUM})%`, "g");

/** Whether `got`, written to `dp` places, is `exact` rounded (half up, so 0.2125 → 0.213). */
const roundsTo = (exact: number, got: string, dp: number) =>
  Math.abs(exact - Number(got)) <= 0.5 * 10 ** -dp + 1e-9;

/** Each "a ÷ b = c" and "a ÷ (x + y) × 100 = n%" in a piece of text that does not add up. */
export function wrongSums(text: string): string[] {
  const bad: string[] = [];
  for (const m of text.matchAll(DIVIDE)) {
    // Held to as many decimal places as it is written with: "0.50" means 2.
    const dp = (m[3].split(".")[1] ?? "").length;
    if (!roundsTo(Number(m[1]) / Number(m[2]), m[3], dp)) bad.push(m[0]);
  }
  for (const m of text.matchAll(SHARE)) {
    const sum = m[2].split("+").reduce((s, x) => s + Number(x), 0);
    const dp = (m[3].split(".")[1] ?? "").length;
    if (!roundsTo((Number(m[1]) / sum) * 100, m[3], dp)) bad.push(m[0]);
  }
  return bad;
}

/** Everything wrong with a note's maths: its figures' numbers, and every sum in its text. */
export function noteMathsProblems(note: Note): string[] {
  const errs: string[] = [];
  const walk = (blocks: NoteBlock[] | undefined, at: string) =>
    (blocks ?? []).forEach((b, i) => {
      if (b.type !== "diagram") return;
      const where = `${at}.blocks[${i}].diagram`;
      if (b.diagram.kind === "tlc") errs.push(...tlcProblems(b.diagram, where));
      if (b.diagram.kind === "chromatogram") errs.push(...chromatogramProblems(b.diagram, where));
    });
  (note.sections ?? []).forEach((s, i) => walk(s.blocks, `sections[${i}]`));
  for (const [b, l] of Object.entries(note.boards ?? {}))
    (l?.extra ?? []).forEach((s, i) => walk(s.blocks, `boards.${b}.extra[${i}]`));
  const { meta: _meta, ...words } = note;
  for (const t of texts(words))
    for (const sum of wrongSums(t)) errs.push(`this sum is wrong: "${sum}"`);
  return errs;
}
