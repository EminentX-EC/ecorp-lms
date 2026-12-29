-- Read-only overview for one authorized class. No answers, grade writes or cross-class scan.
create or replace function private.teacher_class_overview(cid uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$declare result jsonb;begin
 if auth.uid() is null or not private.can_teach(cid) then raise exception 'Not authorized' using errcode='42501';end if;
 with e as materialized(select * from public.enrollments where class_id=cid),
 active as materialized(select * from e where status='active'),
 a as materialized(select id from public.class_assignments where class_id=cid),
 outcomes as materialized(select e.id as enrollment_id,a.id as assignment_id,o.status from active e cross join a cross join lateral private.assignment_outcome(a.id,e.id)o),
 attendance as materialized(select t.* from private.class_attendance(cid)t join active e on e.id=t.enrollment_id),
 care as materialized(select * from public.student_care_records where class_id=cid),
 feedback as materialized(select * from public.attendance_feedback where class_id=cid),
 low_submissions as (
   select s.enrollment_id,s.id
   from active e join public.submissions s on s.enrollment_id=e.id and s.class_id=cid
   join public.assignment_questions q on q.assignment_id=s.assignment_id
   left join public.submission_answers a on a.submission_id=s.id and a.question_id=q.id
   where private.actor_has(auth.uid(),'grades.view',cid)
     and private.actor_has(auth.uid(),'roster.view',cid)
     and private.actor_has(auth.uid(),'report.view',cid)
   group by s.enrollment_id,s.id
   having count(a.earned_points)=count(*) and sum(a.earned_points)*10 < sum(q.max_points)*6
 ),
 low_counts as (select enrollment_id,count(*) as low from low_submissions group by enrollment_id),
 work_counts as (select enrollment_id,count(*) filter(where status='not_completed') as missing from outcomes group by enrollment_id),
 absence_counts as (select enrollment_id,count(*) filter(where status='absent') as absences from attendance group by enrollment_id),
 feedback_counts as (select enrollment_id,count(*) filter(where teacher_rating=1) as teacher_flags,count(*) filter(where ecorp_rating=1) as ecorp_flags,
   count(*) filter(where teacher_rating=1 or ecorp_rating=1) as flagged_visits from feedback group by enrollment_id),
 care_counts as (select enrollment_id,count(*) filter(where 1=any(ratings)) as flags,
   count(*) as visits,max(created_at) as last_visit from care group by enrollment_id),
 people as materialized(select e.id,p.full_name as name,coalesce(w.missing,0) as missing,coalesce(t.absences,0) as absences,coalesce(f.teacher_flags,0) as teacher_flags,coalesce(f.ecorp_flags,0) as ecorp_flags,coalesce(c.flags,0) as care_flags,
   coalesce(l.low,0) as low, coalesce(c.visits,0) as care_count,
   coalesce(c.flags,0)+coalesce(f.flagged_visits,0) as unhappy_count,
   (c.last_visit at time zone 'Asia/Ho_Chi_Minh')::date as last_care_date
 from active e join public.profiles p on p.id=e.student_id left join low_counts l on l.enrollment_id=e.id left join work_counts w on w.enrollment_id=e.id left join absence_counts t on t.enrollment_id=e.id left join feedback_counts f on f.enrollment_id=e.id left join care_counts c on c.enrollment_id=e.id)
 select jsonb_build_object(
 'students',jsonb_build_object('enrolled',(select count(*) from e),'active',(select count(*) from active),'onHold',(select count(*) from e where status='on_hold'),'withdrawn',(select count(*) from e where status='withdrawn'),'completed',(select count(*) from e where status='completed'),'attention',(select count(*) from people where low>0 or missing>0 or absences>=2)),
 'attendance',jsonb_build_object('present',(select count(*) from attendance where status='present'),'absent',(select count(*) from attendance where status='absent'),'frequentAbsentees',(select count(*) from people where absences>=2)),
 'homework',jsonb_build_object('total',(select count(*) from outcomes),'submitted',(select count(*) from outcomes o where exists(select 1 from public.submissions s where s.enrollment_id=o.enrollment_id and s.assignment_id=o.assignment_id)),'completed',(select count(*) from outcomes where status='completed'),'missing',(select count(*) from outcomes where status='not_completed'),'notSubmitted',(select count(*) from outcomes o where status='not_completed' and not exists(select 1 from public.submissions s where s.enrollment_id=o.enrollment_id and s.assignment_id=o.assignment_id)),'notPassed',(select count(*) from outcomes o where status='not_completed' and exists(select 1 from public.submissions s where s.enrollment_id=o.enrollment_id and s.assignment_id=o.assignment_id)),'pending',(select count(*) from outcomes where status='pending_grading'),'locked',(select count(*) from outcomes where status='locked')),
 'care',jsonb_build_object('visits',(select count(*) from care),'coveredActive',(select count(distinct c.enrollment_id) from care c join active e on e.id=c.enrollment_id),'dissatisfied',(select count(*) from care where 1=any(ratings)),'authors',coalesce((select jsonb_agg(to_jsonb(v)) from(select actor_name as name,count(*) as visits from care group by actor_id,actor_name order by count(*) desc,actor_name)v),'[]')),
 'feedback',jsonb_build_object('teacher',(select count(*) from feedback where teacher_rating=1),'ecorp',(select count(*) from feedback where ecorp_rating=1),'responses',(select count(*) from feedback)),
 'followUp',coalesce((select jsonb_agg(to_jsonb(p) order by p.absences+p.missing+p.low desc,p.name,p.id) from people p where low>0 or missing>0 or absences>=2 or teacher_flags>0 or ecorp_flags>0 or care_flags>0),'[]')
 ) into result;return result;
end$$;

-- Preserve the existing panel's class scope and roster permissions.
create or replace function private.teacher_care_counts(class_ids uuid[])
returns table(enrollment_id uuid, missing integer, low_scores integer)
language sql stable security definer set search_path='' as $$
  with scope as materialized (
    select c.id, public.teacher_class_panel(c.id,'overview',null) as panel
    from public.classes c where c.id=any(class_ids) and c.archived_at is null and c.deleted_at is null
      and private.can_teach(c.id)
      and private.actor_has(auth.uid(),'report.view',c.id)
      and private.actor_has(auth.uid(),'roster.view',c.id)
      and private.actor_has(auth.uid(),'grades.view',c.id)
  ), roster as materialized (
    select e.id, e.class_id, coalesce((item->>'missing')::integer,0) as missing,
      coalesce((item->>'low')::integer,0) as low
    from scope c join public.enrollments e on e.class_id=c.id
    left join lateral jsonb_array_elements(c.panel#>'{overview,followUp}') item on (item->>'id')::uuid=e.id
    where e.status='active' and (c.panel->'permissions') ?& array['roster.view','grades.view','report.view']
  )
  select r.id,r.missing,r.low from roster r where r.missing>0 or r.low>0
$$;
