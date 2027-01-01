create policy "Pavers update their own course progress"
  on public.paver_university_course_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant update on public.paver_university_course_progress to authenticated;