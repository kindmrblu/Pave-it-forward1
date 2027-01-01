drop policy if exists "users create own paver profile" on public.paver_profiles;
create policy "users create own paver profile"
  on public.paver_profiles for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      profile_photo_path is null
      or (storage.foldername(profile_photo_path))[1] = (select auth.uid())::text
    )
  );
drop policy if exists "users update own paver profile" on public.paver_profiles;
create policy "users update own paver profile"
  on public.paver_profiles for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (
      profile_photo_path is null
      or (storage.foldername(profile_photo_path))[1] = (select auth.uid())::text
    )
  );