create policy "No direct client access to moderation audit"
  on public.moderation_audit
  for all
  to anon,authenticated
  using (false)
  with check (false);