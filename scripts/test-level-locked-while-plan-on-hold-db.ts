/** Isolated PostgreSQL checks for 20261202152323_level_locked_while_plan_on_hold.sql
 * (Gemini audit 1 Dec, finding S-2): a student whose plan is paused, past due
 * or unpaid cannot change their own level either, and everyone the rule does
 * not name still can. No production data is read or written.
 *
 *   PGLITE_MODULE=/path/to/@electric-sql/pglite/dist/index.js bun scripts/test-level-locked-while-plan-on-hold-db.ts
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const { PGlite } = await import(process.env.PGLITE_MODULE ?? "@electric-sql/pglite");
const db = new PGlite();

const uuid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const REFUSAL = "Your level is set by your plan. Message your tutor to change it.";
const LIVE_MD5 = "7fb2827a95524fb46e2a462ed3b556cc";

// The same slice of production as scripts/test-level-set-by-plan-db.ts.
await db.exec(`
create role authenticated; create role anon; create role service_role;
create schema auth; create schema private;
create function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
create type public.level as enum ('gcse', 'alevel');
create type public.profile_role as enum ('student', 'tutor', 'parent');
create table public.profiles(
  id uuid primary key, role public.profile_role not null default 'student',
  level public.level, exam_year int, display_name text);
create table public.user_roles(user_id uuid, role text);
create table public.subscriptions(
  id serial primary key, user_id uuid, student_id uuid, status text, plan text);
grant select on public.profiles to authenticated;
grant update (level, exam_year, display_name) on public.profiles to authenticated;
grant all on public.profiles to service_role;
create function private.is_staff(_user_id uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (
           select 1 from public.user_roles r
           where r.user_id = _user_id and r.role in ('tutor', 'admin')
         )
      or exists (
           select 1 from public.profiles p
           where p.id = _user_id and p.role = 'tutor'
         );
$$;
`);

const read = (name: string) => readFile(new URL(`../supabase/${name}`, import.meta.url), "utf8");
const before = await read("migrations/20261120000319_level_set_by_plan.sql");
const migration = await read("migrations/20261202152323_level_locked_while_plan_on_hold.sql");
const rollback = await read("rollbacks/20261202152323_level_locked_while_plan_on_hold.down.sql");

const bodyMd5 = async () =>
  (
    await db.query<{ md5: string }>(
      "select md5(prosrc) as md5 from pg_proc where proname = 'keep_level_while_plan_live'",
    )
  ).rows[0].md5;
const shape = async () =>
  (
    await db.query<{ secdef: boolean; config: string[] | null; anyone: boolean }>(
      `select p.prosecdef as secdef, p.proconfig as config,
              has_function_privilege('authenticated', p.oid, 'execute') as anyone
         from pg_proc p where p.proname = 'keep_level_while_plan_live'`,
    )
  ).rows[0];

// Production today: the 20 Nov migration.
await db.exec(before);
assert.equal(await bodyMd5(), LIVE_MD5, "the 20 Nov body matches the live md5");

await db.exec(migration);
await db.exec(migration); // idempotent
const newMd5 = await bodyMd5();
console.log(`new prosrc md5: ${newMd5}`);
assert.notEqual(newMd5, LIVE_MD5, "the body changed");
assert.deepEqual(
  await shape(),
  { secdef: true, config: ['search_path=""'], anyone: false },
  "still a definer, empty search_path, not executable by authenticated",
);

const STATUSES = {
  active: uuid(1),
  trialing: uuid(2),
  paused: uuid(3),
  past_due: uuid(4),
  unpaid: uuid(5),
  canceled: uuid(6),
  incomplete: uuid(7),
  incomplete_expired: uuid(8),
};
const NO_PLAN = uuid(9);
const PARENT_PAYS_PAUSED = uuid(10);
const TUTOR = uuid(20);
const PARENT = uuid(30);

for (const id of [...Object.values(STATUSES), NO_PLAN, PARENT_PAYS_PAUSED])
  await db.query("insert into public.profiles(id, level, exam_year) values ($1, 'gcse', 2027)", [
    id,
  ]);
await db.query("insert into public.profiles(id, role) values ($1, 'tutor')", [TUTOR]);
await db.query("insert into public.profiles(id, role) values ($1, 'parent')", [PARENT]);
await db.query("insert into public.user_roles values ($1, 'tutor')", [TUTOR]);
const subscribe = (student: string, status: string, payer = student) =>
  db.query(
    "insert into public.subscriptions(user_id, student_id, status, plan) values ($1, $2, $3, 'weekly_2')",
    [payer, student, status],
  );
for (const [status, id] of Object.entries(STATUSES)) await subscribe(id, status);
await subscribe(PARENT_PAYS_PAUSED, "paused", PARENT);

/** Run one statement as `role` signed in as `uid` (null = no user), then reset. */
async function as(role: string, uid: string | null, sql: string, params: unknown[] = []) {
  await db.exec(`set role ${role}`);
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid ?? ""]);
  try {
    await db.query(sql, params);
    return null;
  } catch (e) {
    return e as Error & { code?: string };
  } finally {
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub', '', false)");
  }
}
const levelOf = async (id: string) =>
  (await db.query<{ level: string }>("select level from public.profiles where id = $1", [id]))
    .rows[0].level;
const setOwnLevel = (id: string, level: string) =>
  as("authenticated", id, "update public.profiles set level = $1 where id = $2", [level, id]);

// Refused: a plan that has not ended, running or on hold.
for (const [label, id] of [
  ["active plan", STATUSES.active],
  ["trialing plan", STATUSES.trialing],
  ["paused plan", STATUSES.paused],
  ["past-due plan", STATUSES.past_due],
  ["unpaid plan", STATUSES.unpaid],
  ["a paused plan the parent pays for", PARENT_PAYS_PAUSED],
] as const) {
  const err = await setOwnLevel(id, "alevel");
  assert.ok(err, `${label}: refused`);
  assert.equal(err.message, REFUSAL, `${label}: the student is told why`);
  assert.equal(err.code, "42501", `${label}: errcode`);
  assert.equal(await levelOf(id), "gcse", `${label}: level unchanged`);
}

// Let through: a plan that ended or never started, and no plan at all.
for (const [label, id] of [
  ["canceled plan", STATUSES.canceled],
  ["incomplete plan", STATUSES.incomplete],
  ["incomplete_expired plan", STATUSES.incomplete_expired],
  ["no plan", NO_PLAN],
] as const) {
  assert.equal(await setOwnLevel(id, "alevel"), null, `${label}: allowed`);
  assert.equal(await levelOf(id), "alevel", `${label}: level changed`);
}

// Let through: staff, the service role and the database owner.
assert.equal(
  await as("authenticated", TUTOR, "update public.profiles set level = 'alevel' where id = $1", [
    STATUSES.paused,
  ]),
  null,
  "tutor: allowed",
);
assert.equal(await levelOf(STATUSES.paused), "alevel", "tutor: level changed");
assert.equal(
  await as("service_role", null, "update public.profiles set level = 'alevel' where id = $1", [
    STATUSES.past_due,
  ]),
  null,
  "service role: allowed",
);
assert.equal(await levelOf(STATUSES.past_due), "alevel", "service role: level changed");
assert.equal(
  await as("postgres", null, "update public.profiles set level = 'alevel' where id = $1", [
    STATUSES.unpaid,
  ]),
  null,
  "database owner: allowed",
);

// The trigger function cannot be called on its own.
assert.ok(
  await as("authenticated", STATUSES.active, "select private.keep_level_while_plan_live()"),
  "authenticated cannot call the trigger function",
);

// The rollback restores today's body exactly; a paused plan is free again.
await db.exec(rollback);
await db.exec(rollback); // idempotent
assert.equal(await bodyMd5(), LIVE_MD5, "after rollback: the live md5 again");
assert.deepEqual(
  await shape(),
  { secdef: true, config: ['search_path=""'], anyone: false },
  "after rollback: same definer, search_path and privileges",
);
assert.equal(await setOwnLevel(PARENT_PAYS_PAUSED, "alevel"), null, "after rollback: paused free");
assert.ok(await setOwnLevel(STATUSES.active, "alevel"), "after rollback: active still refused");

console.log("level locked while plan on hold: all checks passed");
