alter table public.paver_invitations drop constraint if exists paver_invitations_email_format;
alter table public.paver_invitations add constraint paver_invitations_email_format
  check (email = lower(btrim(email)) and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$');

create or replace function public.create_paver_invitation(p_email text)
returns table (id uuid, email text, created_at timestamptz, expires_at timestamptz)
language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role', '') <> 'admin' then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if v_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'Enter a valid email address' using errcode = '22023'; end if;
  update public.paver_invitations i set revoked_at = now() where lower(i.email) = v_email and i.accepted_at is null and i.revoked_at is null;
  return query insert into public.paver_invitations as i (email, created_by) values (v_email, auth.uid()) returning i.id, i.email, i.created_at, i.expires_at;
end;
$$;
