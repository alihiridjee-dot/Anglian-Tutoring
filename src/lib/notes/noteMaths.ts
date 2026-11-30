import type { ChromatogramDiagram, NmrDiagram, Note, NoteBlock, TlcDiagram } from "./noteFormat";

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

// ── NMR spectrum ────────────────────────────────────────────────────────────

const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉";

/** How many atoms of one element a formula holds: "CH₃" has 3 H, "(CH₃)₂" 6, "C₆H₅" 6 C. */
export function atomCount(formula: string, element: string): number {
  const t = formula.replace(/[₀-₉]/g, (c) => String(SUBSCRIPTS.indexOf(c)));
  let i = 0;
  const num = () => {
    let s = "";
    while (i < t.length && /\d/.test(t[i])) s += t[i++];
    return s ? Number(s) : 1;
  };
  const group = (): number => {
    let total = 0;
    while (i < t.length) {
      const c = t[i];
      if (c === "(") {
        i++;
        const inner = group();
        i++;
        total += inner * num();
      } else if (c === ")") return total;
      else if (/[A-Z]/.test(c)) {
        let sym = c;
        i++;
        if (i < t.length && /[a-z]/.test(t[i])) sym += t[i++];
        const n = num();
        if (sym === element) total += n;
      } else i++;
    }
    return total;
  };
  return group();
}

const SPLITS = [
  "singlet",
  "doublet",
  "triplet",
  "quartet",
  "quintet",
  "sextet",
  "septet",
  "octet",
  "nonet",
];

/**
 * What each peak of a spectrum says, worked out from the formula: the parts
 * it comes from, how many H atoms that is (its area), and for ¹H the H atoms
 * next door (n) and the n + 1 lines they split it into.
 */
export function nmrPeaks(d: NmrDiagram) {
  return d.peaks.map((p, i) => {
    const parts = d.formula.filter((f) => f.peak === i).map((f) => f.text);
    const nextParts = (p.next ?? []).map((k) => d.formula[k]?.text ?? "");
    const proton = d.nucleus === "1H";
    const h = parts.reduce((s, t) => s + atomCount(t, "H"), 0);
    const n = proton ? nextParts.reduce((s, t) => s + atomCount(t, "H"), 0) : 0;
    return {
      group: parts.join(" and "),
      h,
      n,
      nextGroup: nextParts.join(" and "),
      lines: n + 1,
      split: SPLITS[n] ?? `${n + 1} lines`,
    };
  });
}

/** Where a spectrum is drawn: the δ scale runs from `max` at X0 to 0 at X1. */
export const NMR = { X0: 22, X1: 378, Y0: 196, H: 128, GAP: 4.5 } as const;

/** The scale, and each peak's lines: where each sits and how tall it is (0–1). */
export function nmrGeometry(d: NmrDiagram) {
  const x = (shift: number) => NMR.X1 - (shift / d.max) * (NMR.X1 - NMR.X0);
  const info = nmrPeaks(d);
  const proton = d.nucleus === "1H";
  const choose = (n: number, k: number) => {
    let c = 1;
    for (let j = 1; j <= k; j++) c = (c * (n - k + j)) / j;
    return c;
  };
  // A line's size is the peak's H atoms shared out by Pascal's triangle, so a
  // whole multiplet holds the peak's area. ¹³C lines are all drawn the same.
  const raw = d.peaks.map((p, i) => {
    const { n, h } = info[i];
    return Array.from({ length: n + 1 }, (_, k) => ({
      x: x(p.shift) + (k - n / 2) * NMR.GAP,
      size: proton ? (h * choose(n, k)) / 2 ** n : 1,
    }));
  });
  const top = Math.max(...raw.flat().map((l) => l.size));
  const peaks = raw.map((ls) => ls.map((l) => ({ x: l.x, height: l.size / top })));
  return { x, peaks, tms: d.tms ? x(0) : null };
}

function nmrProblems(d: NmrDiagram, at: string): string[] {
  const errs: string[] = [];
  const proton = d.nucleus === "1H";
  if (
    proton
      ? !(Number.isInteger(d.max) && d.max >= 4 && d.max <= 14)
      : !(d.max % 10 === 0 && d.max >= 50 && d.max <= 240)
  )
    errs.push(
      `${at}: max must be ${proton ? "a whole number of ppm, 4–14" : "a multiple of 10 ppm, 50–240"}`,
    );
  if (d.formula.map((f) => f.text).join("").length > 28)
    errs.push(`${at}: the formula is too long to fit on a phone (28 characters at most)`);
  d.formula.forEach((f, k) => {
    if (f.peak != null && !d.peaks[f.peak])
      errs.push(`${at}: formula part ${k} (${f.text}) names a peak that isn't there`);
  });
  const info = nmrPeaks(d);
  d.peaks.forEach((p, i) => {
    const name = `peak ${i} (δ ${p.shift})`;
    if (proton ? placesOf(p.shift) > 1 : !Number.isInteger(p.shift))
      errs.push(
        `${at}: ${name} must be given ${proton ? "to 1 decimal place" : "as a whole number"}`,
      );
    const edge = proton ? 0.3 : 3;
    if (!(p.shift >= edge && p.shift <= d.max - edge))
      errs.push(`${at}: ${name} runs off the scale`);
    const mine = d.formula.flatMap((f, k) => (f.peak === i ? [k] : []));
    if (!mine.length) errs.push(`${at}: ${name} has no part of the formula naming it`);
    if (proton) {
      if (mine.length && info[i].h < 1)
        errs.push(`${at}: ${name} comes from parts with no H atoms`);
      for (const k of p.next ?? []) {
        if (!d.formula[k]) errs.push(`${at}: ${name} has a next part ${k} that isn't there`);
        else if (mine.includes(k)) errs.push(`${at}: ${name} can't be split by its own H atoms`);
        else if (!atomCount(d.formula[k].text, "H"))
          errs.push(`${at}: ${name} is split by ${d.formula[k].text}, which has no H atoms`);
      }
      if (info[i].n > 8) errs.push(`${at}: ${name} is split by over 8 H atoms`);
      if (p.alone != null && info[i].n) errs.push(`${at}: ${name} is split, so it can't be alone`);
      if (p.swap && (info[i].n || !mine.some((k) => /[ON]H/.test(d.formula[k].text))))
        errs.push(`${at}: ${name} swaps with D₂O, so it must be an unsplit O–H or N–H`);
    } else {
      if (p.next != null || p.alone != null || p.swap != null)
        errs.push(`${at}: ${name}: next, alone and swap are for ¹H spectra only`);
      if (mine.some((k) => !atomCount(d.formula[k].text, "C")))
        errs.push(`${at}: ${name} comes from a part with no carbon`);
    }
  });
  // Peaks (and TMS) far enough apart that their lines and labels don't touch.
  const g = nmrGeometry(d);
  const spans = g.peaks.map((ls, i) => ({
    name: `δ ${d.peaks[i].shift}`,
    lo: ls[0].x,
    hi: ls[ls.length - 1].x,
  }));
  if (g.tms != null) spans.push({ name: "TMS", lo: g.tms, hi: g.tms });
  spans.sort((a, b) => a.lo - b.lo);
  spans.forEach((s, i) => {
    const prev = spans[i - 1];
    if (prev && s.lo - prev.hi < 24)
      errs.push(`${at}: the peaks at ${prev.name} and ${s.name} are drawn too close together`);
  });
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
      if (b.diagram.kind === "nmr") errs.push(...nmrProblems(b.diagram, where));
    });
  (note.sections ?? []).forEach((s, i) => walk(s.blocks, `sections[${i}]`));
  for (const [b, l] of Object.entries(note.boards ?? {}))
    (l?.extra ?? []).forEach((s, i) => walk(s.blocks, `boards.${b}.extra[${i}]`));
  const { meta: _meta, ...words } = note;
  for (const t of texts(words))
    for (const sum of wrongSums(t)) errs.push(`this sum is wrong: "${sum}"`);
  return errs;
}
