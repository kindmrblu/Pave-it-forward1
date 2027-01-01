create table if not exists public.paver_university_assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_code text not null check (course_code ~ '^[0-9]{2}$'),
  attempt_number integer not null check (attempt_number >= 1),
  score integer not null check (score between 0 and 100),
  passed boolean not null,
  submitted_at timestamptz not null default now(),
  unique (user_id, course_code, attempt_number)
);
alter table public.paver_university_assessment_attempts enable row level security;
create policy "Pavers read their own assessment attempts"
  on public.paver_university_assessment_attempts for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on public.paver_university_assessment_attempts from public, anon, authenticated;
grant select on public.paver_university_assessment_attempts to authenticated;

drop policy if exists "Pavers record their own course progress" on public.paver_university_course_progress;
drop policy if exists "Pavers update their own course progress" on public.paver_university_course_progress;
revoke insert, update on public.paver_university_course_progress from authenticated;
grant select, delete on public.paver_university_course_progress to authenticated;

create or replace function public.submit_paver_university_assessment(
  p_course_code text,
  p_answers integer[]
)
returns table(score integer, passed boolean, attempt_number integer)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_key integer[];
  v_correct integer := 0;
  v_score integer := 0;
  v_attempt integer := 1;
  v_passed boolean := false;
begin
  if v_user is null then raise exception 'Sign in to submit a course assessment'; end if;
  if p_course_code is null or p_course_code not in ('01','02','03','04','05','06','07','08') then
    raise exception 'Unknown Paver University course';
  end if;
  if p_answers is null or coalesce(array_length(p_answers,1),0) <> 4
     or exists (select 1 from unnest(p_answers) a where a < 0 or a > 3) then
    raise exception 'Answer all four questions before submitting';
  end if;

  case p_course_code
    when '01' then v_key := array[1,2,0,3];
    when '02' then v_key := array[2,1,3,0];
    when '03' then v_key := array[0,3,1,2];
    when '04' then v_key := array[3,0,2,1];
    when '05' then v_key := array[1,3,0,2];
    when '06' then v_key := array[2,0,1,3];
    when '07' then v_key := array[0,2,3,1];
    when '08' then v_key := array[3,1,2,0];
  end case;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user::text || ':' || p_course_code, 0));
  select coalesce(max(a.attempt_number),0) + 1 into v_attempt
  from public.paver_university_assessment_attempts a
  where a.user_id = v_user and a.course_code = p_course_code;

  select count(*)::integer into v_correct
  from unnest(p_answers) with ordinality as submitted(answer, position)
  join unnest(v_key) with ordinality as correct(answer, position)
    using (position)
  where submitted.answer = correct.answer;

  v_score := v_correct * 25;
  v_passed := v_score >= 75;

  insert into public.paver_university_assessment_attempts
    (user_id, course_code, attempt_number, score, passed)
  values (v_user, p_course_code, v_attempt, v_score, v_passed);

  if v_passed then
    insert into public.paver_university_course_progress(user_id,course_code)
    values (v_user,p_course_code)
    on conflict (user_id,course_code) do nothing;
  end if;

  return query select v_score, v_passed, v_attempt;
end;
$function$;

revoke all on function public.submit_paver_university_assessment(text,integer[]) from public, anon;
grant execute on function public.submit_paver_university_assessment(text,integer[]) to authenticated;