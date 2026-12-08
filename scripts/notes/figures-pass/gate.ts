/**
 * Mechanical gate for the figures pass: in every draft that differs from the
 * base, only figures may have been added, or put in the place of a picture
 * that stood in for one, and meta.checked_at moved. Every word of the note is
 * as it was signed.
 *
 *   bun scripts/notes/figures-pass/gate.ts [--base <ref>] [--ids a,b] [--signed]
 *
 * The base is the commit the pass started from (the one named in BASE, unless
 * --base gives another), so work committed along the way is still compared.
 * Prints what each note gained, and under it any number a new figure shows
 * that the note's own words never state, for the checker to work out.
 * --signed also refuses a note whose check date has not moved: the one to run
 * before anything is loaded, and when it is clean it prints the loader's
 * commands for exactly these notes. Exits 1 on a violation.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { drawNoteFigure } from "../../../src/lib/notes/noteFigures";
import type { Note, NoteBlock, NoteSection } from "../../../src/lib/notes/noteFormat";
import { BASE as PASS_BASE, STAND_INS } from "./figure-block";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const args = process.argv.slice(2);
const valueOf = (flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
const BASE = valueOf("--base") ?? PASS_BASE;
const only = valueOf("--ids") ? new Set(valueOf("--ids")!.split(",")) : null;
const SIGNED = args.includes("--signed");
/** Most figures the pass adds to one note. */
const MAX_ADDED = 2;
/** A board, a paper or a sitting. A bare 2000 is a value (2000 J) far more often than a year. */
const NAMES =
  /\b(AQA|Edexcel|EDEXCEL|OCR|Cambridge|CAIE|Pearson|Paper \d|Trilogy|Gateway|Combined Science|(January|May|June|November|Summer|Autumn|Winter|Specimen) (19|20)\d\d)\b/;

const git = (...a: string[]) =>
  execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 1 << 28 });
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
const key = (v: unknown) => JSON.stringify(stable(v));
const kindOf = (b: NoteBlock) => (b.type === "diagram" ? b.diagram.kind : b.type);
const isFigure = (b: NoteBlock) => b.type === "diagram" && b.diagram.kind === "figure";

/** Every list of blocks in a note, by where it is. */
function blockLists(note: Note): Map<string, NoteBlock[]> {
  const lists = new Map<string, NoteBlock[]>();
  note.sections?.forEach((s, i) => lists.set(`s${i}`, s.blocks ?? []));
  for (const [board, layer] of Object.entries(note.boards ?? {}))
    layer?.extra?.forEach((s: NoteSection, i: number) =>
      lists.set(`${board}.e${i}`, s.blocks ?? []),
    );
  return lists;
}

/** The note with every list of blocks emptied and its check date dropped: what must not move. */
function frame(note: Note): string {
  const copy: Note = JSON.parse(JSON.stringify(note));
  for (const blocks of blockLists(copy).values()) blocks.length = 0;
  delete (copy.meta as { checked_at?: string }).checked_at;
  return key(copy);
}

/** The blocks only one side has: the longest run both share is what stayed put. */
function changes(was: NoteBlock[], now: NoteBlock[]) {
  const a = was.map(key);
  const b = now.map(key);
  const run = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      run[i][j] = a[i] === b[j] ? run[i + 1][j + 1] + 1 : Math.max(run[i + 1][j], run[i][j + 1]);
  const removed: NoteBlock[] = [];
  const added: NoteBlock[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i++;
      j++;
    } else if (j < b.length && (i === a.length || run[i][j + 1] >= run[i + 1][j]))
      added.push(now[j++]);
    else removed.push(was[i++]);
  }
  return { removed, added };
}

/** Every piece of text in a value. */
function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => strings(x, out));
  return out;
}

/** The values a brief shows, leaving out an axis's own scale and a graph's plotted points. */
function shown(v: unknown, out: number[] = []): number[] {
  if (typeof v === "number") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => shown(x, out));
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v))
      if (!["min", "max", "step", "points", "atoms", "bonds"].includes(k)) shown(x, out);
  return out;
}

const changed = git("diff", "--name-only", BASE, "--", "scripts/notes/drafts/")
  .split("\n")
  .filter((f) => f.endsWith(".json"));
let notes = 0;
let figures = 0;
let swaps = 0;
let bad = 0;
const toLoad = new Map<string, string[]>();

for (const f of changed) {
  const id = f.split("/").pop()!.slice(0, -5);
  if (only && !only.has(id)) continue;
  only?.delete(id);
  const problems: string[] = [];
  const lines: string[] = [];
  const was: Note = JSON.parse(git("show", `${BASE}:${f}`));
  let now: Note;
  try {
    now = JSON.parse(readFileSync(join(ROOT, f), "utf8"));
  } catch (e) {
    console.log(`✗ ${id}\n    not valid JSON (${(e as Error).message})`);
    bad++;
    continue;
  }
  if (!was.meta?.checked_by) problems.push("was never signed, so this pass leaves it alone");
  if (frame(was) !== frame(now))
    problems.push("something other than a figure changed (text, stops, layers or meta)");
  const before = blockLists(was);
  const lists = [...blockLists(now)].map(([at, blocks]) => ({
    at,
    blocks,
    ...changes(before.get(at) ?? [], blocks),
  }));
  // The note's own words: everything in it but the figures this pass put in.
  const fresh = new Set(lists.flatMap((l) => l.added.filter(isFigure)).map(key));
  const own: Note = JSON.parse(JSON.stringify(now));
  for (const blocks of blockLists(own).values())
    blocks.splice(0, blocks.length, ...blocks.filter((b) => !fresh.has(key(b))));
  const said = strings(own)
    .join(" ")
    .replace(/(?<=\d)[\s,\u2009\u202f](?=\d{3}(\D|$))/g, "");
  let added = 0;
  for (const { at, blocks, removed, added: gained } of lists) {
    for (const b of gained)
      if (!isFigure(b)) problems.push(`${at}: a ${kindOf(b)} was added or edited`);
    for (const b of removed)
      if (!STAND_INS.includes(kindOf(b)))
        problems.push(`${at}: a ${kindOf(b)} was removed or edited`);
    if (removed.length > gained.length)
      problems.push(`${at}: a picture was taken out with no figure in its place`);
    for (const b of gained.filter(isFigure)) {
      const d = (b as Extract<NoteBlock, { type: "diagram" }>).diagram as {
        title?: string;
        alt?: string;
        brief: { kind: string };
      };
      added++;
      const old = removed.shift();
      if (old) swaps++;
      const stoodIn = old
        ? `${kindOf(old)}${isFigure(old) ? `: ${(old as typeof b & { diagram: typeof d }).diagram.brief.kind}` : ""} → `
        : "";
      lines.push(
        `    ${old ? "~" : "+"} ${at}.b${blocks.indexOf(b)}  ${stoodIn}${d.brief?.kind}  "${d.title ?? ""}"`,
      );
      if (!d.title?.trim()) problems.push(`${at}: the figure has no title`);
      if (!d.alt?.trim()) problems.push(`${at}: the figure has no alt text`);
      if (NAMES.test(`${d.title} ${d.alt}`))
        problems.push(`${at}: the figure names a board, paper or year`);
      const drawn = drawNoteFigure(d.brief);
      if ("problem" in drawn) problems.push(`${at}: ${drawn.problem}`);
      const unsaid = [...new Set(shown(d.brief).map(Math.abs))].filter((n) => {
        const digits = String(n).replace(".", "\\.");
        const zeros = String(n).includes(".") ? "0*" : "(\\.0+)?";
        return !new RegExp(`(^|[^\\d.])${digits}${zeros}(?!\\d|\\.\\d)`).test(said);
      });
      if (unsaid.length)
        lines.push(`        shows, but the note never states: ${unsaid.join(", ")}`);
    }
  }
  if (added > MAX_ADDED) problems.push(`${added} figures added: at most ${MAX_ADDED} to a note`);
  const checked = was.meta?.checked_at !== now.meta?.checked_at;
  if (!added && !problems.length)
    problems.push("only its check date moved: restore the note, there is nothing to load");
  else if (SIGNED && !checked) problems.push("its figure has not been checked and signed");
  notes++;
  figures += added;
  console.log(
    `${problems.length ? "✗" : "✓"} ${id}  ${now.title}${checked ? "" : "  (awaiting its check)"}`,
  );
  for (const l of lines) console.log(l);
  for (const p of problems) console.log(`    ✗ ${p}`);
  if (problems.length) bad++;
  const subject = f.split("/").at(-2)!;
  toLoad.set(subject, [...(toLoad.get(subject) ?? []), id]);
}

for (const id of only ?? []) console.log(`· ${id}  as it was before the pass`);
console.log(
  `\n${notes} notes, ${figures} figures (${swaps} in place of a stand-in). ${bad ? `${bad} with a violation.` : "Nothing else changed."}`,
);
if (bad) process.exit(1);
// Always by id: a whole-subject load would also publish over notes this pass never touched.
if (SIGNED && notes) {
  console.log("\nTo load them (a preview first, then the same line with --write):");
  for (const [subject, ids] of toLoad)
    console.log(`  bun run scripts/notes/load-notes.ts ${subject} --ids ${ids.join(",")}`);
}
