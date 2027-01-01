-- Permanent membership and invitations that never expire.
alter table public.paver_invitations alter column expires_at drop not null;
alter table public.paver_invitations alter column expires_at drop default;
update public.paver_invitations set expires_at = null where accepted_at is null and revoked_at is null;

create table if not exists public.paver_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  invitation_id uuid not null unique references public.paver_invitations(id) on delete restrict,
  status text not null default 'active' check (status in ('active')),
  joined_at timestamptz not null default now()
);
alter table public.paver_memberships enable row level security;
revoke all on public.paver_memberships from public, anon, authenticated;

create or replace function public.hook_restrict_signup_to_invited_emails(event jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_email text := lower(btrim(coalesce(event->'user'->>'email', '')));
begin
  if v_email = '' then return jsonb_build_object('error', jsonb_build_object('http_code',403,'message','A Pave It Forward invitation is required to create an account.')); end if;
  if not exists (select 1 from public.paver_invitations i where lower(i.email)=v_email and i.accepted_at is null and i.revoked_at is null) then
    return jsonb_build_object('error', jsonb_build_object('http_code',403,'message','Pave It Forward is invitation-only. Ask an administrator for an invitation.'));
  end if;
  return '{}'::jsonb;
end;
$$;

create or replace function public.record_permanent_paver_membership()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_invitation_id uuid;
begin
  update public.paver_invitations i set accepted_at=coalesce(i.accepted_at,now()), accepted_user_id=new.id
   where lower(i.email)=lower(new.email) and i.accepted_at is null and i.revoked_at is null
  returning i.id into v_invitation_id;
  if v_invitation_id is not null then
    insert into public.paver_memberships(user_id,invitation_id,status) values(new.id,v_invitation_id,'active')
    on conflict(user_id) do nothing;
  end if;
  return new;
end;
$$;
drop trigger if exists record_permanent_paver_membership on auth.users;
create trigger record_permanent_paver_membership after insert on auth.users
for each row execute function public.record_permanent_paver_membership();

create or replace function public.create_paver_invitation(p_email text)
returns table (id uuid, email text, created_at timestamptz, expires_at timestamptz)
language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role', '') <> 'admin' then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if v_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'Enter a valid email address' using errcode = '22023'; end if;
  update public.paver_invitations i set revoked_at=now() where lower(i.email)=v_email and i.accepted_at is null and i.revoked_at is null;
  return query insert into public.paver_invitations as i(email,created_by,expires_at) values(v_email,auth.uid(),null)
  returning i.id,i.email,i.created_at,i.expires_at;
end;
$$;
