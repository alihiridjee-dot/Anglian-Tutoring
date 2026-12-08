/**
 * The figures pass's one tool: look at a note, try a brief, and put a checked
 * figure into a note without touching another character of its file.
 *
 *   bun scripts/notes/figures-pass/figure-block.ts kinds
 *   bun scripts/notes/figures-pass/figure-block.ts guide <kind>
 *   bun scripts/notes/figures-pass/figure-block.ts outline <note id>
 *   bun scripts/notes/figures-pass/figure-block.ts draw '<brief json>'
 *   bun scripts/notes/figures-pass/figure-block.ts brief <note id> <address>
 *   bun scripts/notes/figures-pass/figure-block.ts after <note id> <address> '<brief json>' "<title>" ["<alt>"]
 *   bun scripts/notes/figures-pass/figure-block.ts replace <note id> <address> '<brief json>' "<title>" ["<alt>"]
 *   bun scripts/notes/figures-pass/figure-block.ts remove <note id> <address>
 *   bun scripts/notes/figures-pass/figure-block.ts restore <note id>
 *   bun scripts/notes/figures-pass/figure-block.ts sign <note id>
 *
 * An address is a block as `outline` prints it: `s2.b3` is the fourth block of
 * the third stop, `ocr_alevel.e0.b1` the second block of that course's extra.
 * `after` puts the figure straight after that block; `replace` puts it in the
 * block's place, for a picture that was standing in for it.
 *
 * Every figure is drawn and held to the figure checker before anything is
 * written, and the note must still pass the validator afterwards. The edit is
 * made in the file's own text, so only the figure's lines change and the rest
 * keeps the formatting it had. `restore` puts a note back as it was when the
 * pass started (the commit named in BASE); `sign` is the checker's, and sets
 * meta.checked_at to today.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FIGURE_GUIDE } from "../../../src/lib/figures/figureBrief";
import { CODE_DRAWN } from "../../../src/lib/figures/figureDraw";
import { KINDS, figureKind } from "../../../src/lib/figures/kinds";
import { drawNoteFigure, noteFigureProblems } from "../../../src/lib/notes/noteFigures";
import { validateNote, type Note, type NoteBlock } from "../../../src/lib/notes/noteFormat";
import { noteMathsProblems } from "../../../src/lib/notes/noteMaths";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../..");
const DRAFTS = "scripts/notes/drafts";
/** The commit the pass started from: what a note is restored to, and what the gate compares with. */
export const BASE = readFileSync(join(HERE, "BASE"), "utf8").trim();
/** The pictures a figure may take the place of. Interactives, trails and compares stay. */
export const STAND_INS = ["figure", "line-graph", "flow"];

const fail = (msg: string): never => {
  console.error(msg);
  process.exit(1);
};

// ── The file's text ─────────────────────────────────────────────────────────

type Span = { start: number; end: number; kids?: Map<string | number, Span> };

/** Where every value of a JSON text starts and ends. */
function spans(raw: string): Span {
  let i = 0;
  const ws = () => {
    while (i < raw.length && /\s/.test(raw[i])) i++;
  };
  const string = () => {
    const s = i++;
    while (raw[i] !== '"') i += raw[i] === "\\" ? 2 : 1;
    return JSON.parse(raw.slice(s, ++i)) as string;
  };
  const value = (): Span => {
    ws();
    const start = i;
    const open = raw[i];
    if (open === "{" || open === "[") {
      const kids = new Map<string | number, Span>();
      i++;
      for (let n = 0; ; n++) {
        ws();
        if (raw[i] === "}" || raw[i] === "]") break;
        let key: string | number = n;
        if (open === "{") {
          key = string();
          ws();
          i++; // the colon
        }
        kids.set(key, value());
        ws();
        if (raw[i] === ",") i++;
      }
      return { start, end: ++i, kids };
    }
    if (open === '"') string();
    else while (i < raw.length && !/[\s,\]}]/.test(raw[i])) i++;
    return { start, end: i };
  };
  return value();
}

const at = (root: Span, path: (string | number)[]) =>
  path.reduce<Span | undefined>((s, k) => s?.kids?.get(k), root);

/** A block as text, indented to sit where `column` starts. */
const render = (block: unknown, indent: string) =>
  JSON.stringify(block, null, 2).split("\n").join(`\n${indent}`);

/** The white space a value's line starts with. */
function indentOf(raw: string, start: number): string {
  const line = raw.slice(raw.lastIndexOf("\n", start - 1) + 1, start);
  return /^\s*$/.test(line) ? line : (line.match(/^\s*/)?.[0] ?? "") + "  ";
}

// ── Notes and addresses ─────────────────────────────────────────────────────

function fileOf(id: string): string {
  for (const subject of ["biology", "chemistry", "physics"]) {
    const f = join(DRAFTS, subject, `${id}.json`);
    if (existsSync(join(ROOT, f))) return f;
  }
  return fail(`no note ${id} in ${DRAFTS}`);
}

type Address = { path: (string | number)[]; blocks: (string | number)[]; index: number };

function addressOf(text: string): Address {
  const shared = text.match(/^s(\d+)\.b(\d+)$/);
  const extra = text.match(/^([a-z_]+)\.e(\d+)\.b(\d+)$/);
  const blocks = shared
    ? ["sections", Number(shared[1]), "blocks"]
    : extra
      ? ["boards", extra[1], "extra", Number(extra[2]), "blocks"]
      : fail(`"${text}" is not an address: use s2.b3 or ocr_alevel.e0.b1, as outline prints them`);
  const index = Number((shared ?? extra)![shared ? 2 : 3]);
  return { path: [...blocks, index], blocks, index };
}

const get = (v: unknown, path: (string | number)[]) =>
  path.reduce<unknown>((x, k) => (x as Record<string | number, unknown> | undefined)?.[k], v);

const stable = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(stable)
    : v && typeof v === "object"
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, stable((v as Record<string, unknown>)[k])]),
        )
      : v;
const same = (a: unknown, b: unknown) => JSON.stringify(stable(a)) === JSON.stringify(stable(b));

const problemsOf = (note: Note) => [
  ...validateNote(note),
  ...noteFigureProblems(note),
  ...noteMathsProblems(note),
];

/** Write the file's new text, once it reads as exactly the note that was meant and still validates. */
function save(file: string, raw: string, meant: Note) {
  let read: Note;
  try {
    read = JSON.parse(raw);
  } catch (e) {
    return fail(`not written: the edit would break the file (${(e as Error).message})`);
  }
  if (!same(read, meant)) fail("not written: the edit would change more than it should");
  const errs = problemsOf(read);
  if (errs.length) fail(`not written: the note would fail the validator\n  ${errs.join("\n  ")}`);
  writeFileSync(join(ROOT, file), raw);
}

function figureBlock(briefText: string, title: string, alt?: string): NoteBlock {
  let brief: { kind: string };
  try {
    brief = JSON.parse(briefText);
  } catch (e) {
    return fail(`the brief is not JSON (${(e as Error).message})`);
  }
  const drawn = drawNoteFigure(brief);
  if ("problem" in drawn) fail(`not drawn: ${drawn.problem}`);
  if (!title?.trim())
    fail('a figure needs a title: a plain phrase such as "Where the energy goes"');
  if ([...title.trim()].length > 60) fail("the title is over 60 characters");
  return {
    type: "diagram",
    diagram: {
      kind: "figure",
      title: title.trim(),
      alt: alt?.trim() || (drawn as { alt: string }).alt,
      brief,
    },
  } as NoteBlock;
}

/** A block in a few words, for the outline. */
function gist(b: NoteBlock): string {
  const cut = (s: unknown) => {
    const t = typeof s === "string" ? s : JSON.stringify(s ?? "");
    return t.length > 86 ? `${t.slice(0, 85)}…` : t;
  };
  const x = b as unknown as Record<string, unknown>;
  if (b.type === "diagram") {
    const d = b.diagram as unknown as { kind: string; title?: string; brief?: { kind: string } };
    return `${d.kind}${d.brief ? `: ${d.brief.kind}` : ""}${d.title ? ` — "${d.title}"` : ""}`;
  }
  if (b.type === "paragraph" || b.type === "subheading" || b.type === "tip") return cut(x.text);
  if (Array.isArray(x.items)) return cut(x.items[0]);
  const { type: _type, ...rest } = x;
  return cut(x.label ?? x.formula ?? x.q ?? x.text ?? rest);
}

// ── Commands ────────────────────────────────────────────────────────────────

/** Run only as a script: gate.ts imports STAND_INS from here. */
if (import.meta.main) {
  const [command, ...args] = process.argv.slice(2);
  const builtIn = (kind: string) =>
    FIGURE_GUIDE.split("\n").find((l) => l.startsWith("- ") && l.includes(`"${kind}"`));

  if (command === "kinds") {
    console.log("Every picture code draws. `guide <kind>` gives a kind's rules.\n");
    for (const k of CODE_DRAWN) console.log(`  ${k}`);
    for (const k of KINDS) console.log(`  ${k.kind.padEnd(22)}${k.name}`);
  } else if (command === "guide") {
    const kind = figureKind(args[0]);
    const line = builtIn(args[0]);
    if (kind) {
      console.log(`"${kind.kind}": ${kind.guide}\n`);
      console.log("These rules were written for exam questions. In a note, show every value and");
      console.log("name: a letter in a value's place is for a question.\n");
      console.log(`A sample brief (from a question, so it may hide a value behind a letter):`);
      console.log(JSON.stringify(kind.samples[0].brief));
    } else if (line && (CODE_DRAWN as readonly string[]).includes(args[0])) console.log(line);
    else fail(`code draws no "${args[0]}": run kinds for the list`);
  } else if (command === "outline") {
    const note: Note = JSON.parse(readFileSync(join(ROOT, fileOf(args[0])), "utf8"));
    console.log(`${note.concept_id}  ${note.title}`);
    const stop = (s: Note["sections"][number], name: string) => {
      console.log(`\n${name}  ${s.stop ? `${s.stop.emoji} ` : ""}${s.heading}`);
      s.blocks.forEach((b, j) => console.log(`  ${name}.b${j}  ${b.type.padEnd(12)} ${gist(b)}`));
    };
    note.sections.forEach((s, i) => stop(s, `s${i}`));
    for (const [board, layer] of Object.entries(note.boards ?? {}))
      layer?.extra?.forEach((s, i) => stop(s, `${board}.e${i}`));
  } else if (command === "draw") {
    let brief: unknown;
    try {
      brief = JSON.parse(args[0]);
    } catch (e) {
      fail(`the brief is not JSON (${(e as Error).message})`);
    }
    const drawn = drawNoteFigure(brief);
    if ("problem" in drawn) fail(`not drawn: ${drawn.problem}`);
    console.log(`ok. It draws: ${(drawn as { alt: string }).alt}`);
  } else if (command === "brief") {
    const note: Note = JSON.parse(readFileSync(join(ROOT, fileOf(args[0])), "utf8"));
    const a = addressOf(args[1] ?? "");
    const b = (get(note, a.blocks) as NoteBlock[] | undefined)?.[a.index];
    if (b?.type !== "diagram" || b.diagram.kind !== "figure")
      fail(`${args[0]} has no figure at ${args[1]}: run outline`);
    const d = (b as { diagram: { title?: string; brief: unknown } }).diagram;
    const drawn = drawNoteFigure(d.brief);
    console.log(`"${d.title ?? ""}"\n${JSON.stringify(d.brief)}`);
    console.log("problem" in drawn ? `not drawn: ${drawn.problem}` : `It draws: ${drawn.alt}`);
  } else if (command === "after" || command === "replace" || command === "remove") {
    const [id, where, briefText, title, alt] = args;
    const file = fileOf(id);
    const raw = readFileSync(join(ROOT, file), "utf8");
    const note: Note = JSON.parse(raw);
    const a = addressOf(where ?? "");
    const blocks = get(note, a.blocks) as NoteBlock[] | undefined;
    const target = blocks?.[a.index];
    const span = at(spans(raw), a.path);
    if (!blocks || !target || !span) fail(`${id} has no block at ${where}: run outline`);
    const kindOf = (b: NoteBlock) => (b.type === "diagram" ? b.diagram.kind : b.type);
    const meant: Note = JSON.parse(raw);
    const list = get(meant, a.blocks) as NoteBlock[];
    let next: string;
    if (command === "remove") {
      if (kindOf(target!) !== "figure") fail(`${where} is a ${kindOf(target!)}, not a figure`);
      const before = at(spans(raw), [...a.blocks, a.index - 1]);
      const following = at(spans(raw), [...a.blocks, a.index + 1]);
      if (!before && !following) fail("that figure is the only block in its stop");
      // With its comma: the one before it, or the one after when it comes first.
      next = before
        ? raw.slice(0, before.end) + raw.slice(span!.end)
        : raw.slice(0, span!.start) + raw.slice(following!.start);
      list.splice(a.index, 1);
    } else {
      const block = figureBlock(briefText ?? "", title ?? "", alt);
      const indent = indentOf(raw, span!.start);
      if (command === "after") {
        if (target!.type === "quick-check")
          fail("a quick check ends its stop: put the figure after an earlier block");
        next = `${raw.slice(0, span!.end)},\n${indent}${render(block, indent)}${raw.slice(span!.end)}`;
        list.splice(a.index + 1, 0, block);
      } else {
        if (!STAND_INS.includes(kindOf(target!)))
          fail(`${where} is a ${kindOf(target!)}: a figure replaces only ${STAND_INS.join(", ")}`);
        next = raw.slice(0, span!.start) + render(block, indent) + raw.slice(span!.end);
        list.splice(a.index, 1, block);
      }
    }
    save(file, next, meant);
    console.log(`${id}: ${command} ${where} written. Run outline again: addresses below it moved.`);
  } else if (command === "restore") {
    const file = fileOf(args[0]);
    writeFileSync(join(ROOT, file), execFileSync("git", ["-C", ROOT, "show", `${BASE}:${file}`]));
    console.log(`${args[0]}: back as it was before the pass`);
  } else if (command === "sign") {
    const file = fileOf(args[0]);
    const raw = readFileSync(join(ROOT, file), "utf8");
    const meant: Note = JSON.parse(raw);
    const span = at(spans(raw), ["meta", "checked_at"]);
    if (!meant.meta.checked_by || !span)
      fail(`${args[0]} was never signed, so this pass leaves it alone`);
    const today = new Date().toISOString().slice(0, 10);
    meant.meta.checked_at = today;
    save(file, `${raw.slice(0, span!.start)}"${today}"${raw.slice(span!.end)}`, meant);
    console.log(`${args[0]}: checked_at ${today}`);
  } else
    fail(
      "Usage: figure-block.ts kinds | guide <kind> | outline <id> | draw '<brief>' | brief <id> <address> | after|replace <id> <address> '<brief>' \"<title>\" | remove <id> <address> | restore <id> | sign <id>",
    );
}
