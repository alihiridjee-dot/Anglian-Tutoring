-- A student's parent invite is emailed now, so it can go to an address with no
-- account yet.
--
-- Until now invite_parent_by_email wrote an invite only when the address
-- already had a parent account, and nothing was emailed: the student was told
-- "Invitation sent" and the parent heard nothing until they next signed in.
-- The invite-parent edge function now calls this as the student and emails
-- the parent what it returns.
--
-- A parent with no account gets a sign-up link with no code in it. The invite
-- is addressed to a mailbox, and respond_to_parent_invite already lets only a
-- session signed in with that address answer it, so a sign-up has to verify
-- the address first.
--
-- emailed_at is the resend cooldown: one email per invite an hour, claimed in
-- the same upsert, so two quick presses send one email. The edge function
-- clears it when the send fails, so the next press tries again.

alter table public.parent_link_invites add column if not exists emailed_at timestamptz;

comment on column public.parent_link_invites.emailed_at is
  'When the invite-parent function last claimed an email for this invite. Null: never emailed, or the last send failed.';

create or replace function public.invite_parent_by_email(_email text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_student uuid := auth.uid();
  v_email text := lower(btrim(coalesce(_email, '')));
  v_parent uuid;
  v_parent_role public.profile_role;
  v_invite_id uuid;
  v_new_invite boolean;
  v_email_due boolean;
  v_student_name text;
begin
  if v_student is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  if length(v_email) > 320 or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'That does not look like a valid email address' using errcode = '22023';
  end if;

  if v_email = lower(coalesce(auth.jwt() ->> 'email', '')) then
    raise exception 'You cannot invite yourself' using errcode = '22023';
  end if;

  -- Gate on the role in the data, as link_child_by_code does.
  if not exists (
    select 1 from public.profiles p
    where p.id = v_student and p.role = 'student'::public.profile_role
  ) then
    return jsonb_build_object('status', 'not_a_student');
  end if;

  if not public.claim_ai_request('invite_parent_by_email', 10, interval '1 hour') then
    return jsonb_build_object('status', 'rate_limited');
  end if;

  select u.id into v_parent from auth.users u where lower(u.email) = v_email;

  -- An address with an account has to be a parent's, and not one linked
  -- already. An address with none is invited all the same: the email asks
  -- them to sign up with it, and the invite is waiting when they do.
  if v_parent is not null then
    select p.role into v_parent_role from public.profiles p where p.id = v_parent;
    if v_parent_role is distinct from 'parent'::public.profile_role then
      return jsonb_build_object('status', 'not_a_parent');
    end if;

    if exists (
      select 1 from public.parent_student_links l
      where l.parent_id = v_parent and l.student_id = v_student
    ) then
      return jsonb_build_object('status', 'already_linked');
    end if;
  end if;

  -- Re-inviting refreshes the existing pending row's clock rather than
  -- stacking duplicates. xmax = 0 only on a freshly inserted row. The email is
  -- claimed here too, under the row lock, so a burst of presses claims once:
  -- emailed_at = now() only when this statement set it.
  insert into public.parent_link_invites (student_id, parent_email, emailed_at)
  values (v_student, v_email, now())
  on conflict (student_id, parent_email) where status = 'pending'
  do update set
    expires_at = now() + interval '14 days',
    created_at = now(),
    emailed_at = case
      when public.parent_link_invites.emailed_at is null
        or public.parent_link_invites.emailed_at < now() - interval '1 hour'
      then now()
      else public.parent_link_invites.emailed_at
    end
  returning id, (xmax = 0), (emailed_at = now())
    into v_invite_id, v_new_invite, v_email_due;

  select coalesce(nullif(btrim(p.display_name), ''), 'A student')
    into v_student_name
  from public.profiles p where p.id = v_student;

  -- A parent with an account hears about an invite once in the app, not on
  -- every resend.
  if v_new_invite and v_parent is not null then
    insert into public.notifications (user_id, type, title, body, link)
    values (
      v_parent, 'parent_invite', 'Parent access request',
      v_student_name || ' has invited you to follow their progress.', '/parents'
    );
  end if;

  return jsonb_build_object(
    'status', 'invited',
    'invite_id', v_invite_id,
    'has_account', v_parent is not null,
    'email_due', v_email_due,
    'student_name', v_student_name
  );
end;
$function$;
