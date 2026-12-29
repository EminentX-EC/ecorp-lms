-- Preserve the existing panel's class scope and roster permissions.
create function private.teacher_care_counts(class_ids uuid[])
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
    select e.id, e.class_id, coalesce((item->>'missing')::integer,0) as missing
    from scope c join public.enrollments e on e.class_id=c.id
    left join lateral jsonb_array_elements(c.panel#>'{overview,followUp}') item on (item->>'id')::uuid=e.id
    where e.status='active' and (c.panel->'permissions') ?& array['roster.view','grades.view','report.view']
  ), graded as (
    select s.enrollment_id,s.id
    from roster r join public.submissions s on s.enrollment_id=r.id and s.class_id=r.class_id
    join public.assignment_questions q on q.assignment_id=s.assignment_id
    left join public.submission_answers a on a.submission_id=s.id and a.question_id=q.id
    group by s.enrollment_id,s.id
    having count(a.earned_points)=count(*) and sum(a.earned_points)*10 < sum(q.max_points)*6
  )
  select r.id,r.missing,count(g.id)::integer from roster r left join graded g on g.enrollment_id=r.id
  group by r.id,r.missing having r.missing>0 or count(g.id)>0
$$;

revoke all on function private.teacher_care_counts(uuid[]) from public,anon;
grant execute on function private.teacher_care_counts(uuid[]) to authenticated;
create or replace function public.teacher_care_counts(class_ids uuid[])
returns table(enrollment_id uuid, missing integer, low_scores integer)
language sql stable security invoker set search_path='' as $$
 select * from private.teacher_care_counts(class_ids)
$$;
