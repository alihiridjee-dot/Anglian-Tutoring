-- Rollback for 20261202152323_level_locked_while_plan_on_hold.sql: the level
-- is locked only while a plan is active or trialing again, as
-- 20261120000319_level_set_by_plan left it (prosrc md5
-- 7fb2827a95524fb46e2a462ed3b556cc). The trigger is not touched.

create or replace function private.keep_level_while_plan_live()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.level is distinct from old.level
     and auth.uid() is not null
     and auth.uid() = new.id
     and not private.is_staff(auth.uid())
     and exists (
       select 1 from public.subscriptions s
       where s.student_id = new.id
         and s.status in ('active', 'trialing')
     ) then
    raise exception 'Your level is set by your plan. Message your tutor to change it.'
      using errcode = '42501';
  end if;
  return new;
end;
$function$;

revoke all on function private.keep_level_while_plan_live() from public, anon, authenticated;
