drop policy if exists "public can view paver profile photos" on storage.objects;
create policy "Owners can view their own Paver profile photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'paver-profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Public can view discoverable Paver profile photos"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'paver-profile-photos'
    and exists (
      select 1 from public.paver_profiles p
      where p.user_id::text = (storage.foldername(name))[1]
        and p.is_discoverable = true
    )
  );
update storage.buckets set public = false where id = 'paver-profile-photos';