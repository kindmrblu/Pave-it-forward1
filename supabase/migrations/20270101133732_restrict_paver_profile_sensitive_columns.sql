revoke select on public.paver_profiles from anon, authenticated;
revoke select (stripe_account_id, stripe_test_account_id, stripe_onboarding_completed_at)
  on public.paver_profiles from anon, authenticated;

grant select (
  user_id, display_name, country, region, bio, interests, is_discoverable,
  created_at, updated_at, headline, skills, service_categories,
  profile_photo_path, city, state_region, availability, updated_profile_at,
  stripe_charges_enabled, stripe_payouts_enabled
) on public.paver_profiles to authenticated;

grant select (
  user_id, display_name, headline, bio, city, state_region, country,
  interests, skills, service_categories, profile_photo_path, availability,
  is_discoverable
) on public.paver_profiles to anon;