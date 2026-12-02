/** S-1: a student with a plan that has not ended can no longer swap subjects
 * through save_student_enrolments. Before the migration a student paying for
 * one subject swaps it for another; after it they cannot, while onboarding, a
 * lapsed student, a board change, an active plan adding up to its cap and a
 * first save all still work. The rollback puts back production's live body
 * exactly. No production data is read or written.
 *
 *   PGLITE_MODULE=/path/to/@electric-sql/pglite/dist/index.js bun scripts/test-enrolments-locked-while-plan-runs-db.ts
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const { PGlite } = await import(process.env.PGLITE_MODULE ?? "@electric-sql/pglite");

const name = "20261202151414_enrolments_locked_while_plan_runs";
const up = await readFile(new URL(`../supabase/migrations/${name}.sql`, import.meta.url), "utf8");
const down = await readFile(
  new URL(`../supabase/rollbacks/${name}.down.sql`, import.meta.url),
  "utf8",
);
const LIVE_MD5 = "6f4725171d982c4bd921f8da305dee87";

const db = new PGlite();
const uuid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;

// The tables and helpers the function reads, as production defines them.
// private.my_paid_subject_cap() is 20260820130000's body.
await db.exec(`
create role authenticated; create role anon; create role service_role bypassrls;
create schema auth; create schema private;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create type public.subject as enum ('biology','chemistry','physics');
create type public.board as enum ('edexcel','aqa','ocr','cambridge','oxford_aqa');
create table public.profiles(id uuid primary key references auth.users on delete cascade,
  enrolled_courses text[]);
create table public.student_enrolments(
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  subject public.subject not null,
  board public.board not null,
  unique (student_id, subject));
create table public.subscriptions(
  id uuid primary key default gen_random_uuid(),
  user_id uuid, student_id uuid, status text not null, plan text,
  current_period_end timestamptz);

create or replace function private.my_paid_subject_cap()
returns int
language sql
stable
security definer
set search_path to 'public', 'private'
as $$
  select max(
    case
      when split_part(s.plan, '_', 2) ~ '^[0-9]+$' then split_part(s.plan, '_', 2)::int
      else null
    end
  )
  from public.subscriptions s
  where s.student_id = (select auth.uid())
    and s.status in ('active', 'trialing')
    and (s.current_period_end is null or s.current_period_end > now());
$$;
revoke all on function private.my_paid_subject_cap() from public, anon;
grant execute on function private.my_paid_subject_cap() to authenticated;
grant usage on schema public, auth, private to anon, authenticated, service_role;
`);

// ── Helpers ──────────────────────────────────────────────────────────────
const asOwner = async () => {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub','',false)");
};
const md5 = async () => {
  await asOwner();
  return (
    await db.query<{ m: string }>(
      "select md5(prosrc) as m from pg_proc where oid = 'public.save_student_enrolments(jsonb)'::regprocedure",
    )
  ).rows[0].m;
};
/** A student with these enrolments and (optionally) one subscription row. */
let next = 1;
const student = async (subjects: string[], status?: string, plan = "weekly_1") => {
  await asOwner();
  const id = uuid(next++);
  await db.query("insert into auth.users values ($1)", [id]);
  await db.query("insert into public.profiles values ($1, $2)", [id, subjects]);
  for (const s of subjects) {
    await db.query(
      "insert into public.student_enrolments(student_id, subject, board) values ($1, $2, 'aqa')",
      [id, s],
    );
  }
  if (status) {
    await db.query(
      "insert into public.subscriptions(user_id, student_id, status, plan, current_period_end) values ($1, $1, $2, $3, now() + interval '20 days')",
      [id, status, plan],
    );
  }
  return id;
};
/** save_student_enrolments as the student; each subject is "subject" or "subject/board". */
const save = async (id: string, picks: string[]) => {
  await asOwner();
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  await db.exec("set role authenticated");
  try {
    await db.query("select public.save_student_enrolments($1::jsonb)", [
      JSON.stringify(
        picks.map((p) => {
          const [subject, board = "aqa"] = p.split("/");
          return { subject, board };
        }),
      ),
    ]);
  } finally {
    await asOwner();
  }
};
/** The student's rows as "subject/board", and their enrolled_courses. */
const state = async (id: string) => {
  await asOwner();
  const rows = (
    await db.query<{ r: string }>(
      "select subject::text || '/' || board::text as r from public.student_enrolments where student_id = $1 order by subject",
      [id],
    )
  ).rows.map((r) => r.r);
  const courses = (
    await db.query<{ e: string[] }>(
      "select enrolled_courses as e from public.profiles where id = $1",
      [id],
    )
  ).rows[0].e;
  return { rows, courses: [...courses].sort() };
};
const LOCKED = /Your plan is running, so your subjects are changed from the billing page\./;
// A plan on hold can't change subjects on the billing page either, so it is told to wait.
const ON_HOLD = /Your plan is on hold, so your subjects can't change until it is running again\./;
const refused = async (id: string, picks: string[], what: string, message = LOCKED) => {
  const before = await state(id);
  let error: unknown = null;
  try {
    await save(id, picks);
  } catch (e) {
    error = e;
  }
  assert.ok(error, `${what}: it was allowed`);
  assert.match((error as Error).message, message, what);
  assert.equal((error as { code?: string }).code, "23514", `${what}: check_violation`);
  assert.deepEqual(await state(id), before, `${what}: nothing changed`);
};
const allowed = async (id: string, picks: string[], rows: string[], what: string) => {
  await save(id, picks);
  const s = await state(id);
  assert.deepEqual(s.rows, rows, `${what}: rows`);
  assert.deepEqual(
    s.courses,
    rows.map((r) => r.split("/")[0]),
    `${what}: enrolled_courses`,
  );
};

// ── Before: production's live body, and the hole ─────────────────────────
await db.exec(down);
assert.equal(await md5(), LIVE_MD5, "the rollback is not production's live body");
{
  const s = await student(["biology"], "active");
  await allowed(s, ["chemistry"], ["chemistry/aqa"], "before: a 1-subject plan swaps");
  await allowed(s, ["biology"], ["biology/aqa"], "before: and swaps back");
}

// ── After ────────────────────────────────────────────────────────────────
const checks = async (when: string) => {
  // No plan: onboarding picks anything.
  {
    const s = await student(["biology"]);
    await allowed(s, ["chemistry"], ["chemistry/aqa"], `${when}: no plan, swap`);
    await allowed(s, [], [], `${when}: no plan, clear`);
  }
  // An ended plan: a lapsed student picks again.
  {
    const s = await student(["biology"], "canceled");
    await allowed(
      s,
      ["chemistry", "physics"],
      ["chemistry/aqa", "physics/aqa"],
      `${when}: canceled, swap`,
    );
  }
  for (const status of ["incomplete", "incomplete_expired"]) {
    const s = await student(["biology"], status);
    await allowed(s, ["physics"], ["physics/aqa"], `${when}: ${status}, swap`);
  }
  // An active 1-subject plan.
  {
    const s = await student(["biology"], "active");
    await refused(s, ["chemistry"], `${when}: active, swap`);
    await refused(s, [], `${when}: active, wipe`);
    await refused(
      s,
      ["biology", "chemistry"],
      `${when}: active, over the cap`,
      /Your plan covers 1 subject/,
    );
    await allowed(s, ["biology"], ["biology/aqa"], `${when}: active, same set`);
    await allowed(s, ["biology/ocr"], ["biology/ocr"], `${when}: active, board change`);
  }
  // An active 3-subject plan with two enrolled.
  {
    const s = await student(["biology", "chemistry"], "active", "weekly_3");
    await allowed(
      s,
      ["biology", "chemistry", "physics"],
      ["biology/aqa", "chemistry/aqa", "physics/aqa"],
      `${when}: active 3, add the third`,
    );
    await refused(s, ["biology", "physics"], `${when}: active 3, drop one`);
  }
  {
    const s = await student(["biology"], "active", "weekly_3");
    await refused(s, ["chemistry", "physics"], `${when}: active 3, swap while adding`);
  }
  // Paused, past_due and unpaid: no cap, so nothing in or out.
  for (const status of ["paused", "past_due", "unpaid"]) {
    const s = await student(["biology", "chemistry"], status);
    await refused(s, ["biology", "chemistry", "physics"], `${when}: ${status}, add`, ON_HOLD);
    await refused(s, ["biology"], `${when}: ${status}, drop`, ON_HOLD);
    await refused(s, ["biology", "physics"], `${when}: ${status}, swap`, ON_HOLD);
    await allowed(
      s,
      ["biology", "chemistry"],
      ["biology/aqa", "chemistry/aqa"],
      `${when}: ${status}, same set`,
    );
    await allowed(
      s,
      ["biology/ocr", "chemistry"],
      ["biology/ocr", "chemistry/aqa"],
      `${when}: ${status}, board`,
    );
  }
  // A trialing row with nothing enrolled yet: the first save goes through.
  {
    const s = await student([], "trialing", "weekly_2");
    await allowed(
      s,
      ["biology", "chemistry"],
      ["biology/aqa", "chemistry/aqa"],
      `${when}: trialing, first save`,
    );
    await refused(s, ["biology", "physics"], `${when}: trialing, then swap`);
  }
  // A paused plan beside an active one is capped, not frozen.
  {
    const s = await student(["biology"], "active", "weekly_2");
    await asOwner();
    await db.query(
      "insert into public.subscriptions(student_id, status, plan) values ($1, 'paused', 'weekly_1')",
      [s],
    );
    await allowed(
      s,
      ["biology", "physics"],
      ["biology/aqa", "physics/aqa"],
      `${when}: active + paused, add`,
    );
  }
};

await asOwner();
await db.exec(up);
const newMd5 = await md5();
assert.notEqual(newMd5, LIVE_MD5);
await checks("after");

// Twice is the same as once.
await db.exec(up);
assert.equal(await md5(), newMd5, "second run");
await checks("second run");

// Grants: signed-in users only.
for (const [role, can] of [
  ["authenticated", true],
  ["anon", false],
] as const) {
  const r = await db.query<{ t: boolean }>(
    "select has_function_privilege($1, 'public.save_student_enrolments(jsonb)', 'execute') as t",
    [role],
  );
  assert.equal(r.rows[0].t, can, `${role} execute`);
}

// ── The rollback is production's live body ───────────────────────────────
await db.exec(down);
assert.equal(await md5(), LIVE_MD5, "rollback: live body");
{
  const s = await student(["biology"], "active");
  await allowed(s, ["chemistry"], ["chemistry/aqa"], "rollback: swap allowed again");
}

await db.close();
console.log(`new save_student_enrolments md5(prosrc): ${newMd5}`);
console.log("enrolments locked while plan runs: all checks passed");
