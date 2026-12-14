-- Read-only. Never recalculate or lock an enrollment while rendering a dashboard.
create function private.student_lesson_progress(include_rates boolean)
returns jsonb language sql stable security definer set search_path = '' as $$
with mine as materialized (
  select e.class_id, e.id from public.enrollments e
  join public.classes c on c.id=e.class_id
  where e.student_id=(select auth.uid()) and (select private.is_current_student())
    and e.status='active' and c.archived_at is null and c.deleted_at is null
), outcomes as materialized (
  select a.id assignment_id, a.session_id, e.id enrollment_id, e.id=m.id own,
    case when a.opened_at is null then 'locked'
         when s.id is null then case when now()>=a.due_at then 'not_completed' else 'open' end
         else (select status from private.assignment_outcome(a.id,e.id)) end status
  from mine m join public.class_assignments a on a.class_id=m.class_id
  join public.enrollments e on e.class_id=m.class_id and e.status='active'
    and (include_rates or e.id=m.id)
  left join public.submissions s on s.assignment_id=a.id and s.enrollment_id=e.id
), per_lesson as (
  select o.session_id, o.enrollment_id, bool_and(o.status='completed')::int done
  from outcomes o
  where include_rates
  group by o.session_id,o.enrollment_id
  having bool_and(o.status in ('completed','not_completed'))
), rates as (
  select session_id,round(avg(done)*100,1) rate from per_lesson
  group by session_id having count(*)>=3
)
select jsonb_build_object(
  'statuses', coalesce((select jsonb_object_agg(assignment_id,status) from outcomes where own),'{}'::jsonb),
  'rates', coalesce((select jsonb_object_agg(session_id,rate) from rates),'{}'::jsonb)
)
$$;
create function public.student_lesson_progress(include_rates boolean)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.student_lesson_progress(include_rates)
$$;
revoke all on function public.student_lesson_progress(boolean), private.student_lesson_progress(boolean) from public,anon;
grant execute on function public.student_lesson_progress(boolean), private.student_lesson_progress(boolean) to authenticated;
