-- Read-only, class-scoped tab snapshots. No per-learner HTTP RPCs, row locks,
-- score writes, or answer keys. Existing mutation/publication RPCs stay unchanged.
create function private.teacher_class_panel(cid uuid, view_name text, target_enrollment uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null or not private.can_teach(cid) then
   raise exception 'Not authorized' using errcode='42501';
 end if;
 if view_name not in ('grades','roster','assignments','grading') then
   raise exception 'Invalid tab' using errcode='22023';
 end if;
 if view_name='grading' and not exists(select 1 from public.enrollments where id=target_enrollment and class_id=cid) then
   raise exception 'Enrollment does not belong to class' using errcode='42501';
 end if;
 with
 c as materialized (
  select c.*,to_jsonb(cv) as course_versions,coalesce(cr.name,cv.title) as course,
    coalesce(lp.name,'—') as track,b.name as room
  from public.classes c join public.course_versions cv on cv.id=c.course_version_id
  join public.branches b on b.id=c.branch_id
  left join public.course_version_catalog vc on vc.course_version_id=cv.id
  left join public.courses cr on cr.id=vc.course_id
  left join public.learning_paths lp on lp.id=cr.learning_path_id where c.id=cid
 ),
 e as materialized (select * from public.enrollments where class_id=cid and (view_name<>'grading' or id=target_enrollment)),
 a as materialized (select * from public.class_assignments where class_id=cid and view_name<>'roster'),
 cs as materialized (select * from public.class_sessions where class_id=cid),
 o as materialized (
  select e.id as enrollment_id,a.id as assignment_id,a.session_id,r.*
  from e cross join a cross join lateral private.assignment_outcome(a.id,e.id) r
  where view_name='grades'
 ),
 lr as materialized (
  select enrollment_id,session_id,cid as class_id,sum(earned) as earned_points,sum(maximum) as max_points,
    sum(earned)/sum(maximum)*10 as score
  from o group by enrollment_id,session_id
  having bool_and(status in ('completed','not_completed')) and sum(maximum)>0
 ),
 visible_publication as (
  select p.* from public.published_results p join e on e.id=p.enrollment_id
  join public.assessment_scores g on g.enrollment_id=e.id
  where view_name='grades' and p.mid=g.mid and p.final=g.final
  and (p.experience_average is null or p.experience_average=(g.exp1+g.exp2+g.exp3+g.exp4)/4)
  and (select count(*) from lr where enrollment_id=e.id)=(select count(distinct session_id) from a)
  and p.lesson_scores=(select jsonb_agg(jsonb_build_object('number',cs.number,'score',lr.score) order by cs.number)
    from lr join cs on cs.id=lr.session_id where lr.enrollment_id=e.id)
 ),
 sub as materialized (
  select s.* from public.submissions s join e on e.id=s.enrollment_id where s.class_id=cid and view_name in ('assignments','grading')
 )
 select jsonb_build_object(
  'classes',coalesce((select jsonb_agg(to_jsonb(c)-'course'-'track'-'room') from c),'[]'::jsonb),
  'summaries',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'code',c.name,'course',c.course,'track',c.track,
    'room',c.room,'students',(select count(*) from e where status='active'),'ended',c.archived_at is not null,
    'days',coalesce((select string_agg(day_label,' · ' order by day_number) from (
      select distinct extract(isodow from starts_at at time zone 'Asia/Ho_Chi_Minh') as day_number,
        case extract(isodow from starts_at at time zone 'Asia/Ho_Chi_Minh') when 7 then 'CN' else 'T'||(extract(isodow from starts_at at time zone 'Asia/Ho_Chi_Minh')+1)::int end as day_label from cs
    ) d),'—'),
    'time',coalesce((select to_char(starts_at at time zone 'Asia/Ho_Chi_Minh','HH24:MI') from cs order by number limit 1),'—'),
    'teacherName','—','attention',false,'attentionCount',0)) from c),'[]'::jsonb),
  'enrollments',coalesce((select jsonb_agg(to_jsonb(e) order by e.id) from e),'[]'::jsonb),
  'students',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'full_name',p.full_name,'phone',p.phone)) from public.profiles p where exists(select 1 from e where student_id=p.id)),'[]'::jsonb),
  'sessions',coalesce((select jsonb_agg(to_jsonb(cs) order by number) from cs),'[]'::jsonb),
  'assignments',coalesce((select jsonb_agg(to_jsonb(a) order by a.id) from a),'[]'::jsonb),
  'lessons',coalesce((select jsonb_agg(to_jsonb(lr)) from lr),'[]'::jsonb),
  'assessments',coalesce((select jsonb_agg(to_jsonb(g)) from public.assessment_scores g join e on e.id=g.enrollment_id where view_name='grades'),'[]'::jsonb),
  'published',coalesce((select jsonb_agg(to_jsonb(p)) from visible_publication p),'[]'::jsonb),
  'policies',coalesce((select jsonb_agg(to_jsonb(p)) from public.grading_policies p where exists(select 1 from c where course_versions->>'policy_id'=p.id)),'[]'::jsonb),
  'questions',coalesce((select jsonb_agg(case when view_name='grading' then to_jsonb(q) else jsonb_build_object('id',q.id,'assignment_id',q.assignment_id) end order by q.position)
    from public.assignment_questions q join a on a.id=q.assignment_id
    where view_name='assignments' or (view_name='grading' and exists(select 1 from sub where assignment_id=a.id))),'[]'::jsonb),
  'submissions',coalesce((select jsonb_agg(to_jsonb(s)||jsonb_build_object('submission_answers',coalesce((
    select jsonb_agg(case when view_name='grading' then to_jsonb(sa) else jsonb_build_object('earned_points',sa.earned_points) end order by sa.id)
    from public.submission_answers sa where sa.submission_id=s.id),'[]'::jsonb))) from sub s),'[]'::jsonb),
  'care',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'classId',cid,'name',p.full_name,'note','Bài tập chưa hoàn thành'))
    from e join public.profiles p on p.id=e.student_id where e.status='active' and exists(select 1 from o where enrollment_id=e.id and status='not_completed')),'[]'::jsonb)
 ) into result;
 return result;
end$$;
revoke all on function private.teacher_class_panel(uuid,text,uuid) from public,anon;
grant execute on function private.teacher_class_panel(uuid,text,uuid) to authenticated;
create function public.teacher_class_panel(cid uuid, view_name text, target_enrollment uuid default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 select private.teacher_class_panel(cid,view_name,target_enrollment);
$$;
revoke all on function public.teacher_class_panel(uuid,text,uuid) from public,anon;
grant execute on function public.teacher_class_panel(uuid,text,uuid) to authenticated;
