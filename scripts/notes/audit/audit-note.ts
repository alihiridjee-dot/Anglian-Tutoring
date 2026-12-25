/**
 * The audit pass's small tool. A note is edited by hand, one exact replacement
 * at a time, so this only shows, signs and undoes.
 *
 *   bun scripts/notes/audit/audit-note.ts changes <id>    every value that changed since the pass began
 *   bun scripts/notes/audit/audit-note.ts sign <id>       the checker's sign-off: meta.checked_at becomes today
 *   bun scripts/notes/audit/audit-note.ts restore <id>    put the note back as it was when the pass began
 *   bun scripts/notes/audit/audit-note.ts progress        how far the pass has got (--write also saves PROGRESS.md)
 *   bun scripts/notes/audit/audit-note.ts next [n]        the next batch: up to n (8) notes of one course family
 *
 * BASE names the commit the pass began from. HOLD lists the notes the pass
 * leaves alone: their files are not what students see (a rebuild is half done).
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Note } from "../../../src/lib/notes/noteFormat";

const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(HERE, "../../..");
const read = (name: string) => readFileSync(join(HERE, name), "utf8").trim();
export const BASE = read("BASE");
export const HOLD = new Set(read("HOLD").split("\n"));
export const SUBJECTS = ["biology", "chemistry", "physics"];

export const git = (...a: string[]) =>
  execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 1 << 28 });

export const stable = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(stable)
    : v && typeof v === "object"
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, stable((v as Record<string, unknown>)[k])]),
        )
      : v;
export const key = (v: unknown) => JSON.stringify(stable(v));

/** Where a note's file is, from the repository root. */
export function fileOf(id: string): string {
  for (const s of SUBJECTS) {
    const f = `scripts/notes/drafts/${s}/${id}.json`;
    if (existsSync(join(ROOT, f))) return f;
  }
  throw new Error(`no draft called ${id}`);
}
export const auditFileOf = (id: string) =>
  fileOf(id)
    .replace("scripts/notes/drafts/", "scripts/notes/audit/")
    .replace(/\.json$/, ".md");
export const noteNow = (id: string): Note =>
  JSON.parse(readFileSync(join(ROOT, fileOf(id)), "utf8"));
export const noteWas = (id: string, ref = BASE): Note =>
  JSON.parse(git("show", `${ref}:${fileOf(id)}`));
export const auditText = (id: string) => {
  const f = join(ROOT, auditFileOf(id));
  return existsSync(f) ? readFileSync(f, "utf8") : "";
};

/** A note without its check date: what the audit changed, and what a signature covers. */
export function body(note: Note): string {
  const copy: Note = JSON.parse(JSON.stringify(note));
  delete (copy.meta as { checked_at?: string }).checked_at;
  return key(copy);
}
export const fingerprint = (note: Note) =>
  createHash("sha1").update(body(note)).digest("hex").slice(0, 10);
/** The line `sign` leaves at the end of an audit file. */
export const SIGNED = /^Signed (\d{4}-\d{2}-\d{2}) \(([0-9a-f]{10})\)\.?$/m;

/** "sections[2].blocks[4]" as the address the figure tool uses: "s2.b4". */
const address = (path: string) =>
  path
    .replace(/^\.?sections\[(was )?(\d+)\]/, "s$1$2")
    .replace(/^\.?boards\.(\w+)\.extra\[(was )?(\d+)\]/, "$1.e$2$3")
    .replace(/\.blocks\[(was )?(\d+)\]/, ".b$1$2")
    .replace(/^\./, "");
const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const show = (v: unknown) => JSON.stringify(v);

/** Every value that differs, by where it is. Lists are lined up first, so a new item is one line, not a shift. */
export function differences(was: unknown, now: unknown, path = "", out: string[] = []): string[] {
  if (key(was) === key(now)) return out;
  if (Array.isArray(was) && Array.isArray(now)) {
    const a = was.map(key);
    const b = now.map(key);
    const run = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--)
      for (let j = b.length - 1; j >= 0; j--)
        run[i][j] = a[i] === b[j] ? run[i + 1][j + 1] + 1 : Math.max(run[i + 1][j], run[i][j + 1]);
    let gone: number[] = [];
    let come: number[] = [];
    const flush = () => {
      // An item taken out and one put in at the same place is an edit, if they are the same kind of thing.
      while (gone.length && come.length) {
        const x = was[gone[0]];
        const y = now[come[0]];
        if (isObject(x) && isObject(y) && x.type !== y.type) break;
        differences(x, y, `${path}[${come[0]}]`, out);
        gone.shift();
        come.shift();
      }
      for (const i of gone) out.push(`− ${address(`${path}[was ${i}]`)}\n    ${show(was[i])}`);
      for (const j of come) out.push(`+ ${address(`${path}[${j}]`)}\n    ${show(now[j])}`);
      gone = [];
      come = [];
    };
    let i = 0;
    let j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) {
        flush();
        i++;
        j++;
      } else if (j < b.length && (i === a.length || run[i][j + 1] >= run[i + 1][j])) come.push(j++);
      else gone.push(i++);
    }
    flush();
    return out;
  }
  if (isObject(was) && isObject(now)) {
    for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) {
      if (!(k in was)) out.push(`+ ${address(`${path}.${k}`)}\n    ${show(now[k])}`);
      else if (!(k in now)) out.push(`− ${address(`${path}.${k}`)}\n    ${show(was[k])}`);
      else differences(was[k], now[k], `${path}.${k}`, out);
    }
    return out;
  }
  out.push(`~ ${address(path)}\n    was: ${show(was)}\n    now: ${show(now)}`);
  return out;
}

/** The notes the pass covers, by course family ("abio", "phys"…). */
export function eligible(): Map<string, string[]> {
  const families = new Map<string, string[]>();
  for (const s of SUBJECTS)
    for (const f of readdirSync(join(ROOT, "scripts/notes/drafts", s)).sort()) {
      const id = f.slice(0, -5);
      if (!f.endsWith(".json") || HOLD.has(id)) continue;
      const family = id.split("-")[0];
      families.set(family, [...(families.get(family) ?? []), id]);
    }
  return families;
}

/** Where a note stands: not started, audited (awaiting its check), or checked. */
export function stateOf(id: string): "todo" | "audited" | "checked" {
  const text = auditText(id);
  if (!/^## Audit/m.test(text)) return "todo";
  return /^## Check/m.test(text) ? "checked" : "audited";
}

/** Most students first (GCSE and IGCSE, then A-level), so what is read soonest is put right soonest. */
const ORDER = ["chem", "bio", "phys", "iphys", "achem", "abio", "aphys"];

/** The next batch: notes awaiting their check, then those with no exam-style figure, then the rest. */
export function nextBatch(size: number): { family: string; ids: string[]; left: number } {
  const all = eligible();
  const left = [...all.values()].flat().filter((x) => stateOf(x) !== "checked").length;
  const rank = (x: string) =>
    stateOf(x) === "audited" ? 0 : key(noteNow(x)).includes('"kind":"figure"') ? 2 : 1;
  for (const family of ORDER) {
    const todo = (all.get(family) ?? []).filter((x) => stateOf(x) !== "checked");
    if (todo.length)
      return { family, ids: todo.sort((a, b) => rank(a) - rank(b)).slice(0, size), left };
  }
  return { family: "", ids: [], left };
}

if (import.meta.main) {
  const [command, id] = process.argv.slice(2);
  const today = new Date().toISOString().slice(0, 10);
  if (command === "changes") {
    const lines = differences(noteWas(id), noteNow(id));
    console.log(lines.length ? lines.join("\n") : `${id}: nothing has changed`);
  } else if (command === "restore") {
    writeFileSync(join(ROOT, fileOf(id)), git("show", `${BASE}:${fileOf(id)}`));
    console.log(`${id}: back as it was when the pass began`);
  } else if (command === "sign") {
    if (HOLD.has(id)) throw new Error(`${id} is on hold: the pass leaves it alone`);
    const text = auditText(id);
    if (!/^## Check/m.test(text))
      throw new Error(`${id}: its audit file has no "## Check" part yet`);
    const now = noteNow(id);
    const path = join(ROOT, auditFileOf(id));
    const unsigned = text.replace(new RegExp(`\\n*${SIGNED.source}\\n*`, "gm"), "\n").trimEnd();
    if (body(now) === body(noteWas(id))) {
      writeFileSync(path, `${unsigned}\n`);
      console.log(`${id}: nothing in the note changed, so there is nothing to sign or load`);
    } else {
      const file = join(ROOT, fileOf(id));
      const json = readFileSync(file, "utf8");
      const dated = json.replace(/("checked_at":\s*")[^"]*(")/, `$1${today}$2`);
      if (!/"checked_at":\s*"/.test(json)) throw new Error(`${id}: no checked_at to move`);
      writeFileSync(file, dated);
      writeFileSync(path, `${unsigned}\n\nSigned ${today} (${fingerprint(noteNow(id))}).\n`);
      console.log(`${id}: signed ${today}`);
    }
  } else if (command === "next") {
    const { ids, left } = nextBatch(Number(id) || 8);
    if (!ids.length) console.log("Nothing left: every note is checked.");
    else {
      const subject = fileOf(ids[0]).split("/").at(-2);
      console.log(`${subject} ${ids.join(",")}\n${left} notes left, these included.`);
      for (const x of ids)
        console.log(
          `  ${x}  ${noteNow(x).title}${stateOf(x) === "audited" ? "  (audited, awaiting its check)" : ""}${key(noteNow(x)).includes('"kind":"figure"') ? "" : "  (no exam-style figure yet)"}`,
        );
    }
  } else if (command === "progress") {
    const rows: string[] = [];
    const left: string[] = [];
    let all = 0;
    let done = 0;
    let moved = 0;
    for (const [family, ids] of eligible()) {
      const states = ids.map(stateOf);
      const checked = ids.filter((_, i) => states[i] === "checked");
      const changed = checked.filter((x) => body(noteNow(x)) !== body(noteWas(x))).length;
      const audited = states.filter((s) => s === "audited").length;
      all += ids.length;
      done += checked.length;
      moved += changed;
      rows.push(
        `| ${family} | ${ids.length} | ${checked.length} | ${changed} | ${audited} | ${ids.length - checked.length - audited} |`,
      );
      const todo = ids.filter((_, i) => states[i] !== "checked");
      if (todo.length) left.push(`${family}: ${todo.join(",")}`);
    }
    const table = [
      "| Family | Notes | Checked | Changed | Awaiting check | Not started |",
      "| --- | --: | --: | --: | --: | --: |",
      ...rows,
      `| **All** | ${all} | ${done} | ${moved} | | |`,
    ].join("\n");
    console.log(table);
    console.log(`\n${done} of ${all} notes audited and checked; ${moved} changed.`);
    if (process.argv.includes("--left")) console.log(`\nLeft:\n${left.join("\n")}`);
    if (process.argv.includes("--write")) {
      const file = join(HERE, "PROGRESS.md");
      const head = readFileSync(file, "utf8").split("<!-- table -->")[0];
      writeFileSync(
        file,
        `${head}<!-- table -->\n\nAs of ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC:\n\n${table}\n`,
      );
    }
  } else
    throw new Error(
      "Usage: audit-note.ts changes|sign|restore <id>, next [n], or progress [--write] [--left]",
    );
}
