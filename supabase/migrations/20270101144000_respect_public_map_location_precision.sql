create or replace view public.world_map_public
with (security_invoker = true)
as
select
  w.id,
  w.subject_type,
  w.category,
  w.title,
  w.description,
  w.display_name,
  w.organization_name,
  w.city,
  w.region,
  w.country,
  case when w.location_precision = 'city' then w.map_latitude else null::double precision end as map_latitude,
  case when w.location_precision = 'city' then w.map_longitude else null::double precision end as map_longitude,
  w.location_precision,
  w.activity_year,
  w.created_at
from public.world_footprints w
where w.visibility = 'public' and w.map_visible = true
union all
select
  o.id,
  'organization'::text as subject_type,
  'corporation'::text as category,
  o.public_name as title,
  o.description,
  null::text as display_name,
  o.public_name as organization_name,
  o.city,
  o.region,
  o.country,
  case when o.location_precision = 'city' then o.map_latitude else null::double precision end as map_latitude,
  case when o.location_precision = 'city' then o.map_longitude else null::double precision end as map_longitude,
  o.location_precision,
  extract(year from o.created_at)::integer as activity_year,
  o.created_at
from public.organization_profiles o
where o.visibility = 'public'
  and o.verification_status = 'verified'
  and o.map_visible = true
  and o.map_latitude is not null
  and o.map_longitude is not null;