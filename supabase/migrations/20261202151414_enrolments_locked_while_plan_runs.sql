-- A student with a plan that has not ended can no longer swap subjects through
-- save_student_enrolments.
--
-- The function only counted subjects against the plan; it never looked at
-- which ones. So a student paying for one subject could call it by hand, swap
-- Biology for Chemistry, then swap again, and read every science for the price
-- of one: content access follows profiles.enrolled_courses, which this rewrites.
-- After paying, subjects change through the billing page (stripe-checkout and
-- apply_enrolment_change), never through here.
--
-- "A plan that has not ended" is a subscriptions row for the student in a
-- status stripe-webhook keeps (KEEPABLE_STATUSES): active, trialing, paused,
-- past_due or unpaid. While one exists:
--   • no subject they are enrolled on now may be dropped (stops a swap and a
--     wipe), and
--   • with no active or trialing row, so no subject cap applies, no new subject
--     may be added (stops a paused student adding one and resuming on it).
-- Still allowed: anything with no plan or an ended one (onboarding, a lapsed
-- student picking again), saving the same subjects (a board change), and an
-- active or trialing plan adding up to the subjects it covers.
--
-- Gemini audit 1 Dec, finding S-1. Body is 20260820130000's plus the two
-- refusals; signature, SECURITY DEFINER, search_path and grants unchanged.

create or replace function public.save_student_enrolments(_subjects jsonb)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  _uid uuid := auth.uid();
  _keep text[];
  _cap int;
  _running boolean;
  _live boolean;
begin
  if _uid is null then
    raise exception 'not signed in';
  end if;
  if jsonb_typeof(coalesce(_subjects, '[]'::jsonb)) <> 'array' then
    raise exception 'subjects must be an array';
  end if;
  if jsonb_array_length(coalesce(_subjects, '[]'::jsonb)) > 20 then
    raise exception 'too many subjects';
  end if;

  select coalesce(array_agg(distinct e->>'subject'), '{}'::text[])
  into _keep
  from jsonb_array_elements(coalesce(_subjects, '[]'::jsonb)) e;

  -- A live plan caps how many subjects may be enrolled. Growing past it goes
  -- through the billing page (which charges the upgrade), never through here.
  _cap := private.my_paid_subject_cap();
  if _cap is not null and cardinality(_keep) > _cap then
    raise exception
      'Your plan covers % subject(s). Add subjects from the billing page to upgrade your plan.', _cap
      using errcode = 'check_violation';
  end if;

  -- A plan that has not ended fixes WHICH subjects, not only how many. Those
  -- change from the billing page; here a student may only keep what they have
  -- (or, on an active or trialing plan, add up to the cap above).
  _running := exists (
    select 1 from subscriptions
    where student_id = _uid
      and status in ('active', 'trialing', 'paused', 'past_due', 'unpaid'));
  -- The billing page changes subjects only on an active or trialing plan, so a
  -- plan on hold (paused, past_due, unpaid) is told to wait, not sent there.
  _live := exists (
    select 1 from subscriptions
    where student_id = _uid
      and status in ('active', 'trialing'));
  if _running and exists (
    select 1 from student_enrolments
    where student_id = _uid
      and subject::text <> all (_keep)) then
    if _live then
      raise exception 'Your plan is running, so your subjects are changed from the billing page.'
        using errcode = 'check_violation';
    end if;
    raise exception 'Your plan is on hold, so your subjects can''t change until it is running again.'
      using errcode = 'check_violation';
  end if;
  if _running
    and not _live
    and exists (
      select 1 from unnest(_keep) k
      where not exists (
        select 1 from student_enrolments
        where student_id = _uid
          and subject::text = k)) then
    raise exception 'Your plan is on hold, so your subjects can''t change until it is running again.'
      using errcode = 'check_violation';
  end if;

  -- Drop de-selected subjects: narrowing from three to one must actually
  -- remove access to the other two, which an upsert alone would not do.
  --
  -- SECURITY DEFINER bypasses RLS, so the `= _uid` on every statement below is
  -- now the only thing holding this to the caller's own rows. _uid comes from
  -- auth.uid(), never from an argument, so there is nothing to pass in.
  delete from student_enrolments
  where student_id = _uid
    and (_keep = '{}'::text[] or subject::text <> all (_keep));

  insert into student_enrolments (student_id, subject, board)
  select _uid, (e->>'subject')::subject, (e->>'board')::board
  from jsonb_array_elements(coalesce(_subjects, '[]'::jsonb)) e
  on conflict (student_id, subject) do update set board = excluded.board;

  -- The denormalised list many reads (and the content RLS) still use. Moving in
  -- the same transaction as the rows above is the whole point of this function.
  update profiles set enrolled_courses = _keep where id = _uid;
end
$function$;

revoke all on function public.save_student_enrolments(jsonb) from public, anon;
grant execute on function public.save_student_enrolments(jsonb) to authenticated;
