drop policy if exists "users send connection requests" on public.paver_pal_connections;
create policy "users send connection requests"
  on public.paver_pal_connections for insert to authenticated
  with check (
    requester_id = (select auth.uid())
    and recipient_id <> (select auth.uid())
    and status = 'pending'
    and (
      (
        listing_interest_id is null
        and exists (
          select 1 from public.paver_profiles p
          where p.user_id = recipient_id and p.is_discoverable = true
        )
      )
      or
      (
        listing_interest_id is not null
        and exists (
          select 1
          from public.listing_interests i
          join public.listings l on l.id = i.listing_id
          where i.id = listing_interest_id
            and i.status = 'accepted'
            and i.user_id = recipient_id
            and l.created_by = (select auth.uid())
        )
      )
    )
  );