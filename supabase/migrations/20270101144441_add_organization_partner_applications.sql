revoke insert, update on public.organization_profiles from authenticated;
grant insert (
  owner_id,public_name,legal_name,description,industry,website_url,logo_url,
  city,region,country,visibility,map_visible,map_latitude,map_longitude,location_precision
) on public.organization_profiles to authenticated;
grant update (
  public_name,legal_name,description,industry,website_url,logo_url,
  city,region,country,visibility,map_visible,map_latitude,map_longitude,location_precision,updated_at
) on public.organization_profiles to authenticated;

create or replace function public.get_my_organization_profiles()
returns table (
  id uuid,public_name text,description text,industry text,website_url text,logo_url text,
  city text,region text,country text,visibility text,map_visible boolean,
  verification_status text,created_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $function$
begin
  if auth.uid() is null then raise exception 'Sign in to view your organization applications'; end if;
  return query
  select o.id,o.public_name,o.description,o.industry,o.website_url,o.logo_url,
         o.city,o.region,o.country,o.visibility,o.map_visible,o.verification_status,o.created_at
  from public.organization_profiles o
  where o.owner_id=auth.uid()
  order by o.created_at desc;
end;
$function$;
revoke all on function public.get_my_organization_profiles() from public,anon;
grant execute on function public.get_my_organization_profiles() to authenticated;

alter table public.moderation_audit drop constraint if exists moderation_audit_item_type_check;
alter table public.moderation_audit add constraint moderation_audit_item_type_check
  check (item_type in ('listing','deed','organization'));

create or replace function public.get_pending_moderation_items()
returns table (
  item_type text,id uuid,title text,description text,category text,price numeric,
  created_at timestamptz,submitter_id uuid,display_name text
)
language plpgsql stable security definer set search_path = ''
as $function$
begin
  if auth.uid() is null or coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  return query
  select 'listing'::text,l.id,l.title,l.description,l.category,l.price,l.created_at,l.created_by,p.display_name
  from public.listings l
  left join public.paver_profiles p on p.user_id=l.created_by
  where l.status='pending'
  union all
  select 'deed'::text,d.id,'Community deed submission'::text,d.story,d.category,null::numeric,d.created_at,null::uuid,d.display_name
  from public.deeds d
  where d.status='pending'
  union all
  select 'organization'::text,o.id,o.public_name,o.description,coalesce(o.industry,'Community partner')::text,
         null::numeric,o.created_at,o.owner_id,o.public_name
  from public.organization_profiles o
  where o.verification_status='pending'
  order by created_at asc;
end;
$function$;
revoke all on function public.get_pending_moderation_items() from public,anon;
grant execute on function public.get_pending_moderation_items() to authenticated;

create or replace function public.review_pending_moderation_item(
  p_item_type text,p_item_id uuid,p_decision text,p_reason text default null
)
returns void
language plpgsql security definer set search_path = ''
as $function$
declare v_reason text := nullif(left(trim(coalesce(p_reason,'')),1000),'');
begin
  if auth.uid() is null or coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if p_decision is null or p_decision not in ('approved','rejected') then
    raise exception 'Decision must be approved or rejected';
  end if;
  if p_decision='rejected' and v_reason is null then
    raise exception 'A reason is required when rejecting a submission';
  end if;
  if p_item_type='listing' then
    update public.listings set status=p_decision where id=p_item_id and status='pending';
  elsif p_item_type='deed' then
    update public.deeds set status=p_decision where id=p_item_id and status='pending';
  elsif p_item_type='organization' then
    update public.organization_profiles
       set verification_status=case when p_decision='approved' then 'verified' else 'rejected' end,
           updated_at=now()
     where id=p_item_id and verification_status='pending';
  else
    raise exception 'Unsupported moderation item type';
  end if;
  if not found then raise exception 'Pending item not found or already reviewed'; end if;
  insert into public.moderation_audit(item_type,item_id,decision,reason,moderator_user_id)
  values(p_item_type,p_item_id,p_decision,v_reason,auth.uid());
end;
$function$;
revoke all on function public.review_pending_moderation_item(text,uuid,text,text) from public,anon;
grant execute on function public.review_pending_moderation_item(text,uuid,text,text) to authenticated;