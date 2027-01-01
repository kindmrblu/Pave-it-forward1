revoke insert,update on public.paver_profiles from authenticated;
grant insert (
  user_id,display_name,country,region,bio,interests,is_discoverable,
  headline,skills,service_categories,profile_photo_path,city,state_region,
  availability,updated_profile_at
) on public.paver_profiles to authenticated;
grant update (
  user_id,display_name,country,region,bio,interests,is_discoverable,
  headline,skills,service_categories,profile_photo_path,city,state_region,
  availability,updated_profile_at
) on public.paver_profiles to authenticated;