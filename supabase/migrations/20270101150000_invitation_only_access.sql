-- Invitation-only access for the first Pave It Forward release.
-- Enable this function under Supabase Auth > Hooks > Before User Created after applying the migration.

create table if not exists public.paver_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  accepted_at timestamptz,
  accepted_user_id uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  constraint paver_invitations_email_format check (email = lower(btrim(email)) and email ~* '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$')
);
create unique index if not exists paver_invitations_one_pending_email on public.paver_invitations (lower(email)) where accepted_at is null and revoked_at is null;
alter table public.paver_invitations enable row level security;
revoke all on public.paver_invitations from public, anon, authenticated;

create or replace function public.create_paver_invitation(p_email text)
returns table (id uuid, email text, created_at timestamptz, expires_at timestamptz)
language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role', '') <> 'admin' then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if v_email !~* '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$' then raise exception 'Enter a valid email address' using errcode = '22023'; end if;
  update public.paver_invitations i set revoked_at = now() where lower(i.email) = v_email and i.accepted_at is null and i.revoked_at is null;
  return query insert into public.paver_invitations as i (email, created_by) values (v_email, auth.uid()) returning i.id, i.email, i.created_at, i.expires_at;
end;
$$;

create or replace function public.list_paver_invitations()
returns table (id uuid, email text, created_at timestamptz, expires_at timestamptz, accepted_at timestamptz, revoked_at timestamptz)
language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role', '') <> 'admin' then raise exception 'Administrator access required' using errcode = '42501'; end if;
  return query select i.id, i.email, i.created_at, i.expires_at, i.accepted_at, i.revoked_at from public.paver_invitations i order by i.created_at desc limit 200;
end;
$$;

create or replace function public.revoke_paver_invitation(p_invitation_id uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_updated integer;
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role', '') <> 'admin' then raise exception 'Administrator access required' using errcode = '42501'; end if;
  update public.paver_invitations set revoked_at = now() where id = p_invitation_id and accepted_at is null and revoked_at is null;
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

create or replace function public.hook_restrict_signup_to_invited_emails(event jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_email text := lower(btrim(coalesce(event->'user'->>'email', ''))); v_invitation_id uuid; v_user_id uuid;
begin
  if v_email = '' then return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'A Pave It Forward invitation is required to create an account.')); end if;
  select i.id into v_invitation_id from public.paver_invitations i where lower(i.email) = v_email and i.accepted_at is null and i.revoked_at is null and i.expires_at > now() order by i.created_at desc limit 1 for update skip locked;
  if v_invitation_id is null then return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'Pave It Forward is invitation-only. Ask an administrator for an invitation.')); end if;
  begin v_user_id := nullif(event->'user'->>'id', '')::uuid; exception when invalid_text_representation then v_user_id := null; end;
  update public.paver_invitations set accepted_at = now(), accepted_user_id = v_user_id where id = v_invitation_id;
  return '{}'::jsonb;
end;
$$;

revoke all on function public.create_paver_invitation(text) from public, anon;
revoke all on function public.list_paver_invitations() from public, anon;
revoke all on function public.revoke_paver_invitation(uuid) from public, anon;
grant execute on function public.create_paver_invitation(text) to authenticated;
grant execute on function public.list_paver_invitations() to authenticated;
grant execute on function public.revoke_paver_invitation(uuid) to authenticated;
revoke all on function public.hook_restrict_signup_to_invited_emails(jsonb) from public, anon, authenticated;
grant execute on function public.hook_restrict_signup_to_invited_emails(jsonb) to supabase_auth_admin;
