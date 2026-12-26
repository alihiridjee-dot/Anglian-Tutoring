/**
 * The revision-note format.
 *
 * One note per *concept* (see scripts/notes/concepts), shared by every board
 * that teaches it, plus a thin per-board layer holding the parts that come
 * from that board's own papers: its spec codes, the mark-scheme phrases that
 * score, the usual mistakes and a worked past-paper question.
 *
 * The shape is deliberately small. A note is prose, lists, numbered steps,
 * tables and a handful of diagram kinds — enough to explain GCSE science
 * clearly, and few enough that every note looks like every other note.
 *
 * Inline text supports **bold** and nothing else.
 */

import { evaluate, parseFormula, variablesOf } from "./formula";

export const NOTE_FORMAT_VERSION = 1;

/**
 * A board layer is keyed by the student's course, i.e. board and level. GCSE
 * layers keep the bare board name; IGCSE layers end in "_igcse" and A-level
 * layers in "_alevel", so Edexcel GCSE, IGCSE and A-level never collide.
 */
export const NOTE_BOARDS = [
  "aqa",
  "edexcel",
  "ocr",
  "cambridge_igcse",
  "edexcel_igcse",
  "aqa_alevel",
  "edexcel_alevel",
  "ocr_alevel",
  "cambridge_alevel",
] as const;
export type NoteBoard = (typeof NOTE_BOARDS)[number];

/** How a layer is named on screen: "IGCSE Biology · Cambridge". */
export const NOTE_COURSE: Record<
  NoteBoard,
  { level: "GCSE" | "IGCSE" | "A-level"; board: string }
> = {
  aqa: { level: "GCSE", board: "AQA" },
  edexcel: { level: "GCSE", board: "Edexcel" },
  ocr: { level: "GCSE", board: "OCR" },
  cambridge_igcse: { level: "IGCSE", board: "Cambridge" },
  edexcel_igcse: { level: "IGCSE", board: "Edexcel" },
  aqa_alevel: { level: "A-level", board: "AQA" },
  edexcel_alevel: { level: "A-level", board: "Edexcel" },
  ocr_alevel: { level: "A-level", board: "OCR" },
  cambridge_alevel: { level: "A-level", board: "Cambridge" },
};

/**
 * The layer a student on this board and level reads, or undefined when notes
 * have no layer for the course. Combined-science (trilogy) AQA reads the AQA layer.
 */
export function noteLayerFor(board: string | undefined, level: string | null | undefined) {
  if (!board) return undefined;
  const key = level === "igcse" ? `${board}_igcse` : level === "alevel" ? `${board}_alevel` : board;
  return (NOTE_BOARDS as readonly string[]).includes(key) ? (key as NoteBoard) : undefined;
}

/**
 * The subject a note's id names, or null for an id that isn't a note's. Every
 * id is "bio-", "chem-" or "phys-" and a number, with "a" in front for A-level
 * and "i" for IGCSE. Read from the id because a note in a subject the student
 * doesn't take is hidden from them along with its subject.
 */
export function subjectOfNoteId(id: string): "biology" | "chemistry" | "physics" | null {
  const m = /^[ai]?(bio|chem|phys)-\d+$/.exec(id);
  if (!m) return null;
  return m[1] === "bio" ? "biology" : m[1] === "chem" ? "chemistry" : "physics";
}

/**
 * The layer to show. A student who sits the subject sees their own layer or
 * none: another board's codes, extra sections and worked example are not
 * theirs to revise from. Only a reader with no course in the subject falls
 * back, to the first layer at the same level.
 */
export function pickNoteLayer(
  layers: NoteBoard[],
  own: NoteBoard | undefined,
  level: string | null | undefined,
  sitsSubject = own !== undefined,
): NoteBoard | undefined {
  if (own && layers.includes(own)) return own;
  if (sitsSubject) return undefined;
  const want = level === "igcse" ? "IGCSE" : level === "alevel" ? "A-level" : "GCSE";
  return layers.find((b) => NOTE_COURSE[b].level === want);
}

export type NoteBlock =
  | { type: "paragraph"; text: string }
  | { type: "subheading"; text: string }
  | { type: "list"; items: string[] }
  /** Key words, each with a one-line meaning. Shown as a panel, not buried in prose. */
  | { type: "definitions"; items: { term: string; meaning: string }[] }
  /**
   * An equation in its own box. `arrows` point a short label at a part of the
   * formula ("W" → "Weight (N)"); `where` is for anything an arrow can't say.
   */
  | {
      type: "equation";
      label?: string;
      formula: string;
      arrows?: EquationArrow[];
      where?: string[];
    }
  /** The two to four things to take away from a section. */
  | { type: "key-points"; items: string[] }
  /** Numbered steps. On a road note a step can say why it is done, beside a small picture of it. */
  | { type: "steps"; items: { lead: string; text: string; why?: string; picture?: StepPicture }[] }
  | { type: "table"; columns: string[]; rows: string[][] }
  | { type: "diagram"; diagram: NoteDiagram }
  /** Rows that each start with an emoji: a bold lead, then the rest of the line. */
  | { type: "rows"; items: EmojiRow[] }
  /** One thing the mark schemes reward or take away, said plainly. */
  | { type: "tip"; text: string }
  /** What students get wrong, each beside what to do instead. */
  | { type: "mistakes"; items: { wrong: string; right: string }[] }
  /** A word equation written as a fraction: lhs = top ÷ bottom, then rhs if given ("× 100"). */
  | { type: "fraction"; lhs: string; top: string; bottom: string; rhs?: string }
  /** A calculation worked one numbered line at a time. */
  | { type: "worked"; items: string[] }
  /** One question with tappable answers, marked on the spot. `answer` is an index into `options`. */
  | {
      type: "quick-check";
      q: string;
      options: string[];
      answer: number;
      right: string;
      wrong: string;
    }
  /** Something everyday that works the same way, with what each part of it stands for. */
  | { type: "analogy"; text: string; animation?: NoteAnimation; map: EmojiRow[] };

/** A row led by an emoji: "⏩ **The walkway** is the mobile phase." */
export interface EmojiRow {
  emoji: string;
  lead: string;
  text: string;
}

/** The small drawings a step can sit beside. The app draws them. */
export const STEP_PICTURES = ["tlc-spot", "tlc-develop", "tlc-stop", "tlc-show"] as const;
export type StepPicture = (typeof STEP_PICTURES)[number];

/** The looping animations a note can show. The app draws them. */
export const NOTE_ANIMATIONS = ["walkway", "two-pulls", "column"] as const;
export type NoteAnimation = (typeof NOTE_ANIMATIONS)[number];

/** A section of a note. On a road note every section is a stop: an emoji and a few words. */
export interface NoteSection {
  heading: string;
  stop?: { emoji: string; word: string };
  blocks: NoteBlock[];
}

/**
 * An arrow from a short label to one part of an equation's formula, so the
 * picture says what a sentence would: the small 2 in H₂O, the m in E = ½mv².
 */
export interface EquationArrow {
  /** The characters to point at, exactly as the formula writes them: "₂", "m", "(aq)". */
  point: string;
  /**
   * Where `point` is, when it comes up more than once: a stretch of the
   * formula around it that is found only once ("2H₂O" for the small 2 in
   * water, not the one in O₂), with `point` in it once.
   */
  in?: string;
  /** What that part is, in a few words: "Part of the formula: never change it". */
  label: string;
}

/** Enough arrows to replace a "where" list, few enough to stay clear on a phone. */
export const MAX_EQUATION_ARROWS = 4;
export const MAX_ARROW_LABEL_WORDS = 7;
export const MAX_ARROW_LABEL_CHARS = 44;
/** Arrows replace the "where" list, so a box with arrows keeps only what they can't say. */
export const MAX_WHERE_WITH_ARROWS = 2;

/** Every place `part` starts in `text`, overlapping ones included. */
function occurrences(text: string, part: string): number[] {
  const at: number[] = [];
  for (let i = text.indexOf(part); i >= 0; i = text.indexOf(part, i + 1)) at.push(i);
  return at;
}

/** The characters an arrow points at, as [start, end) in the formula, or why it can't be found. */
export function arrowSpan(
  formula: string,
  arrow: Pick<EquationArrow, "point" | "in">,
): { start: number; end: number } | { problem: string } {
  const { point } = arrow;
  if (!point) return { problem: "says nothing to point at" };
  const around = arrow.in ?? point;
  const inside = occurrences(around, point);
  if (inside.length !== 1)
    return {
      problem: inside.length
        ? `"${point}" is in "${around}" ${inside.length} times; "in" must hold it once`
        : `"${point}" is not in "${around}"`,
    };
  const found = occurrences(formula, around);
  if (found.length !== 1)
    return {
      problem: found.length
        ? `"${around}" is in the formula ${found.length} times; give "in" a stretch of the formula around it that is found once`
        : `"${around}" is not in the formula "${formula}"`,
    };
  const start = found[0] + inside[0];
  return { start, end: start + point.length };
}

/** A line graph of one or more series over a shared x axis. Shape, not data: y is 0–1. */
export interface LineGraphDiagram {
  kind: "line-graph";
  alt: string;
  x: { label: string; min: number; max: number; ticks: number[]; unit?: string };
  /** `zero` (0–1) draws a labelled zero line, for quantities that go negative, e.g. change in mass. */
  y: { label: string; zero?: number };
  series: { name: string; points: [number, number][] }[];
  markers?: { x: number; label: string }[];
  bands?: { from: number; to: number; label: string }[];
}

/** Boxes joined by arrows; `loop` draws the arrow back from the last box to the first. */
export interface FlowDiagram {
  kind: "flow";
  alt: string;
  steps: string[];
  loop?: boolean;
}

/** Two or more things side by side, compared feature by feature. */
export interface CompareDiagram {
  kind: "compare";
  alt: string;
  items: string[];
  rows: { feature: string; values: string[] }[];
}

/**
 * Pick one option and see what happens, e.g. a salt solution and its
 * electrolysis products, or two parents and their offspring.
 */
export interface PredictorDiagram {
  kind: "predictor";
  alt: string;
  /** "Pick a salt solution" */
  prompt: string;
  /** The rows every result has, e.g. ["Negative electrode", "Positive electrode", "What you see"]. */
  result_labels: string[];
  options: { label: string; results: string[]; explanation?: string; scene?: PredictorScene }[];
}

/**
 * An illustrated scene drawn above a predictor's result. If one option has a
 * scene, every option must. Scenes are drawn by the app; a note only fills them in.
 */
export type PredictorScene = ElectrolysisScene | TubesScene | FlameScene | EnergyProfileScene;

/** Colours a tube, flame or indicator can be. The app owns the exact shades. */
export const SCENE_COLOURS = [
  "colourless",
  "white",
  "cream",
  "pale-yellow",
  "yellow",
  "orange",
  "orange-red",
  "brick-red",
  "red",
  "crimson",
  "pink",
  "purple",
  "lilac",
  "blue",
  "pale-blue",
  "blue-black",
  "green",
  "pale-green",
  "green-blue",
  "brown",
  "black",
  "grey",
] as const;
export type SceneColour = (typeof SCENE_COLOURS)[number];

/** Test tubes side by side: food tests, indicators, precipitate tests for ions. */
export interface TubesScene {
  kind: "tubes";
  tubes: { label: string; colour: SceneColour; precipitate?: SceneColour; bubbles?: boolean }[];
}

/** A Bunsen flame in a colour: flame tests for metal ions. */
export interface FlameScene {
  kind: "flame";
  colour: SceneColour;
}

/** A reaction profile: energy of reactants and products, activation energy, optional catalyst path. */
export interface EnergyProfileScene {
  kind: "energy-profile";
  direction: "exothermic" | "endothermic";
  catalyst?: boolean;
}

/** An electrolysis cell with inert electrodes. */
export interface ElectrolysisScene {
  kind: "electrolysis";
  /** The salt's two ions, positive first, e.g. ["Cu²⁺", "SO₄²⁻"]. H⁺ and OH⁻ from water are added. */
  ions: [string, string];
  negative: { product: string; form: "gas" | "metal"; metal?: "copper" | "silver" | "grey" };
  positive: { product: string; form: "gas" | "solution"; colour?: "orange" | "brown" | "green" };
  /** Leave out H⁺ and OH⁻ for a molten compound. */
  molten?: boolean;
}

/** An illustrated scene drawn by a slider. Each names the inputs or outputs it shows. */
export type SliderScene =
  /** A car on a road: thinking and braking distance (output indexes) as bands. */
  | { kind: "road"; thinking: number; braking: number }
  /** A moving transverse wave: amplitude and frequency are input ids. */
  | { kind: "wave"; amplitude: string; frequency: string }
  /** Particles in a box that change state as `temperature` (an input id) crosses the melting and boiling points. */
  | { kind: "particles"; temperature: string; melting: number; boiling: number }
  /** 100 nuclei; at `time` (input id) a fraction 1 − ½^(time/half_life) has decayed. Same units for both. */
  | { kind: "half-life"; time: string; half_life: number }
  /** A flask fizzing into a gas syringe; `volume` (output index) of `max` cm³ collected, `rate` (output index, optional) sets the fizz. */
  | { kind: "gas-syringe"; volume: number; max: number; rate?: number }
  /** Two bulbs in series or parallel, glowing with `brightness` (output index) out of `max`. */
  | { kind: "circuit"; arrangement: "series" | "parallel"; brightness: number; max: number }
  /**
   * An enzyme and substrate; the active site distorts as `condition` (input id)
   * moves from `optimum`, and denatures beyond `denatures_at` away. For
   * temperature that happens only above the optimum: a cold enzyme is slow, not
   * denatured. `factor` says which; left out, a °C or "temperature" input counts
   * as temperature (see enzymeFactor).
   */
  | {
      kind: "enzyme";
      condition: string;
      optimum: number;
      denatures_at: number;
      factor?: "temperature" | "ph";
    }
  /** Two regions separated by a membrane; `left` and `right` (input ids) set the concentrations. */
  | { kind: "diffusion"; left: string; right: string; membrane?: string }
  /** The universal indicator scale with a marker at `ph` (input id, 0–14). */
  | { kind: "ph"; ph: string };

/** A number input: a slider between min and max, or a set of named choices. */
export type SliderInput =
  | {
      id: string;
      label: string;
      unit?: string;
      min: number;
      max: number;
      step: number;
      value: number;
    }
  | { id: string; label: string; choices: { label: string; value: number }[] };

/**
 * Move a slider and watch the numbers change, e.g. speed against stopping
 * distance. Formulas use the inputs' ids and + - * / ^ ( ) sqrt abs min max.
 * Outputs marked `bar` are drawn as one stacked bar, in order.
 */
export interface SliderDiagram {
  kind: "slider";
  alt: string;
  inputs: SliderInput[];
  outputs: { label: string; unit?: string; formula: string; decimals?: number; bar?: boolean }[];
  scene?: SliderScene;
}

/**
 * Put jumbled steps into the right order. `steps` is the correct order.
 * `free` lists runs of steps, as [first, last] places in `steps`, whose order
 * among themselves doesn't matter: two things that happen at the same moment,
 * or two steps a correct method may do either way round.
 */
export interface SequenceDiagram {
  kind: "sequence";
  alt: string;
  prompt: string;
  steps: string[];
  free?: [number, number][];
}

/**
 * Whether the step at each place is right: it is the step that belongs there,
 * or both it and the place sit inside the same free run.
 */
export function sequencePlaces(order: number[], free: [number, number][] = []): boolean[] {
  return order.map(
    (step, i) => step === i || free.some(([a, b]) => a <= i && i <= b && a <= step && step <= b),
  );
}

/** Whether a slider's enzyme scene is about temperature (one-sided) or pH (both sides). */
export function enzymeFactor(
  d: SliderDiagram,
  s: Extract<SliderScene, { kind: "enzyme" }>,
): "temperature" | "ph" {
  if (s.factor) return s.factor;
  const inp = d.inputs.find((i) => i.id === s.condition);
  const unit = inp && !("choices" in inp) ? (inp.unit ?? "") : "";
  return /°C|\bK\b/.test(unit) || /temperature/i.test(inp?.label ?? "") ? "temperature" : "ph";
}

/** Sort statements into two or three groups. `group` is an index into `groups`. */
export interface SortDiagram {
  kind: "sort";
  alt: string;
  prompt: string;
  groups: string[];
  items: { text: string; group: number }[];
}

/**
 * A single-gene cross. Genotypes are two letters, each either the dominant or
 * the recessive allele; a genotype with the dominant allele shows the dominant
 * phenotype. Sex determination fits too: dominant "Y" → "Male", recessive "X" → "Female".
 */
export interface PunnettDiagram {
  kind: "punnett";
  alt: string;
  alleles: { dominant: string; recessive: string };
  phenotypes: { dominant: string; recessive: string };
  /** The genotypes each parent can be set to, e.g. [["BB","Bb","bb"],["BB","Bb","bb"]]. */
  parent_options: [string[], string[]];
  parent_labels?: [string, string];
}

/**
 * A calculation with fresh numbers every time. `question` and `working` use
 * {id} for a variable and {answer} for the answer.
 */
export interface PracticeDiagram {
  kind: "practice";
  alt: string;
  question: string;
  variables: { id: string; min: number; max: number; step: number }[];
  answer: { formula: string; unit?: string; decimals: number; tolerance_percent?: number };
  working: string[];
}

/** Tap a part to learn what it does; then test yourself. */
export interface ExplorerDiagram {
  kind: "explorer";
  alt: string;
  prompt: string;
  parts: { name: string; detail: string }[];
}

/**
 * A figure drawn by the same code as exam-question figures (src/lib/figures),
 * from a brief in that figure kind's own fields: a graph, bar chart, reaction
 * profile, ray diagram, field pattern, displayed formula and so on. It is held
 * to the same checker: a note whose figure doesn't draw and pass never
 * validates or loads (noteFigures.ts), and a page shows nothing rather than a
 * wrong picture. Only kinds code draws: circuits and food webs are drawn by a
 * model, so a note can't use them.
 */
export interface FigureDiagram {
  kind: "figure";
  alt: string;
  /** A short heading above the picture: "A distance–time graph". */
  title?: string;
  /** The figure's brief: its `kind` and that kind's fields, exactly as an exam question briefs it. */
  brief: { kind: string; [field: string]: unknown };
}

/**
 * A TLC plate drawn to scale from its distances (cm, from the baseline). The
 * first lane is the mixture; the rest are standards. "run" lets the solvent
 * climb and then says which standards the mixture holds; "measure" picks a
 * spot of the mixture and works out its Rf. Every number shown is worked out
 * from these distances, so the picture and the words can't disagree.
 */
export interface TlcDiagram {
  kind: "tlc";
  alt: string;
  title: string;
  mode: "run" | "measure";
  front: number;
  lanes: { name: string; spots: number[] }[];
}

/**
 * A gas chromatogram drawn from its peaks: each a retention time (min) and an
 * area. Tap a peak to see its share of the mixture, worked out from the areas.
 * `width` is how wide every peak is (min); the peaks must not overlap.
 */
export interface ChromatogramDiagram {
  kind: "chromatogram";
  alt: string;
  title: string;
  tmax: number;
  width: number;
  peaks: { name: string; t: number; area: number }[];
}

/**
 * An NMR spectrum drawn from its peaks, on a δ scale that runs from `max` on
 * the left to 0 on the right. `formula` is the molecule written in parts
 * ("CH₃", "CH₂", "OH"); a part that gives a peak names it by `peak`, its
 * index. Tap a peak or a part to see why it sits where it does. For ¹H, a
 * peak's area is the H atoms in its parts and its splitting is the n + 1 rule
 * on the H atoms in its `next` parts, so the drawing, the words and the
 * formula can't disagree (noteMaths). A ¹H peak with `swap` (O–H, N–H) can be
 * shaken out with D₂O.
 */
export interface NmrDiagram {
  kind: "nmr";
  alt: string;
  title: string;
  nucleus: "1H" | "13C";
  /** The left-hand end of the δ scale, in ppm. */
  max: number;
  formula: { text: string; peak?: number }[];
  peaks: NmrPeak[];
  /** Draw the TMS line at δ 0. */
  tms?: boolean;
}

export interface NmrPeak {
  /** δ in ppm. */
  shift: number;
  /** Why it sits there, as a sentence: "Next to the O, so further left." */
  why: string;
  /** ¹H: the formula parts on the neighbouring carbons. Their H atoms split this peak. */
  next?: number[];
  /** ¹H: why a peak with H next door is still one line: "O–H protons don't split." */
  alone?: string;
  /** ¹H: an O–H or N–H proton, which D₂O swaps for D. */
  swap?: boolean;
}

/** A looping animation from the app's own set, with an optional sentence beside it. */
export interface AnimationDiagram {
  kind: "animation";
  alt: string;
  title?: string;
  animation: NoteAnimation;
  text?: string;
}

/** A process as round stops on a dotted line, nothing to press: Inject → Column → Detector. */
export interface TrailDiagram {
  kind: "trail";
  alt: string;
  stops: { emoji: string; label: string; word: string }[];
}

export type NoteDiagram =
  | TlcDiagram
  | ChromatogramDiagram
  | NmrDiagram
  | AnimationDiagram
  | TrailDiagram
  | FigureDiagram
  | LineGraphDiagram
  | FlowDiagram
  | CompareDiagram
  | PredictorDiagram
  | SliderDiagram
  | SequenceDiagram
  | SortDiagram
  | PunnettDiagram
  | PracticeDiagram
  | ExplorerDiagram;

/** Fills {name} placeholders. Unknown names are left as they are, so a validator can spot them. */
export function fillTemplate(text: string, values: Record<string, string>): string {
  return text.replace(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g, (m, k: string) =>
    k in values ? values[k] : m,
  );
}

/**
 * A practice's working line with its {answer} filled. The answer normally
 * carries its unit ("226000 J"), but most lines write the unit themselves
 * ("E = {answer} J", "×{answer}", "{answer} × 10²³" for "× 10²³ atoms"), so
 * where the unit, or the start of it, already sits next to {answer} the bare
 * number goes in, and the unit is never shown twice.
 */
export function fillWorking(
  line: string,
  values: Record<string, string>,
  bare: string,
  unit?: string,
): string {
  const u = unit?.trim();
  if (!u) return fillTemplate(line, values);
  const filled = line.replace(/\{answer\}/g, (m: string, at: number) => {
    const before = line.slice(0, at).replace(/[\s*]+$/, "");
    const tail = line
      .slice(at + m.length)
      .replace(/\*\*/g, "")
      .trim();
    const unitAfter = tail.startsWith(u) && !/^[\p{L}\p{N}]/u.test(tail.slice(u.length));
    const startOfUnitAfter = tail.length >= 2 && u.startsWith(tail);
    return unitAfter || startOfUnitAfter || before.endsWith(u) ? bare : m;
  });
  return fillTemplate(filled, values);
}

/**
 * An explorer part's clue for its self-test, with the part's own name left
 * blank: "Spare glucose is converted into insoluble ______ and stored". A name
 * in two halves, "Rectum and anus", is looked for as two.
 */
export const partClue = ({ name, detail }: ExplorerDiagram["parts"][number]): string =>
  name
    .replace(/\s*\([^)]*\)/g, "")
    .split(/\s+(?:and|or)\s+|[,:/]\s*/)
    .map((n) =>
      n
        .trim()
        .replace(/s$/, "")
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    )
    .filter(Boolean)
    .reduce(
      (clue, n) =>
        clue.replace(
          new RegExp(`(?<![\\p{L}\\d])${n}s?(?![\\p{L}\\d⁰¹²³⁴-⁹⁺⁻₀-₉])`, "giu"),
          "______",
        ),
      detail,
    );

/** The values a practice variable can take: min, min+step, … ≤ max. */
export function stepsOf(v: { min: number; max: number; step: number }): number[] {
  const out: number[] = [];
  for (let k = 0; k <= 10_000; k++) {
    const x = +(v.min + k * v.step).toFixed(10);
    if (x > v.max + 1e-9) break;
    out.push(x);
  }
  return out;
}

/** Decimal places `n` is written with (0.005 → 3), up to 6. */
function placesOf(n: number): number {
  for (let d = 0; d < 6; d++) {
    const x = n * 10 ** d;
    if (Math.abs(x - Math.round(x)) < 1e-9 * Math.max(1, Math.abs(x))) return d;
  }
  return 6;
}

/**
 * Decimals a slider's readout needs to show every value it can reach, so a
 * 0.01-step slider starting at 0.03 reads "0.03", not "0.0". Never fewer than
 * one for a step below 1, as before.
 */
export function sliderDecimals(inp: { min: number; step: number }): number {
  return Math.max(inp.step < 1 ? 1 : 0, placesOf(inp.step), placesOf(inp.min));
}

/**
 * Decimals for a computed result: the note's own, unless that would show a
 * value that isn't zero as "0.0". Then two significant figures, so 0.01 W reads
 * "0.010". Rounding dust below a millionth still reads as zero.
 */
export function resultDecimals(n: number, decimals: number): number {
  const a = Math.abs(n);
  if (!Number.isFinite(n) || a < 1e-6 || a >= 0.5 * 10 ** -decimals) return decimals;
  return Math.min(6, 1 - Math.floor(Math.log10(a)));
}

/** The unit after a printed number: "4 minutes", but "1 minute". "1 times" stays. */
export const unitAfter = (printed: string, unit: string) =>
  printed === "1" ? unit.replace(/(?<=[a-z]{3})(?<!\btime)s$/, "") : unit;

/**
 * The page anchor for each section heading, in order. A heading that comes
 * round again (a layer can repeat one) gets "-2", "-3", so every contents link
 * reaches its own section.
 */
export function headingIds(headings: string[]): string[] {
  const used = new Set<string>();
  return headings.map((h) => {
    const base =
      h
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "section";
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  });
}

export interface NoteCheck {
  q: string;
  a: string;
  marks?: number;
  /** The answer as its marking points, one per line, for the back of a road note's card. */
  points?: string[];
}

export interface WorkedExample {
  /** exam_exemplars.id the question was taken from. */
  exemplar_id: string;
  /** e.g. "AQA, June 2022, Paper 1H, Q03.2" */
  source: string;
  question: string;
  marks: number;
  answer_points: string[];
  /** One sentence on how the marks are awarded, if it helps. */
  tip?: string;
  /** On a road note: how to think the question through, one numbered line at a time. */
  think?: string[];
}

export interface BoardLayer {
  spec_codes: string[];
  /** Legacy: no longer written or shown (the "Exam tips" section was removed). */
  exam_phrases?: string[];
  mistakes?: { wrong: string; right: string }[];
  worked_example?: WorkedExample;
  /** Board-only content that the shared note doesn't cover. */
  extra?: NoteSection[];
}

export interface Note {
  format: typeof NOTE_FORMAT_VERSION;
  concept_id: string;
  subject: "biology" | "chemistry" | "physics";
  title: string;
  key_idea: string;
  sections: NoteSection[];
  checks: NoteCheck[];
  boards: Partial<Record<NoteBoard, BoardLayer>>;
  meta: {
    status: "draft" | "approved";
    written_by: string;
    written_at: string;
    spec_point_ids: string[];
    exemplar_ids: string[];
    /** Set by the science check once it has verified the note against its sources. Only checked notes are published. */
    checked_by?: string;
    checked_at?: string;
  };
}

/** A published note that covers a spec point. */
export interface SpecPointNote {
  id: string;
  title: string;
  /** The note written for this point, as opposed to one that also touches it. */
  primary: boolean;
}

/** A spec point a note is filed under, and the course it sits on (none in the showcase). */
export interface NoteSpecPoint {
  id: string;
  code: string;
  course: { subject: string; board: string; level: string } | null;
}

// ---------------------------------------------------------------------------
// Validation. Structural only: it proves a note will render, not that it is
// right. Scientific review is a person's job.

const isStr = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const words = (s: string) => s.trim().split(/\s+/).length;

/** Prose stays light: short paragraphs, and never a wall of them. */
export const MAX_PARAGRAPH_WORDS = 45;
export const MAX_PARAGRAPHS_IN_A_ROW = 2;
const isStrArr = (v: unknown, min = 1): v is string[] =>
  Array.isArray(v) && v.length >= min && v.every(isStr);

/** Each arrow finds its part once, says it in a few words, and no two point at the same characters. */
function checkArrows(block: Extract<NoteBlock, { type: "equation" }>, at: string, errs: string[]) {
  const arrows = block.arrows as unknown;
  if (!Array.isArray(arrows) || arrows.length < 1 || arrows.length > MAX_EQUATION_ARROWS) {
    errs.push(`${at}: equation.arrows needs 1–${MAX_EQUATION_ARROWS} arrows`);
    return;
  }
  const spans: { start: number; end: number; k: number }[] = [];
  arrows.forEach((a: EquationArrow, k) => {
    const where = `${at}.arrows[${k}]`;
    if (!isStr(a?.point) || !isStr(a?.label) || (a.in != null && !isStr(a.in))) {
      errs.push(`${where}: needs a point and a label (and "in", if given, must be text)`);
      return;
    }
    if (words(a.label) > MAX_ARROW_LABEL_WORDS || a.label.trim().length > MAX_ARROW_LABEL_CHARS)
      errs.push(
        `${where}: label "${a.label}" is too long; keep it to ${MAX_ARROW_LABEL_WORDS} words and ${MAX_ARROW_LABEL_CHARS} characters`,
      );
    if (!isStr(block.formula)) return;
    const span = arrowSpan(block.formula, a);
    if ("problem" in span) errs.push(`${where}: ${span.problem}`);
    else {
      const clash = spans.find((s) => span.start < s.end && s.start < span.end);
      if (clash) errs.push(`${where}: points at the same characters as arrows[${clash.k}]`);
      spans.push({ ...span, k });
    }
  });
  if ((block.where?.length ?? 0) > MAX_WHERE_WITH_ARROWS)
    errs.push(
      `${at}: an equation with arrows keeps at most ${MAX_WHERE_WITH_ARROWS} "where" lines; say the rest on the arrows or cut it`,
    );
}

function checkBlock(b: unknown, at: string, errs: string[]) {
  const block = b as NoteBlock;
  switch (block?.type) {
    case "paragraph":
      if (!isStr(block.text)) errs.push(`${at}: paragraph needs text`);
      else if (words(block.text) > MAX_PARAGRAPH_WORDS)
        errs.push(
          `${at}: paragraph is ${words(block.text)} words; keep it to ${MAX_PARAGRAPH_WORDS} or split it into a list`,
        );
      break;
    case "subheading":
      if (!isStr(block.text)) errs.push(`${at}: subheading needs text`);
      break;
    case "list":
      if (!isStrArr(block.items, 2)) errs.push(`${at}: list needs 2+ items`);
      break;
    case "definitions":
      if (
        !Array.isArray(block.items) ||
        block.items.length < 1 ||
        !block.items.every((d) => isStr(d?.term) && isStr(d?.meaning))
      )
        errs.push(`${at}: definitions need term and meaning`);
      break;
    case "equation":
      if (!isStr(block.formula)) errs.push(`${at}: equation needs a formula`);
      if (block.where && !isStrArr(block.where))
        errs.push(`${at}: equation.where must be a list of strings`);
      if (block.arrows != null) checkArrows(block, at, errs);
      break;
    case "key-points":
      if (!isStrArr(block.items, 2) || block.items.length > 4)
        errs.push(`${at}: key-points need 2–4 items`);
      break;
    case "steps":
      if (
        !Array.isArray(block.items) ||
        block.items.length < 2 ||
        !block.items.every((s) => isStr(s?.lead) && isStr(s?.text))
      )
        errs.push(`${at}: steps need 2+ items with lead and text`);
      else
        block.items.forEach((s, k) => {
          if (s.why != null && !isStr(s.why)) errs.push(`${at}.items[${k}]: why must be text`);
          if (s.picture != null && !(STEP_PICTURES as readonly string[]).includes(s.picture))
            errs.push(`${at}.items[${k}]: picture must be one of ${STEP_PICTURES.join(", ")}`);
        });
      break;
    case "table":
      if (!isStrArr(block.columns, 2)) errs.push(`${at}: table needs 2+ columns`);
      else if (
        !Array.isArray(block.rows) ||
        block.rows.length < 1 ||
        !block.rows.every(
          (r) => Array.isArray(r) && r.length === block.columns.length && r.every(isStr),
        )
      )
        errs.push(`${at}: every table row needs ${block.columns.length} cells`);
      break;
    case "diagram":
      checkDiagram(block.diagram, `${at}.diagram`, errs);
      break;
    case "rows":
      if (!Array.isArray(block.items) || block.items.length < 1 || !block.items.every(isRow))
        errs.push(`${at}: every row needs an emoji, a lead and text`);
      break;
    case "tip":
      if (!isStr(block.text)) errs.push(`${at}: tip needs text`);
      break;
    case "mistakes":
      if (
        !Array.isArray(block.items) ||
        block.items.length < 1 ||
        !block.items.every((m) => isStr(m?.wrong) && isStr(m?.right))
      )
        errs.push(`${at}: every mistake needs wrong and right`);
      break;
    case "fraction":
      if (!isStr(block.lhs) || !isStr(block.top) || !isStr(block.bottom))
        errs.push(`${at}: fraction needs lhs, top and bottom`);
      if (block.rhs != null && !isStr(block.rhs)) errs.push(`${at}: fraction rhs must be text`);
      break;
    case "worked":
      if (!isStrArr(block.items, 2)) errs.push(`${at}: worked needs 2+ lines`);
      break;
    case "quick-check":
      if (!isStr(block.q) || !isStr(block.right) || !isStr(block.wrong))
        errs.push(`${at}: quick-check needs q, right and wrong`);
      if (!isStrArr(block.options, 2) || block.options.length > 4)
        errs.push(`${at}: quick-check needs 2–4 options`);
      else if (new Set(block.options).size !== block.options.length)
        errs.push(`${at}: quick-check options must all be different`);
      else if (
        !Number.isInteger(block.answer) ||
        block.answer < 0 ||
        block.answer >= block.options.length
      )
        errs.push(`${at}: quick-check answer must be an index into options`);
      break;
    case "analogy":
      if (!isStr(block.text)) errs.push(`${at}: analogy needs text`);
      if (!Array.isArray(block.map) || block.map.length < 2 || block.map.length > 4)
        errs.push(`${at}: analogy needs 2–4 map rows`);
      else if (!block.map.every(isRow))
        errs.push(`${at}: every map row needs emoji, lead and text`);
      if (
        block.animation != null &&
        !(NOTE_ANIMATIONS as readonly string[]).includes(block.animation)
      )
        errs.push(`${at}: animation must be one of ${NOTE_ANIMATIONS.join(", ")}`);
      break;
    default:
      errs.push(`${at}: unknown block type ${JSON.stringify((block as { type?: unknown })?.type)}`);
  }
}

const isRow = (r: EmojiRow) => isStr(r?.emoji) && isStr(r?.lead) && isStr(r?.text);

function checkDiagram(d: NoteDiagram, at: string, errs: string[]) {
  if (!isStr(d?.alt)) errs.push(`${at}: needs alt text`);
  // tlc, chromatogram and nmr numbers are held to noteMaths.ts; here, only their shape.
  if (d?.kind === "tlc") {
    if (!isStr(d.title)) errs.push(`${at}: tlc needs a title`);
    if (!["run", "measure"].includes(d.mode)) errs.push(`${at}: tlc mode must be run or measure`);
    if (
      !Array.isArray(d.lanes) ||
      d.lanes.length < 2 ||
      d.lanes.length > 5 ||
      !d.lanes.every(
        (l) =>
          isStr(l?.name) &&
          Array.isArray(l.spots) &&
          l.spots.length >= 1 &&
          l.spots.length <= 4 &&
          l.spots.every(Number.isFinite),
      )
    )
      errs.push(`${at}: tlc needs 2–5 lanes, each a name and 1–4 spot distances`);
  } else if (d?.kind === "chromatogram") {
    if (!isStr(d.title)) errs.push(`${at}: chromatogram needs a title`);
    if (
      !Array.isArray(d.peaks) ||
      d.peaks.length < 2 ||
      d.peaks.length > 5 ||
      !d.peaks.every((p) => isStr(p?.name) && Number.isFinite(p.t) && Number.isFinite(p.area))
    )
      errs.push(`${at}: chromatogram needs 2–5 peaks, each a name, t and area`);
  } else if (d?.kind === "nmr") {
    if (!isStr(d.title)) errs.push(`${at}: nmr needs a title`);
    if (d.nucleus !== "1H" && d.nucleus !== "13C")
      errs.push(`${at}: nmr nucleus must be 1H or 13C`);
    if (!Number.isFinite(d.max)) errs.push(`${at}: nmr needs max, the left end of the δ scale`);
    if (d.tms != null && typeof d.tms !== "boolean")
      errs.push(`${at}: nmr tms must be true or false`);
    if (
      !Array.isArray(d.formula) ||
      d.formula.length < 1 ||
      !d.formula.every((p) => isStr(p?.text) && (p.peak == null || Number.isInteger(p.peak)))
    )
      errs.push(`${at}: nmr needs a formula, each part a text and an optional peak index`);
    if (
      !Array.isArray(d.peaks) ||
      d.peaks.length < 1 ||
      d.peaks.length > 8 ||
      !d.peaks.every(
        (p) =>
          Number.isFinite(p?.shift) &&
          isStr(p.why) &&
          (p.next == null || (Array.isArray(p.next) && p.next.every(Number.isInteger))) &&
          (p.alone == null || isStr(p.alone)) &&
          (p.swap == null || typeof p.swap === "boolean"),
      )
    )
      errs.push(`${at}: nmr needs 1–8 peaks, each a shift and a why`);
  } else if (d?.kind === "animation") {
    if (!(NOTE_ANIMATIONS as readonly string[]).includes(d.animation))
      errs.push(`${at}: animation must be one of ${NOTE_ANIMATIONS.join(", ")}`);
    if (d.title != null && !isStr(d.title)) errs.push(`${at}: animation title must be text`);
    if (d.text != null && !isStr(d.text)) errs.push(`${at}: animation text must be text`);
  } else if (d?.kind === "trail") {
    if (
      !Array.isArray(d.stops) ||
      d.stops.length < 2 ||
      d.stops.length > 6 ||
      !d.stops.every((p) => isStr(p?.emoji) && isStr(p?.label) && isStr(p?.word))
    )
      errs.push(`${at}: trail needs 2–6 stops, each an emoji, label and word`);
  } else if (d?.kind === "figure") {
    // Shape only here; noteFigures.ts draws it and holds it to the figure checker.
    if (!d.brief || typeof d.brief !== "object" || !isStr(d.brief.kind))
      errs.push(`${at}: figure needs a brief with a kind`);
    if (d.title != null && !isStr(d.title)) errs.push(`${at}: figure title must be text`);
  } else if (d?.kind === "line-graph") {
    const { x, series } = d;
    if (!x || !(x.max > x.min) || !Array.isArray(x.ticks) || !isStr(x.label))
      errs.push(`${at}: line-graph needs x {label, min < max, ticks}`);
    if (!isStr(d.y?.label)) errs.push(`${at}: line-graph needs y.label`);
    if (d.y?.zero != null && !(d.y.zero >= 0 && d.y.zero <= 1))
      errs.push(`${at}: y.zero must be between 0 and 1`);
    if (!Array.isArray(series) || series.length < 1 || series.length > 5)
      errs.push(`${at}: line-graph needs 1–5 series`);
    else
      for (const s of series) {
        if (!isStr(s.name) || !Array.isArray(s.points) || s.points.length < 2)
          errs.push(`${at}: series needs a name and 2+ points`);
        else if (s.points.some(([px, py]) => px < x.min || px > x.max || py < 0 || py > 1))
          errs.push(`${at}: series "${s.name}" has a point outside x ${x.min}–${x.max} or y 0–1`);
      }
  } else if (d?.kind === "flow") {
    if (!isStrArr(d.steps, 2) || d.steps.length > 7) errs.push(`${at}: flow needs 2–7 steps`);
  } else if (d?.kind === "compare") {
    if (!isStrArr(d.items, 2) || d.items.length > 4) errs.push(`${at}: compare needs 2–4 items`);
    else if (
      !Array.isArray(d.rows) ||
      !d.rows.every(
        (r) => isStr(r.feature) && Array.isArray(r.values) && r.values.length === d.items.length,
      )
    )
      errs.push(`${at}: every compare row needs ${d.items.length} values`);
  } else if (d?.kind === "predictor") {
    if (!isStr(d.prompt)) errs.push(`${at}: predictor needs a prompt`);
    if (!isStrArr(d.result_labels) || d.result_labels.length > 5)
      errs.push(`${at}: predictor needs 1–5 result_labels`);
    else if (!Array.isArray(d.options) || d.options.length < 2 || d.options.length > 10)
      errs.push(`${at}: predictor needs 2–10 options`);
    else
      for (const o of d.options)
        if (
          !isStr(o?.label) ||
          !Array.isArray(o.results) ||
          o.results.length !== d.result_labels.length ||
          !o.results.every(isStr)
        )
          errs.push(
            `${at}: option "${o?.label}" needs a label and ${d.result_labels.length} results`,
          );
    if (Array.isArray(d.options)) {
      const withScene = d.options.filter((o) => o?.scene).length;
      if (withScene && withScene !== d.options.length)
        errs.push(`${at}: if one option has a scene, every option needs one`);
      for (const o of d.options)
        if (o?.scene) checkPredictorScene(o.scene, `${at} option "${o.label}"`, errs);
    }
  } else if (d?.kind === "slider") {
    checkSlider(d, at, errs);
  } else if (d?.kind === "sequence") {
    if (!isStr(d.prompt)) errs.push(`${at}: sequence needs a prompt`);
    if (!isStrArr(d.steps, 3) || d.steps.length > 8) errs.push(`${at}: sequence needs 3–8 steps`);
    else if (new Set(d.steps).size !== d.steps.length)
      errs.push(`${at}: sequence steps must all be different`);
    else if (d.free != null) {
      const ok =
        Array.isArray(d.free) &&
        d.free.every(
          (r) =>
            Array.isArray(r) &&
            r.length === 2 &&
            Number.isInteger(r[0]) &&
            Number.isInteger(r[1]) &&
            r[0] >= 0 &&
            r[0] < r[1] &&
            r[1] < d.steps.length,
        );
      const sorted = ok ? [...d.free].sort((a, b) => a[0] - b[0]) : [];
      if (!ok || sorted.some((r, i) => i > 0 && r[0] <= sorted[i - 1][1]))
        errs.push(
          `${at}: free must be [first, last] places (first < last < ${d.steps.length}) that don't overlap`,
        );
      else if (sorted.some(([a, b]) => b - a + 1 === d.steps.length))
        errs.push(`${at}: a free run can't cover every step`);
    }
  } else if (d?.kind === "sort") {
    if (!isStr(d.prompt)) errs.push(`${at}: sort needs a prompt`);
    if (!isStrArr(d.groups, 2) || d.groups.length > 3) errs.push(`${at}: sort needs 2–3 groups`);
    else if (!Array.isArray(d.items) || d.items.length < 4 || d.items.length > 12)
      errs.push(`${at}: sort needs 4–12 items`);
    else {
      if (
        !d.items.every(
          (i) =>
            isStr(i?.text) &&
            Number.isInteger(i.group) &&
            i.group >= 0 &&
            i.group < d.groups.length,
        )
      )
        errs.push(`${at}: every sort item needs text and a group index 0–${d.groups.length - 1}`);
      if (d.groups.some((_, g) => !d.items.some((i) => i.group === g)))
        errs.push(`${at}: every sort group needs at least one item`);
    }
  } else if (d?.kind === "punnett") {
    const { dominant: D, recessive: r } = d.alleles ?? ({} as PunnettDiagram["alleles"]);
    if (!/^[A-Za-z]$/.test(D ?? "") || !/^[A-Za-z]$/.test(r ?? "") || D === r)
      errs.push(`${at}: punnett alleles must be two different single letters`);
    if (!isStr(d.phenotypes?.dominant) || !isStr(d.phenotypes?.recessive))
      errs.push(`${at}: punnett needs both phenotypes`);
    if (!Array.isArray(d.parent_options) || d.parent_options.length !== 2)
      errs.push(`${at}: punnett needs parent_options for two parents`);
    else
      for (const opts of d.parent_options)
        if (
          !Array.isArray(opts) ||
          opts.length < 1 ||
          !opts.every(
            (g) =>
              typeof g === "string" && g.length === 2 && [...g].every((c) => c === D || c === r),
          )
        )
          errs.push(`${at}: every punnett genotype must be two letters, each ${D} or ${r}`);
  } else if (d?.kind === "practice") {
    checkPractice(d, at, errs);
  } else if (d?.kind === "explorer") {
    if (!isStr(d.prompt)) errs.push(`${at}: explorer needs a prompt`);
    if (
      !Array.isArray(d.parts) ||
      d.parts.length < 3 ||
      d.parts.length > 12 ||
      !d.parts.every((p) => isStr(p?.name) && isStr(p?.detail))
    )
      errs.push(`${at}: explorer needs 3–12 parts with name and detail`);
    else if (new Set(d.parts.map((p) => p.name)).size !== d.parts.length)
      errs.push(`${at}: explorer part names must be different`);
  } else errs.push(`${at}: unknown diagram kind`);
}

function checkPractice(d: PracticeDiagram, at: string, errs: string[]) {
  if (!isStr(d.question)) errs.push(`${at}: practice needs a question`);
  if (!Array.isArray(d.variables) || d.variables.length < 1 || d.variables.length > 4) {
    errs.push(`${at}: practice needs 1–4 variables`);
    return;
  }
  for (const v of d.variables)
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(v?.id ?? "") || !(v.max >= v.min) || !(v.step > 0))
      errs.push(`${at}: variable ${v?.id} needs an id, min ≤ max and step > 0`);
  if (!isStr(d.answer?.formula) || !Number.isInteger(d.answer?.decimals) || d.answer.decimals < 0) {
    errs.push(`${at}: practice answer needs a formula and whole-number decimals`);
    return;
  }
  if (!isStrArr(d.working, 1)) errs.push(`${at}: practice needs working steps`);
  const ids = new Set(d.variables.map((v) => v.id));
  const known = new Set([...ids, "answer"]);
  for (const t of [d.question, ...(d.working ?? [])])
    for (const [, k] of t.matchAll(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g))
      if (!known.has(k)) errs.push(`${at}: "{${k}}" is not a variable`);
  try {
    const tree = parseFormula(d.answer.formula);
    const unknown = [...variablesOf(tree)].filter((v) => !ids.has(v));
    if (unknown.length) {
      errs.push(`${at}: answer formula uses ${unknown.join(", ")}, which are not variables`);
      return;
    }
    // Try every corner of the variable ranges: the answer must always be a finite number.
    const ranges = d.variables.map((v) => [v.min, v.max]);
    const corners = ranges.reduce<number[][]>(
      (acc, r) => acc.flatMap((c) => r.map((x) => [...c, x])),
      [[]],
    );
    for (const c of corners) {
      const vars = Object.fromEntries(d.variables.map((v, i) => [v.id, c[i]]));
      if (!Number.isFinite(evaluate(tree, vars))) {
        errs.push(`${at}: answer is not a finite number for ${JSON.stringify(vars)}`);
        break;
      }
    }
  } catch (e) {
    errs.push(`${at}: answer formula: ${(e as Error).message}`);
  }
}

const isColour = (c: unknown) => (SCENE_COLOURS as readonly unknown[]).includes(c);

function checkPredictorScene(s: PredictorScene, at: string, errs: string[]) {
  if (s.kind === "electrolysis") {
    if (!Array.isArray(s.ions) || s.ions.length !== 2 || !s.ions.every(isStr))
      errs.push(`${at}: electrolysis scene needs two ions`);
    if (!isStr(s.negative?.product) || !["gas", "metal"].includes(s.negative?.form))
      errs.push(`${at}: negative electrode needs a product and form gas or metal`);
    if (!isStr(s.positive?.product) || !["gas", "solution"].includes(s.positive?.form))
      errs.push(`${at}: positive electrode needs a product and form gas or solution`);
  } else if (s.kind === "tubes") {
    if (!Array.isArray(s.tubes) || s.tubes.length < 1 || s.tubes.length > 6)
      errs.push(`${at}: tubes scene needs 1–6 tubes`);
    else
      for (const t of s.tubes) {
        if (!isStr(t?.label) || !isColour(t.colour))
          errs.push(`${at}: every tube needs a label and a colour from SCENE_COLOURS`);
        if (t?.precipitate != null && !isColour(t.precipitate))
          errs.push(`${at}: precipitate colour must be one of SCENE_COLOURS`);
      }
  } else if (s.kind === "flame") {
    if (!isColour(s.colour)) errs.push(`${at}: flame colour must be one of SCENE_COLOURS`);
  } else if (s.kind === "energy-profile") {
    if (!["exothermic", "endothermic"].includes(s.direction))
      errs.push(`${at}: energy profile direction must be exothermic or endothermic`);
  } else errs.push(`${at}: unknown scene ${JSON.stringify((s as { kind?: unknown }).kind)}`);
}

function checkSlider(d: SliderDiagram, at: string, errs: string[]) {
  if (!Array.isArray(d.inputs) || d.inputs.length < 1 || d.inputs.length > 4) {
    errs.push(`${at}: slider needs 1–4 inputs`);
    return;
  }
  if (!Array.isArray(d.outputs) || d.outputs.length < 1 || d.outputs.length > 4) {
    errs.push(`${at}: slider needs 1–4 outputs`);
    return;
  }
  const ids = new Set<string>();
  for (const i of d.inputs) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(i?.id ?? "") || !isStr(i.label)) {
      errs.push(`${at}: every input needs an id (letters, digits, _) and a label`);
      continue;
    }
    ids.add(i.id);
    if ("choices" in i) {
      if (
        !Array.isArray(i.choices) ||
        i.choices.length < 2 ||
        !i.choices.every((c) => isStr(c.label) && Number.isFinite(c.value))
      )
        errs.push(`${at}: input ${i.id} needs 2+ choices with label and value`);
      else if (new Set(i.choices.map((c) => c.value)).size !== i.choices.length)
        errs.push(`${at}: input ${i.id} has two choices with the same value`);
    } else if (!(i.max > i.min) || !(i.step > 0) || !(i.value >= i.min && i.value <= i.max)) {
      errs.push(`${at}: input ${i.id} needs min < max, step > 0 and min ≤ value ≤ max`);
    }
  }
  // Every formula must parse, use only the inputs, and give a finite number at both ends of every slider.
  const corners = [
    Object.fromEntries(d.inputs.map((i) => [i.id, "choices" in i ? i.choices[0]?.value : i.min])),
    Object.fromEntries(
      d.inputs.map((i) => [i.id, "choices" in i ? i.choices[i.choices.length - 1]?.value : i.max]),
    ),
  ];
  for (const o of d.outputs) {
    if (!isStr(o?.label) || !isStr(o.formula)) {
      errs.push(`${at}: every output needs a label and a formula`);
      continue;
    }
    try {
      const tree = parseFormula(o.formula);
      const unknown = [...variablesOf(tree)].filter((v) => !ids.has(v));
      if (unknown.length)
        errs.push(`${at}: output "${o.label}" uses ${unknown.join(", ")}, which are not inputs`);
      else if (
        corners.some((vars) => !Number.isFinite(evaluate(tree, vars as Record<string, number>)))
      )
        errs.push(`${at}: output "${o.label}" is not a finite number at the ends of its sliders`);
    } catch (e) {
      errs.push(`${at}: output "${o.label}" formula: ${(e as Error).message}`);
    }
  }
  const sc = d.scene;
  if (!sc) return;
  const sliderIds = new Set(d.inputs.filter((i) => !("choices" in i)).map((i) => i.id));
  const isOut = (n: number) => Number.isInteger(n) && n >= 0 && n < d.outputs.length;
  if (sc.kind === "road") {
    if (!isOut(sc.thinking) || !isOut(sc.braking))
      errs.push(`${at}: road scene needs thinking and braking output indexes`);
  } else if (sc.kind === "wave") {
    if (!ids.has(sc.amplitude) || !ids.has(sc.frequency))
      errs.push(`${at}: wave scene needs amplitude and frequency input ids`);
  } else if (sc.kind === "particles") {
    if (!sliderIds.has(sc.temperature))
      errs.push(`${at}: particles scene needs a temperature slider id`);
    if (!(sc.boiling > sc.melting)) errs.push(`${at}: particles scene needs melting < boiling`);
  } else if (sc.kind === "half-life") {
    if (!sliderIds.has(sc.time)) errs.push(`${at}: half-life scene needs a time slider id`);
    if (!(sc.half_life > 0)) errs.push(`${at}: half-life must be positive`);
  } else if (sc.kind === "gas-syringe") {
    if (!isOut(sc.volume) || (sc.rate != null && !isOut(sc.rate)))
      errs.push(`${at}: gas-syringe scene needs a volume (and optional rate) output index`);
    if (!(sc.max > 0)) errs.push(`${at}: gas-syringe max must be positive`);
  } else if (sc.kind === "circuit") {
    if (!["series", "parallel"].includes(sc.arrangement))
      errs.push(`${at}: circuit arrangement must be series or parallel`);
    if (!isOut(sc.brightness) || !(sc.max > 0))
      errs.push(`${at}: circuit scene needs a brightness output index and max > 0`);
  } else if (sc.kind === "enzyme") {
    if (!ids.has(sc.condition)) errs.push(`${at}: enzyme scene needs a condition input id`);
    if (!(sc.denatures_at > 0)) errs.push(`${at}: enzyme denatures_at must be positive`);
    if (sc.factor != null && !["temperature", "ph"].includes(sc.factor))
      errs.push(`${at}: enzyme factor must be temperature or ph`);
  } else if (sc.kind === "diffusion") {
    if (!ids.has(sc.left) || !ids.has(sc.right))
      errs.push(`${at}: diffusion scene needs left and right input ids`);
  } else if (sc.kind === "ph") {
    const p = d.inputs.find((i) => i.id === sc.ph);
    if (!p) errs.push(`${at}: ph scene needs a ph input id`);
    else if (!("choices" in p) && (p.min < 0 || p.max > 14))
      errs.push(`${at}: the pH slider must stay within 0–14`);
  } else errs.push(`${at}: unknown scene ${JSON.stringify((sc as { kind?: unknown }).kind)}`);
}

/** Most words under a road stop: "Measure, divide". */
export const MAX_STOP_WORDS = 4;

/** Whether a note is drawn as a road: its sections are stops on a dotted line. */
export function isRoadNote(note: Pick<Note, "sections">): boolean {
  return note.sections.length > 0 && note.sections.every((s) => s.stop);
}

/** A road note is a road all the way: every section, and every layer's extra section, is a stop. */
function checkRoad(note: Note, errs: string[]) {
  const layers = Object.entries(note?.boards ?? {});
  const all = [
    ...(note?.sections ?? []).map((s, i) => ({ s, at: `sections[${i}]` })),
    ...layers.flatMap(([b, l]) =>
      (l?.extra ?? []).map((s, i) => ({ s, at: `boards.${b}.extra[${i}]` })),
    ),
  ];
  if (!all.some(({ s }) => s?.stop)) return;
  for (const { s, at } of all) {
    if (!s?.stop) errs.push(`${at}: on a road note every section needs a stop`);
    else if (!isStr(s.stop.emoji) || !isStr(s.stop.word))
      errs.push(`${at}: stop needs an emoji and a word`);
    else if (words(s.stop.word) > MAX_STOP_WORDS)
      errs.push(`${at}: stop word "${s.stop.word}" is over ${MAX_STOP_WORDS} words`);
  }
  for (const [b, l] of layers)
    if (l?.worked_example?.think != null && !isStrArr(l.worked_example.think, 2))
      errs.push(`boards.${b}: worked_example.think needs 2+ lines`);
  (note?.checks ?? []).forEach((c, i) => {
    if (c?.points != null && !isStrArr(c.points)) errs.push(`checks[${i}]: points must be text`);
  });
}

export function validateNote(n: unknown): string[] {
  const errs: string[] = [];
  const note = n as Note;
  if (note?.format !== NOTE_FORMAT_VERSION) errs.push(`format must be ${NOTE_FORMAT_VERSION}`);
  for (const k of ["concept_id", "title", "key_idea"] as const)
    if (!isStr(note?.[k])) errs.push(`${k} is required`);
  if (!["biology", "chemistry", "physics"].includes(note?.subject)) errs.push("subject is invalid");
  if (!Array.isArray(note?.sections) || note.sections.length < 1)
    errs.push("needs at least one section");
  else
    note.sections.forEach((s, i) => {
      if (!isStr(s?.heading)) errs.push(`sections[${i}]: heading is required`);
      if (!Array.isArray(s?.blocks) || s.blocks.length < 1)
        errs.push(`sections[${i}]: needs blocks`);
      else {
        s.blocks.forEach((b, j) => checkBlock(b, `sections[${i}].blocks[${j}]`, errs));
        let run = 0;
        for (const b of s.blocks) {
          run = b.type === "paragraph" ? run + 1 : 0;
          if (run > MAX_PARAGRAPHS_IN_A_ROW) {
            errs.push(
              `sections[${i}]: more than ${MAX_PARAGRAPHS_IN_A_ROW} paragraphs in a row; break them up with a list, definitions, an equation or a subheading`,
            );
            break;
          }
        }
      }
    });
  if (
    !Array.isArray(note?.checks) ||
    note.checks.length < 2 ||
    !note.checks.every((c) => isStr(c?.q) && isStr(c?.a))
  )
    errs.push("needs 2+ checks with q and a");
  const boards = Object.keys(note?.boards ?? {});
  if (boards.length < 1) errs.push("needs at least one board layer");
  for (const b of boards) {
    if (!(NOTE_BOARDS as readonly string[]).includes(b)) {
      errs.push(`boards.${b}: unknown board`);
      continue;
    }
    const l = note.boards[b as NoteBoard]!;
    if (!isStrArr(l.spec_codes)) errs.push(`boards.${b}: spec_codes required`);
    const w = l.worked_example;
    if (
      w &&
      (!isStr(w.exemplar_id) ||
        !isStr(w.source) ||
        !isStr(w.question) ||
        !(w.marks > 0) ||
        !isStrArr(w.answer_points))
    )
      errs.push(`boards.${b}: worked_example is incomplete`);
    l.extra?.forEach((s, i) =>
      s.blocks.forEach((blk, j) => checkBlock(blk, `boards.${b}.extra[${i}].blocks[${j}]`, errs)),
    );
  }
  checkRoad(note, errs);
  if (!["draft", "approved"].includes(note?.meta?.status))
    errs.push("meta.status must be draft or approved");
  if (isStr(note?.key_idea) && words(note.key_idea) > 50)
    errs.push(`key_idea is ${words(note.key_idea)} words; keep it under 50`);
  if (!isStr(note?.meta?.written_by)) errs.push("meta.written_by is required");
  if (!Array.isArray(note?.meta?.spec_point_ids) || note.meta.spec_point_ids.length < 1)
    errs.push("meta.spec_point_ids required");
  return errs;
}

/**
 * One unit, as a note writes it: cm³, kJ, m/s, °C. The rest of a longer one
 * follows with no space. \u00b5 is the keyboard's own micro sign.
 */
const UNIT =
  "(?:[GMTkcdmnpfμ\u00b5]?(?:mol|eV|Pa|Hz|Sv|Bq|Wb|pc|[gmsJWVANCFTΩ])|min|h|yr|°C|K|%|u|atm|rad|dB|ppm|AU|ly|counts)";

/** The gaps inside one value, each with what holds it together. */
const HELD: [RegExp, string][] = [
  // A number and its unit: 720 cm³, 3.0 × 10⁸ m/s, **12** g.
  [new RegExp(`(?<=[\\d⁰¹²³⁴-⁹]\\**) (?=\\**${UNIT}(?![A-Za-z₀-₉]))`, "g"), "\u00a0"],
  // The rest of a unit written with powers: J mol⁻¹ K⁻¹.
  [/(?<=[A-Za-zΩ¹²³⁴-⁹]) (?=(?:[A-Za-zμΩ]{1,4}|°C)⁻[¹²³⁴-⁹])/g, "\u00a0"],
  // The two parts of a unit: kg m/s, N m, J s, kg m² s⁻².
  [
    /(?<=(?<!\p{L})(?:kg|[km]?[NWAV]|J|Ω|Pa|T)) (?=(?:m|s|h)(?:\/s)?[²³]?(?![\p{L}⁻⁰¹]))/gu,
    "\u00a0",
  ],
  // The °C at the end of a unit: J/kg °C, J/(kg °C).
  [/(?<=\/\(?kg) (?=°C)/g, "\u00a0"],
  // Standard form, a ratio and a long number: 6.02 × 10²³, 1 : 1.5, 24 000.
  [/(?<=\d\**) × (?=\**10[⁰¹²³⁴-⁹⁻])/g, "\u00a0×\u00a0"],
  [/(?<=\d\**) : (?=\**\d)/g, "\u00a0:\u00a0"],
  [/(?<=\d) (?=\d{3}(?!\d))/g, "\u00a0"],
  // A number of five figures or more is spaced in threes, as exam papers print it: 45000, but not 7500.
  [
    /(?<=(?<![\p{L}\d.])\d{2,})(?=(?:\d{3})+(?!\d))|(?<=(?<![\p{L}\d.])\d)(?=(?:\d{3}){2,}(?!\d))/gu,
    "\u00a0",
  ],
  // A symbol and its plain value: S = 32, Mᵣ = 44, θ = **30°**.
  [
    /(?<=(?<![\p{L}\d\u00a0])\p{L}[\p{L}₀-₉]?\**) = (?=\**[−+]?\**\d[\d.,]*(?![\d.,]|\**[ \u00a0][×:]))/gu,
    "\u00a0=\u00a0",
  ],
  // Two short sides of symbols: F = ma, Kw = [H⁺][OH⁻]. A longer one can part, as d sin θ = nλ does,
  // and so can words.
  [
    /(?<=(?<![^\s(]|(?:sin|cos|tan|ln|log)[ \u00a0])\**(?!\p{L}*\p{Ll}{4})[\p{L}[][^\s=*]{0,6}\**) = (?=\**(?!\p{L}*\p{Ll}{4})[\p{L}[(√][^\s=*]{0,11}\**[.,;:)?]*(?!\S|[ \u00a0][×÷+−/·]))/gu,
    "\u00a0=\u00a0",
  ],
  // A function and what it acts on: sin θ, cos 30°, ln k₂. In "log phase" it is a word.
  [
    /(?<=(?<!\p{L})(?:sin|cos|tan|ln|log)(?:₁₀|⁻¹|²)?) (?=\**(?:[(\dα-ω]|[A-Za-z](?![A-Za-zα-ω])))/gu,
    "\u00a0",
  ],
  // A label and its number: pH 7, Group 2, m/z 43, δ 2.1.
  [/(?<=(?<!\p{L})(?:pH|pK[aₐ]|Groups?|Period|Step|Stage|m\/z|δ)\**) (?=\**[−+]?\d)/gu, "\u00a0"],
  // The two ends of a range: 60–70 °C.
  [/(?<=\d–)(?=\d)/g, "\u2060"],
  // The two numbers of a point on a graph: (0, 0).
  [/(?<=\([−+]?\d[\d.]*,) (?=[−+]?\d[\d.]*\))/g, "\u00a0"],
  // A sum of two numbers in brackets: (13.6 − 19.6), (30² + 40²).
  [/(?<=\([−+]?\d[\d.²³\u00a0]*) ([−+×÷]) (?=[−+]?\d[\d.²³\u00a0]*\))/g, "\u00a0$1\u00a0"],
  // An ion and its state symbol: a browser may end a line after a raised + or −.
  [/(?<=[⁺⁻])(?=\()/g, "\u2060"],
  // A bond and its value: C–H 413.
  [/(?<=(?<![\p{L}₀-₉])\p{Lu}\p{Ll}?[–=≡]\p{Lu}\p{Ll}?) (?=\**[+−]?\d{3,4}(?![\d⁻]))/gu, "\u00a0"],
];

/**
 * A value is read as one thing, so a line never ends inside it: "720" is not
 * left at the end of a line with "cm³" on the next, as it was on a phone.
 */
export const holdTogether = (text: string) =>
  HELD.reduce((t, [gap, held]) => t.replace(gap, held), text);

/**
 * The small letters SciText leaves to whatever font the phone has, each with its
 * ordinary one. There is no low y, so notes use the low gamma for it: vᵧ. The
 * standard sign is an o with a bar through it.
 */
const LETTERS = "ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓᵦᵧᵨᵩᵪᵝᵞᵟᶿ⦵";
const ORDINARY = "aehijklmnoprstuvxβyρφχβγδoo";
export const plainLetters = (text: string) =>
  text.replace(new RegExp(`[${LETTERS}]`, "g"), (c) => ORDINARY[LETTERS.indexOf(c)]);

/** A small letter as a note types it. */
const SMALL = new RegExp(
  [
    // A label: R_f, c_rms, A_OL, ν_μ. SciText has its own for one after a raised letter, ᴬ_ZY.
    /(?<=[\p{Lu}\p{Ll}\p{Mn}\d)])_([A-Z][A-Za-z]*|[a-z]+|\d+|[α-ω])/u,
    // A power in brackets, a decimal or a fraction: e^(−Eₐ/RT), 2^1.4, A^⅓.
    /\^(?:\(((?:[^()]|\([^()]*\))+)\)|(\d+\.\d+|[¼-¾⅐-⅞]))/u,
    // Low letters, and high Greek ones: Eₖ, vₘₐₓ, Rᵢₙ, pVᵞ. A formula's ₙ, ₓ and ᵣ are SciText's.
    /([ₙₓᵣ]*[ₐₑₕᵢⱼₖₗₘₒₚₛₜᵤᵥᵦᵧᵨᵩᵪ][ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓᵦᵧᵨᵩᵪ]*)|([ᵝᵞᵟ])/u,
    // Which energy change it is: ΔfH, ΔLEH, ΔSsystem, Eᶿcell. Then the standard sign itself.
    /((?<=Δ)(?!pH)(?:[a-z]{1,4}|LE|Ldiss)(?=[GHS](?![a-z]))|(?<=Δ[GHS][ᶿ⦵]?)[a-z]+(?!\p{L})|(?<=E[ᶿ⦵]?)cell)|([ᶿ⦵])/u,
    // Letters typed at full size: Ka, pKw, Kc, Ksp, Rf, Ea, Vmax, Vout, t½, and the phosphate Pi.
    /((?<=(?<![A-Za-z])(?:p?K))(?:[abcmpw]|sp|pc|stab)(?![A-Za-z])|(?<=(?<![A-Za-z])R)f(?![A-Za-z])|(?<=(?<![A-Za-z])E)a(?![A-Za-z])|(?<=(?<![A-Za-z])P)i(?![A-Za-z])|(?<=(?<![A-Za-z])V)(?:max|in|out)(?![A-Za-z])|(?<=(?<![A-Za-z])[tT])½)/u,
    // A particle's two numbers: ¹₀n, ⁰₋₁e, ⁴₂α. SciText stacks them only before a capital, ²³⁸₉₂U.
    /([⁰¹²³⁴-⁹]+(?:[₊₋][₀-₉]+|[₀-₉]+(?=[α-ω]|[enp](?!\p{L}))))/u,
    // What a line may not end inside: a bond, C–H and C–OH; a group alone, –OH; an isotope,
    // carbon-14; a letter and its word, S-waves and N-methyl; a number and the name after it,
    // 2,3-dibromo and propan-1-ol, which can part before a number only; an ending alone, -one.
    // A joiner typed after the dash won't do: SciText would read the dash as a charge.
    /((?<![\p{L}₀-₉])\p{Lu}\p{Ll}?(?:–\p{Lu}\p{Ll}?(?!\p{L}))+|(?<![\p{L}₀-₉–])\p{Lu}\p{L}?–\p{Lu}[\p{L}₀-₉]{1,5}(?![\p{L}₀-₉⁺⁻–([])|(?<![^\s(])–\p{Lu}[\p{L}₀-₉]*(?![\p{L}₀-₉⁺⁻–([])|(?<![\p{L}\d-])(?:\p{L}+-\d{1,3}(?![\d-]|,\d)|\p{L}-\p{L}{1,9})|(?:\d[′']?|(?<![^\s(“"]))-\p{L})/u,
  ]
    .map((r) => r.source)
    .join("|"),
  "gu",
);

type SmallRun = {
  text: string;
  kind: "text" | "sub" | "sup" | "typed" | "standard" | "particle" | "held";
};

/**
 * Text split at its small letters. "typed" is what typed one: the _, or the ^
 * and its brackets. "standard" is the standard sign of ΔH⦵ and Eᶿ;
 * "particle" is the two numbers before a particle's symbol; "held" stays on one line.
 */
export function smallRuns(text: string): SmallRun[] {
  const runs: SmallRun[] = [];
  const push = (kind: SmallRun["kind"], t: string) => t && runs.push({ text: t, kind });
  let at = 0;
  for (const m of text.matchAll(SMALL)) {
    const [whole, label, power, plain, low, high, energy, standard, full, particle, held] = m;
    push("text", text.slice(at, m.index));
    if (particle) push("particle", whole);
    else if (held) push("held", whole);
    else if (low || high || energy || standard || full)
      push(standard ? "standard" : high ? "sup" : "sub", plainLetters(whole));
    else {
      push("typed", power ? "^(" : whole[0]);
      push(label ? "sub" : "sup", label ?? power ?? plain);
      if (power) push("typed", ")");
    }
    at = m.index + whole.length;
  }
  push("text", text.slice(at));
  return runs;
}

/** What capitals would spoil: a formula (NaCl, PCl₅), a symbol (pH, Kc, v, β⁻), a unit (mol/dm³). */
const OWN_CASE = new RegExp(
  `(${[
    // NaOH, pH, aA(g), HCl, C–Br, Co²⁺ and Cl₂, up to the next space or comma.
    /[^\s,]*(?:[a-z][A-Z]|[A-Z]{2}[a-z]|\b[A-Z][a-z]?–[A-Z][a-z]\b|[A-Z][a-z][₀-₉⁰¹²³⁴-⁹⁺⁻]|\((?:s|l|g|aq)\))[^\s,]*/,
    /[α-ω][⁺⁻]?/,
    /\b(?:K(?:[acpw]|sp|pc|stab)|Rf|[AM]r)\b/,
    /\b[a-z]{1,3}\/[a-z]{1,2}[²³]?/,
    // A letter on its own is a symbol (v, a t-test), except the word "a".
    /(?<![\w.'’-])(?:[b-z](?![\w.'’])|a$)/,
  ]
    .map((r) => r.source)
    .join("|")})`,
);

/** Splits a heading set in capitals into runs, marking those that keep their own case. */
export const caseRuns = (label: string): { text: string; own: boolean }[] =>
  label
    .split(OWN_CASE)
    .map((text, i) => ({ text, own: i % 2 === 1 }))
    .filter((r) => r.text);

/** Splits text on **bold** markers into plain and bold runs, each value held on one line. */
export function inlineRuns(text: string): { text: string; bold: boolean }[] {
  return holdTogether(text)
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((t) =>
      t.startsWith("**") && t.endsWith("**")
        ? { text: t.slice(2, -2), bold: true }
        : { text: t, bold: false },
    );
}
