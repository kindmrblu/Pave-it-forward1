create unique index if not exists paver_pal_one_active_connection_per_pair
  on public.paver_pal_connections (
    least(requester_id,recipient_id),
    greatest(requester_id,recipient_id)
  )
  where status in ('pending','accepted','blocked');