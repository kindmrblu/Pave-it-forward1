create or replace function public.get_pending_moderation_items()
returns table (
  item_type text,
  id uuid,
  title text,
  description text,
  category text,
  price numeric,
  created_at timestamptz,
  submitter_id uuid,
  display_name text
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Administrator access required';
  end if;

  return query
  select
    'listing'::text, l.id, l.title, l.description, l.category, l.price,
    l.created_at, l.created_by, p.display_name
  from public.listings l
  left join public.paver_profiles p on p.user_id = l.created_by
  where l.status = 'pending'
  union all
  select
    'deed'::text, d.id, 'Community deed submission'::text, d.story,
    d.category, null::numeric, d.created_at, null::uuid, d.display_name
  from public.deeds d
  where d.status = 'pending'
  order by created_at asc;
end;
$function$;

create or replace function public.review_pending_moderation_item(
  p_item_type text,
  p_item_id uuid,
  p_decision text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Administrator access required';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected';
  end if;

  if p_item_type = 'listing' then
    update public.listings
       set status = p_decision
     where id = p_item_id and status = 'pending';
  elsif p_item_type = 'deed' then
    update public.deeds
       set status = p_decision
     where id = p_item_id and status = 'pending';
  else
    raise exception 'Unsupported moderation item type';
  end if;

  if not found then
    raise exception 'Pending item not found or already reviewed';
  end if;
end;
$function$;

revoke all on function public.get_pending_moderation_items() from public, anon;
revoke all on function public.review_pending_moderation_item(text, uuid, text) from public, anon;
grant execute on function public.get_pending_moderation_items() to authenticated;
grant execute on function public.review_pending_moderation_item(text, uuid, text) to authenticated;