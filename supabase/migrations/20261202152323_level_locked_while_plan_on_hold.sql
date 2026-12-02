-- A student's level stays put while their plan is on hold, not only while it
-- runs.
--
-- Gemini audit 1 Dec, finding S-2. private.keep_level_while_plan_live()
-- (20261120000319_level_set_by_plan) refuses a student's own change of
-- profiles.level only while a plan is active or trialing. A student could
-- pause a GCSE-priced plan (stripe-checkout, action "pause", writes
-- subscriptions.status = 'paused'), set their level to A-level while it was
-- paused, then resume and keep the GCSE price.
--
-- The lock now covers every status stripe-webhook keeps as a plan that has not
-- ended (KEEPABLE_STATUSES): active, trialing, paused, past_due and unpaid.
-- canceled, incomplete and incomplete_expired stay free: a student whose plan
-- lapsed or never started may still change their level.
--
-- Only the status list changes. Same signature, definer, search_path,
-- message and errcode; staff, the service role and the database owner still
-- change a level as before. The trigger is not re-created.
--
-- Idempotent.
--
-- Rollback: supabase/rollbacks/20261202152323_level_locked_while_plan_on_hold.down.sql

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
         and s.status in ('active', 'trialing', 'paused', 'past_due', 'unpaid')
     ) then
    raise exception 'Your level is set by your plan. Message your tutor to change it.'
      using errcode = '42501';
  end if;
  return new;
end;
$function$;

revoke all on function private.keep_level_while_plan_live() from public, anon, authenticated;
