drop function if exists public.get_my_organization_profiles();
create function public.get_my_organization_profiles()
returns table (
  id uuid,public_name text,description text,industry text,website_url text,logo_url text,
  city text,region text,country text,visibility text,map_visible boolean,
  verification_status text,created_at timestamptz,review_reason text
)
language plpgsql stable security definer set search_path = ''
as $function$
begin
  if auth.uid() is null then raise exception 'Sign in to view your organization applications'; end if;
  return query
  select o.id,o.public_name,o.description,o.industry,o.website_url,o.logo_url,
         o.city,o.region,o.country,o.visibility,o.map_visible,o.verification_status,o.created_at,
         case when o.verification_status='rejected' then a.reason else null::text end
  from public.organization_profiles o
  left join lateral (
    select ma.reason from public.moderation_audit ma
    where ma.item_type='organization' and ma.item_id=o.id
    order by ma.created_at desc limit 1
  ) a on true
  where o.owner_id=auth.uid()
  order by o.created_at desc;
end;
$function$;
revoke all on function public.get_my_organization_profiles() from public,anon;
grant execute on function public.get_my_organization_profiles() to authenticated;