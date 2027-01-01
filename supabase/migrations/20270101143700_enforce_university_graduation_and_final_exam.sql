revoke update on public.paver_university_enrollments from authenticated;
revoke insert on public.paver_university_enrollments from authenticated;
grant insert (user_id,standards_reviewed_at,commitment_accepted_at,updated_at)
  on public.paver_university_enrollments to authenticated;
grant update (standards_reviewed_at,commitment_accepted_at,updated_at)
  on public.paver_university_enrollments to authenticated;

drop policy if exists "Pavers remove their own course progress" on public.paver_university_course_progress;
revoke delete on public.paver_university_course_progress from authenticated;
revoke insert, update on public.paver_university_course_progress from authenticated;
grant select on public.paver_university_course_progress to authenticated;

drop function if exists public.submit_paver_university_assessment(text,integer[]);
create or replace function public.submit_paver_university_assessment(p_course_code text,p_answers integer[])
returns table(score integer, passed boolean, attempt_number integer, graduated boolean)
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_key integer[];
  v_expected integer := 4;
  v_correct integer := 0;
  v_score integer := 0;
  v_attempt integer := 1;
  v_passed boolean := false;
  v_graduated boolean := false;
begin
  if v_user is null then raise exception 'Sign in to submit a course assessment'; end if;
  if not exists (
    select 1 from public.paver_university_enrollments e
    where e.user_id=v_user and e.standards_reviewed_at is not null and e.commitment_accepted_at is not null
  ) then raise exception 'Accept the Paver commitment and enroll before taking assessments'; end if;
  if p_course_code is null or p_course_code not in ('01','02','03','04','05','06','07','08','09') then
    raise exception 'Unknown Paver University course';
  end if;
  if p_course_code='09' then
    v_expected:=10;
    if (select count(*) from public.paver_university_course_progress p where p.user_id=v_user and p.course_code between '01' and '08') <> 8 then
      raise exception 'Pass all eight core courses before taking the final assessment';
    end if;
  end if;
  if p_answers is null or coalesce(array_length(p_answers,1),0) <> v_expected
     or exists (select 1 from unnest(p_answers) a where a < 0 or a > 3) then
    raise exception 'Answer all assessment questions before submitting';
  end if;
  case p_course_code
    when '01' then v_key := array[1,2,0,3];
    when '02' then v_key := array[2,1,3,0];
    when '03' then v_key := array[0,2,1,3];
    when '04' then v_key := array[3,0,2,1];
    when '05' then v_key := array[1,3,0,2];
    when '06' then v_key := array[2,0,3,2];
    when '07' then v_key := array[0,2,3,1];
    when '08' then v_key := array[3,1,2,0];
    when '09' then v_key := array[1,3,0,2,1,2,3,0,1,2];
  end case;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user::text || ':' || p_course_code, 0));
  select coalesce(max(a.attempt_number),0)+1 into v_attempt
  from public.paver_university_assessment_attempts a
  where a.user_id=v_user and a.course_code=p_course_code;
  select count(*)::integer into v_correct
  from unnest(p_answers) with ordinality as submitted(answer,position)
  join unnest(v_key) with ordinality as correct(answer,position) using(position)
  where submitted.answer=correct.answer;
  if p_course_code='09' then
    v_score:=v_correct*10;
    v_passed:=v_score>=80;
  else
    v_score:=v_correct*25;
    v_passed:=v_score>=75;
  end if;
  insert into public.paver_university_assessment_attempts(user_id,course_code,attempt_number,score,passed)
  values(v_user,p_course_code,v_attempt,v_score,v_passed);
  if v_passed then
    insert into public.paver_university_course_progress(user_id,course_code)
    values(v_user,p_course_code) on conflict(user_id,course_code) do nothing;
  end if;
  if exists (
    select 1 from public.paver_university_course_progress p
    where p.user_id=v_user and p.course_code='09'
  ) and (
    select count(*) from public.paver_university_course_progress p
    where p.user_id=v_user and p.course_code between '01' and '08'
  )=8 then
    update public.paver_university_enrollments
    set graduated_at=coalesce(graduated_at,now()),updated_at=now()
    where user_id=v_user and graduated_at is null;
  end if;
  select e.graduated_at is not null into v_graduated
  from public.paver_university_enrollments e where e.user_id=v_user;
  return query select v_score,v_passed,v_attempt,coalesce(v_graduated,false);
end;
$function$;
revoke all on function public.submit_paver_university_assessment(text,integer[]) from public, anon;
grant execute on function public.submit_paver_university_assessment(text,integer[]) to authenticated;