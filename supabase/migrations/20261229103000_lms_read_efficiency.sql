-- Return only counts for the caller's class. No worksheet fields or keys.
create or replace function private.student_assignment_counts(cid uuid)
returns table(assignment_id uuid, parts integer, questions integer)
language sql stable security definer set search_path='' as $$
  select a.id,
    case when w.assignment_id is not null then jsonb_array_length(w.document->'parts')
         when t.template_key='ielts-foundation-lesson-1-v1' and q.n=31 then 3 end,
    q.n
  from public.class_assignments a
  left join private.class_worksheets w on w.assignment_id=a.id
  left join public.lesson_templates t on t.id=a.template_id
  cross join lateral (select count(*)::integer n from public.assignment_questions aq where aq.assignment_id=a.id) q
  where a.class_id=cid and (select private.is_current_student()) and private.can_access(cid)
    and exists(select from public.enrollments e join public.classes c on c.id=e.class_id
      where e.student_id=(select auth.uid()) and e.class_id=cid and e.status='active'
      and c.archived_at is null and c.deleted_at is null)
$$;
create or replace function public.student_assignment_counts(cid uuid)
returns table(assignment_id uuid, parts integer, questions integer)
language sql stable security invoker set search_path='' as $$
  select * from private.student_assignment_counts(cid)
$$;
revoke all on function private.student_assignment_counts(uuid),public.student_assignment_counts(uuid) from public,anon;
grant execute on function private.student_assignment_counts(uuid),public.student_assignment_counts(uuid) to authenticated;

-- The existing panel authorizes every class and filters roster visibility.
-- Only transmit the ids with missing homework, not N complete panels.
create or replace function public.teacher_missing_homework(class_ids uuid[])
returns table(enrollment_id uuid)
language sql stable security invoker set search_path='' as $$
  select (item->>'id')::uuid
  from public.classes c
  cross join lateral jsonb_array_elements(
    public.teacher_class_panel(c.id,'overview',null)#>'{overview,followUp}') item
  where c.id=any(class_ids) and c.archived_at is null and c.deleted_at is null
    and (item->>'missing')::integer>0
$$;
revoke all on function public.teacher_missing_homework(uuid[]) from public,anon;
grant execute on function public.teacher_missing_homework(uuid[]) to authenticated;
