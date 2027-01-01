create policy "Public can discover opted-in Paver profiles"
  on public.paver_profiles for select to anon
  using (is_discoverable = true);

grant select (user_id, display_name, headline, bio, city, state_region, country, interests, skills, service_categories, profile_photo_path, availability, is_discoverable)
  on public.paver_profiles to anon;

grant select (id, public_name, description, industry, city, region, country, visibility, verification_status)
  on public.organization_profiles to anon, authenticated;