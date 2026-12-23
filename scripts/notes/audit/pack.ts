/**
 * Source packs for the re-read, built through the Supabase connector instead of
 * the service-role key (scripts/notes/build-sources.ts needs the key).
 *
 *   bun scripts/notes/audit/pack.ts sql <id,id>       the read-only query to run with the connector
 *   bun scripts/notes/audit/pack.ts save <file> <id,id>   the saved answer, written out as packs
 *
 * A batch's answer is large, so the connector's result is saved to a file and
 * its path is shown: give that path to `save`. For each note it writes, in
 * scripts/notes/.sources/ (gitignored: exam-board questions stay out of the
 * repository):
 *   <id>.json        every approved question, by course
 *   <id>.road.json   the same with up to eight a course: the ones the note
 *                    cites first, then the ones worth most marks
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { layerOf, loadConceptMap, type Concept } from "../conceptMap";
import { noteNow, ROOT, SUBJECTS } from "./audit-note";

type Question = {
  id: string;
  board: string;
  year: string;
  series: string;
  paper: string;
  tier: string | null;
  question_label: string;
  marks: number;
  command_word: string | null;
  needs_image: boolean;
  shared_context: string | null;
  prompt: string;
  mark_scheme: string;
};
type Answer = {
  points: { id: string; title: string; description: string }[] | null;
  links: { e: string; s: string }[] | null;
  questions: Question[] | null;
};
const PER_COURSE = 8;

const usage = "Usage: pack.ts sql <id,id> | save <file> <id,id>";
const [command, ...rest] = process.argv.slice(2);
const ids = (command === "save" ? rest[1] : rest[0])?.split(",").filter(Boolean) ?? [];
if (!ids.length || ids.some((id) => !/^[ai]?(bio|chem|phys)-\d+$/.test(id))) throw new Error(usage);

const concepts = new Map<string, Concept>(
  SUBJECTS.flatMap((s) => loadConceptMap(s).concepts).map((c) => [c.id, c]),
);
const pointsOf = (id: string) => {
  const c = concepts.get(id);
  if (!c) throw new Error(`no concept called ${id}`);
  return c.spec_points;
};

if (command === "sql") {
  const list = ids.map((id) => `'${id}'`).join(",");
  console.log(`with n as (select concept_id as note, spec_point_id as sp from note_concept_spec_points where concept_id in (${list})),
l as (select n.note, x.exemplar_id as e, x.spec_point_id as s from n join exam_exemplar_spec_points x on x.spec_point_id = n.sp),
q as (select distinct l.note, e.id, e.board, e.year, e.series, e.paper, e.tier, e.question_label, e.marks, e.command_word, e.needs_image, e.shared_context, e.prompt, e.mark_scheme from l join exam_exemplars e on e.id = l.e where e.approved_at is not null and e.mark_scheme is not null and coalesce(cardinality(e.flags), 0) = 0)
select json_object_agg(i.note, json_build_object(
  'points', (select json_agg(json_build_object('id', p.id, 'title', p.title, 'description', p.description)) from spec_points p join n on n.sp = p.id where n.note = i.note),
  'links', (select json_agg(json_build_object('e', l.e, 's', l.s)) from l where l.note = i.note),
  'questions', (select json_agg(to_jsonb(q) - 'note') from q where q.note = i.note))) as packs
from (select distinct note from n) i`);
} else if (command === "save") {
  // The connector wraps its rows in a sentence and a pair of tags.
  const raw = readFileSync(rest[0], "utf8");
  const text = (
    JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as { result: string }
  ).result;
  const packs = (
    JSON.parse(text.slice(text.indexOf("[{"), text.lastIndexOf("}]") + 2)) as {
      packs: Record<string, Answer>;
    }[]
  )[0].packs;
  const out = join(ROOT, "scripts/notes/.sources");
  mkdirSync(out, { recursive: true });
  for (const id of ids) {
    const got = packs[id];
    if (!got) throw new Error(`${id} is not in that file`);
    const cited = new Set(
      Object.values(noteNow(id).boards ?? {}).map((l) => l?.worked_example?.exemplar_id),
    );
    const boards: Record<string, { spec_points: unknown[]; questions: unknown[] }> = {};
    const courseOf = new Map(pointsOf(id).map((r) => [r.id, layerOf(r.board)]));
    for (const r of pointsOf(id)) {
      const p = got.points?.find((x) => x.id === r.id);
      if (!p) throw new Error(`${id}: spec point ${r.code} is missing from the answer`);
      (boards[layerOf(r.board)] ??= { spec_points: [], questions: [] }).spec_points.push({
        ...{ id: r.id, code: r.code, course: r.board, primary: r.primary },
        ...{ title: p.title, description: p.description },
      });
    }
    // The map says what a note covers; a point only the database links to it is left out, and said so.
    const links = (got.links ?? []).filter((l) => courseOf.has(l.s));
    for (const p of got.points ?? [])
      if (!courseOf.has(p.id)) console.log(`${id}: left out "${p.title}", which the map lacks`);
    const byMarks = [...(got.questions ?? [])].sort((a, b) => b.marks - a.marks);
    for (const q of byMarks) {
      // A question belongs to the course of the spec point it is tagged to, not to its own board.
      const courses = new Set(links.filter((l) => l.e === q.id).map((l) => courseOf.get(l.s)!));
      for (const b of courses)
        boards[b].questions.push({
          exemplar_id: q.id,
          ...(cited.has(q.id) ? { cited_by_note: true } : {}),
          source: `${q.board.toUpperCase()} ${q.series} ${q.year}, Paper ${q.paper}${q.tier ? ` (${q.tier})` : ""}, Q${q.question_label}`,
          marks: q.marks,
          command_word: q.command_word,
          needs_image: q.needs_image,
          context: q.shared_context,
          question: q.prompt,
          mark_scheme: q.mark_scheme,
        });
    }
    const concept = { ...concepts.get(id), spec_points: undefined };
    const write = (name: string, b: typeof boards) =>
      writeFileSync(join(out, name), JSON.stringify({ concept, boards: b }, null, 2));
    write(`${id}.json`, boards);
    const few = Object.fromEntries(
      Object.entries(boards).map(([b, s]) => {
        const first = (q: unknown) => ((q as { cited_by_note?: boolean }).cited_by_note ? 0 : 1);
        const questions = [...s.questions].sort((x, y) => first(x) - first(y)).slice(0, PER_COURSE);
        return [b, { ...s, questions }];
      }),
    );
    write(`${id}.road.json`, few);
    console.log(
      `${id}: ${Object.entries(boards)
        .map(([b, s]) => `${b} ${s.questions.length}q`)
        .join(", ")}`,
    );
  }
} else throw new Error(usage);
