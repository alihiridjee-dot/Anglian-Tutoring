/**
 * Mechanical gate for the audit pass. An audit puts right what is wrong, loose
 * or unclear in a finished note; it is not a rewrite. So in every note the pass
 * touched, this holds what must not move and measures what did.
 *
 *   bun scripts/notes/audit/gate.ts [--ids a,b] [--signed] [--load]
 *
 * Must not move: the note's identity and meta, its board layers, their codes
 * and the question each worked example cites, the number of stops, and every
 * picture, interactive, quick check and worked calculation it had.
 * A picture may be added when the audit file has an "[added]" line for it.
 * Measured: how many of the note's lines of text changed, and its length.
 * --signed also refuses a changed note the checker has not signed, or one that
 * was edited after it was signed. --load prints the loader's commands for
 * every note whose file is no longer what is live. Exits 1 on a violation.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Note, NoteBlock, NoteSection } from "../../../src/lib/notes/noteFormat";
import {
  auditText,
  BASE,
  body,
  eligible,
  fileOf,
  fingerprint,
  git,
  HOLD,
  key,
  noteNow,
  noteWas,
  ROOT,
  SIGNED,
} from "./audit-note";

const args = process.argv.slice(2);
const valueOf = (flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
const only = valueOf("--ids")?.split(",") ?? null;
const NEED_SIGNED = args.includes("--signed");

/** A change this size is a rewrite, which the pass does not do. */
const MAX_LENGTH_CHANGE = 0.2;
/** Past this the checker reads the note with extra care. */
const HEAVY = 0.25;
const INTERACTIVE = ["practice", "slider", "predictor", "sort", "sequence", "explorer", "punnett"];
/** A board, a paper or a sitting, which no student-facing line may name. */
const NAMES =
  /\b(AQA|Edexcel|EDEXCEL|OCR|CAIE|Pearson|Paper \d|Trilogy|Gateway|(January|May|June|November|Summer|Autumn|Winter|Specimen) (19|20)\d\d)\b/g;
const MODELS = /\b(claude|fable|opus|sonnet|haiku|anthropic|gpt|gemini)\b/i;

const kindOf = (b: NoteBlock) => (b.type === "diagram" ? b.diagram.kind : b.type);
function blocksOf(note: Note): NoteBlock[] {
  const sections: NoteSection[] = [
    ...(note.sections ?? []),
    ...Object.values(note.boards ?? {}).flatMap((l) => l?.extra ?? []),
  ];
  return sections.flatMap((s) => s.blocks ?? []);
}
const count = (note: Note, test: (b: NoteBlock) => boolean) => blocksOf(note).filter(test).length;
const isPicture = (b: NoteBlock) => b.type === "diagram" && !INTERACTIVE.includes(b.diagram.kind);

/** Every line of text a student reads: all strings but ids, sources and drawing code. */
function texts(v: unknown, out: string[] = [], under = ""): string[] {
  if (typeof v === "string") {
    if (!["exemplar_id", "source", "smiles", "type", "kind", "concept_id"].includes(under))
      out.push(v);
  } else if (Array.isArray(v)) v.forEach((x) => texts(x, out, under));
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v)) if (k !== "meta" && k !== "brief") texts(x, out, k);
  return out;
}
const words = (lines: string[]) => lines.join(" ").split(/\s+/).filter(Boolean).length;

const ids =
  only ??
  [...eligible().values()]
    .flat()
    .filter((id) => auditText(id) || body(noteNow(id)) !== body(noteWas(id)));
let changedNotes = 0;
let bad = 0;
let unchanged = 0;

for (const id of ids) {
  const problems: string[] = [];
  const notes: string[] = [];
  let now: Note;
  try {
    now = noteNow(id);
  } catch (e) {
    console.log(`✗ ${id}\n    ✗ not valid JSON (${(e as Error).message})`);
    bad++;
    continue;
  }
  const was = noteWas(id);
  const audit = auditText(id);
  const moved = body(was) !== body(now);
  if (!/^## Audit/m.test(audit))
    problems.push(
      `no audit yet: ${fileOf(id).replace("drafts", "audit").replace(".json", ".md")} needs an "## Audit" part`,
    );
  if (!moved) {
    if (was.meta?.checked_at !== now.meta?.checked_at)
      problems.push("only its check date moved: restore the note, there is nothing to load");
    if (NEED_SIGNED && !/^## Check/m.test(audit)) problems.push("its audit has not been checked");
    console.log(`${problems.length ? "✗" : "·"} ${id}  ${now.title}  (no change)`);
    for (const p of problems) console.log(`    ✗ ${p}`);
    if (problems.length) bad++;
    else unchanged++;
    continue;
  }
  changedNotes++;
  if (HOLD.has(id) || !was.meta?.checked_by)
    problems.push("on hold: the pass leaves this note alone");

  // What must not move.
  for (const f of ["format", "concept_id", "subject", "title"] as const)
    if (key(was[f]) !== key(now[f])) problems.push(`${f} changed`);
  const metaOf = (n: Note) => key({ ...n.meta, checked_at: undefined });
  if (metaOf(was) !== metaOf(now))
    problems.push("meta changed (only the checker's sign moves checked_at)");
  const layers = (n: Note) => Object.keys(n.boards ?? {}).sort();
  if (key(layers(was)) !== key(layers(now))) problems.push("a board layer was added or removed");
  for (const b of layers(was)) {
    const x = was.boards?.[b as keyof Note["boards"]];
    const y = now.boards?.[b as keyof Note["boards"]];
    if (!y) continue;
    if (key(x?.spec_codes) !== key(y?.spec_codes)) problems.push(`boards.${b}: spec_codes changed`);
    if (!!x?.worked_example !== !!y?.worked_example)
      problems.push(`boards.${b}: a worked example was added or removed`);
    else if (
      x?.worked_example &&
      (x.worked_example.exemplar_id !== y?.worked_example?.exemplar_id ||
        x.worked_example.source !== y?.worked_example?.source)
    )
      problems.push(`boards.${b}: the worked example cites a different question`);
    // A course with no extra may gain one stop for content it alone asks for.
    const [extraWas, extraNow] = [(x?.extra ?? []).length, (y?.extra ?? []).length];
    if (extraNow !== extraWas && !(extraWas === 0 && extraNow === 1))
      problems.push(`boards.${b}: an extra stop was added or removed`);
  }
  if (was.sections.length !== now.sections.length) problems.push("a stop was added or removed");

  // Nothing a student had is lost, no interactive is added, and a new picture is accounted for.
  for (const kind of INTERACTIVE) {
    const [a, b] = [was, now].map((n) => count(n, (x) => kindOf(x) === kind));
    if (a !== b)
      problems.push(`${kind}: ${a} before, ${b} now (the pass neither adds nor removes one)`);
  }
  const allowedOut = (audit.match(/^- \[removed\]/gm) ?? []).length;
  const [picsWas, picsNow] = [was, now].map((n) => count(n, isPicture));
  const allowedIn = (audit.match(/^- \[added\]/gm) ?? []).length;
  if (picsNow > picsWas + allowedIn)
    problems.push(
      `pictures: ${picsWas} before, ${picsNow} now (each new one needs an "- [added]" line in the audit)`,
    );
  if (picsNow < picsWas - allowedOut)
    problems.push(
      `pictures: ${picsWas} before, ${picsNow} now (a picture may go only with a "- [removed]" line in the audit)`,
    );
  for (const type of ["quick-check", "worked", "equation"]) {
    const [a, b] = [was, now].map((n) => count(n, (x) => x.type === type));
    if (b < a) problems.push(`${type}: ${a} before, ${b} now`);
  }
  // Two key-word panels may become one, so it is the key words that are counted.
  const [termsWas, termsNow] = [was, now].map((n) =>
    blocksOf(n).reduce((sum, x) => sum + (x.type === "definitions" ? x.items.length : 0), 0),
  );
  if (termsNow < termsWas) problems.push(`key words: ${termsWas} before, ${termsNow} now`);
  if ((now.checks ?? []).length < (was.checks ?? []).length)
    problems.push("a check question was removed");

  // What a student reads.
  const [linesWas, linesNow] = [texts(was), texts(now)];
  const had = new Set(linesWas);
  const fresh = linesNow.filter((l) => !had.has(l));
  const [named, namedWas] = [linesNow, linesWas].map(
    (l) => (l.join("\n").match(NAMES) ?? []).length,
  );
  if (named > namedWas) {
    const which = fresh.filter((l) => NAMES.test(l) || ((NAMES.lastIndex = 0), false));
    NAMES.lastIndex = 0;
    problems.push(`a new line names a board, paper or sitting: "${(which[0] ?? "").slice(0, 70)}"`);
  }
  const model = fresh.find((l) => MODELS.test(l));
  if (model) problems.push(`a new line names an AI model: "${model.slice(0, 70)}"`);
  const share = fresh.length / Math.max(1, linesNow.length);
  const growth = words(linesNow) / Math.max(1, words(linesWas)) - 1;
  if (Math.abs(growth) > MAX_LENGTH_CHANGE)
    problems.push(
      `its length changed by ${(growth * 100).toFixed(0)}%: that is a rewrite, not an audit`,
    );
  if (share > HEAVY)
    notes.push(
      `heavy: ${(share * 100).toFixed(0)}% of its lines changed, so the check reads all of it twice`,
    );

  // The sign-off.
  const signed = audit.match(SIGNED);
  if (signed && signed[2] !== fingerprint(now))
    problems.push("edited after it was signed: check and sign it again");
  else if (signed && now.meta?.checked_at !== signed[1])
    problems.push("its check date is not the date it was signed");
  if (NEED_SIGNED && !signed) problems.push("its changes have not been checked and signed");

  console.log(
    `${problems.length ? "✗" : "✓"} ${id}  ${now.title}  ${fresh.length} of ${linesNow.length} lines changed, length ${growth >= 0 ? "+" : ""}${(growth * 100).toFixed(1)}%${signed ? "" : "  (awaiting its check)"}`,
  );
  for (const n of notes) console.log(`    ! ${n}`);
  for (const p of problems) console.log(`    ✗ ${p}`);
  if (problems.length) bad++;
}

console.log(
  `\n${changedNotes} notes changed, ${unchanged} audited with no change. ${bad ? `${bad} with a violation.` : "Nothing that must stay has moved."}`,
);
if (bad) process.exit(1);

// Always by id: a whole-subject load would also publish over notes this pass never touched.
if (args.includes("--load")) {
  const live = readFileSync(join(ROOT, "scripts/notes/audit/LIVE"), "utf8").trim();
  const toLoad = new Map<string, string[]>();
  for (const f of git("diff", "--name-only", live, "--", "scripts/notes/drafts/").split("\n")) {
    const id = f.split("/").pop()?.slice(0, -5);
    if (!f.endsWith(".json") || !id || HOLD.has(id)) continue;
    const subject = f.split("/").at(-2)!;
    toLoad.set(subject, [...(toLoad.get(subject) ?? []), id]);
  }
  console.log(
    `\nTo load every note that is no longer what is live (a preview first, then the same line with --write).\nBase of the pass: ${BASE.slice(0, 8)}; live as of: ${live.slice(0, 8)}.`,
  );
  for (const [subject, list] of toLoad)
    console.log(`  bun run scripts/notes/load-notes.ts ${subject} --ids ${list.join(",")}`);
}
