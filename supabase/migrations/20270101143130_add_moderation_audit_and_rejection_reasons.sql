create table if not exists public.moderation_audit (
  id uuid primary key default gen_random_uuid(),
  item_type text not null check (item_type in ('listing','deed')),
  item_id uuid not null,
  decision text not null check (decision in ('approved','rejected')),
  reason text,
  moderator_user_id uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.moderation_audit enable row level security;
revoke all on public.moderation_audit from public, anon, authenticated;
create index if not exists moderation_audit_item_idx on public.moderation_audit(item_type,item_id,created_at desc);

drop function if exists public.review_pending_moderation_item(text,uuid,text);
create or replace function public.review_pending_moderation_item(
  p_item_type text,
  p_item_id uuid,
  p_decision text,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_reason text := nullif(left(trim(coalesce(p_reason, '')), 1000), '');
begin
  if auth.uid() is null or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if p_decision is null or p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected';
  end if;
  if p_decision = 'rejected' and v_reason is null then
    raise exception 'A reason is required when rejecting a submission';
  end if;
  if p_item_type = 'listing' then
    update public.listings set status = p_decision where id = p_item_id and status = 'pending';
  elsif p_item_type = 'deed' then
    update public.deeds set status = p_decision where id = p_item_id and status = 'pending';
  else
    raise exception 'Unsupported moderation item type';
  end if;
  if not found then
    raise exception 'Pending item not found or already reviewed';
  end if;
  insert into public.moderation_audit(item_type,item_id,decision,reason,moderator_user_id)
  values (p_item_type,p_item_id,p_decision,v_reason,auth.uid());
end;
$function$;
revoke all on function public.review_pending_moderation_item(text,uuid,text,text) from public, anon;
grant execute on function public.review_pending_moderation_item(text,uuid,text,text) to authenticated;