-- Undo 20261202151414_enrolments_locked_while_plan_runs: save_student_enrolments
-- goes back to counting subjects against the plan without checking which ones
-- (20260820130000's body, md5 6f4725171d982c4bd921f8da305dee87).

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
