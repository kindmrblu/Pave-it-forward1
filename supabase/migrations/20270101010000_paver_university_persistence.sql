create table if not exists public.paver_university_enrollments (
  user_id uuid primary key references auth.users(id) on delete cascade,
  standards_reviewed_at timestamptz,
  commitment_accepted_at timestamptz,
  enrolled_at timestamptz not null default now(),
  graduated_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.paver_university_course_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_code text not null check (course_code ~ '^[0-9]{2}$'),
  completed_at timestamptz not null default now(),
  unique (user_id, course_code)
);

alter table public.paver_university_enrollments enable row level security;
alter table public.paver_university_course_progress enable row level security;

create policy "Pavers read their own university enrollment"
  on public.paver_university_enrollments for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Pavers create their own university enrollment"
  on public.paver_university_enrollments for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Pavers update their own university enrollment"
  on public.paver_university_enrollments for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Pavers read their own course progress"
  on public.paver_university_course_progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Pavers record their own course progress"
  on public.paver_university_course_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Pavers remove their own course progress"
  on public.paver_university_course_progress for delete to authenticated
  using ((select auth.uid()) = user_id);

create index if not exists paver_university_progress_user_idx
  on public.paver_university_course_progress(user_id, course_code);

revoke all on public.paver_university_enrollments from anon;
revoke all on public.paver_university_course_progress from anon;
grant select, insert, update on public.paver_university_enrollments to authenticated;
grant select, insert, delete on public.paver_university_course_progress to authenticated;