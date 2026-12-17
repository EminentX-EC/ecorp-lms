create or replace function private.read_class_worksheet(aid uuid, include_key boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare worksheet jsonb; group_id uuid; opened timestamptz; staff boolean;
begin
  select a.class_id,a.opened_at,w.document into group_id,opened,worksheet
  from public.class_assignments a left join private.class_worksheets w on w.assignment_id=a.id
  where a.id=aid;
  if worksheet is null then return null; end if;
  staff := private.staff_role(auth.uid()) <> 'student' and private.can_access(group_id) and private.actor_has(auth.uid(),'assignment.view',group_id);
  if include_key and (
    staff or (
      opened is not null and private.can_access(group_id) and exists (
        select 1 from public.submissions submitted
        join public.enrollments learner on learner.id=submitted.enrollment_id
        where submitted.assignment_id=aid and learner.student_id=auth.uid()
          and submitted.class_id=group_id
      )
    )
  ) then return worksheet; end if;
  if not coalesce(staff,false) and not (
    opened is not null and private.can_access(group_id) and exists (
      select 1 from public.enrollments where class_id=group_id and student_id=auth.uid()
    )
  ) then raise insufficient_privilege; end if;
  return jsonb_build_object('parts',(
    select jsonb_agg(p.value || jsonb_build_object('tasks',(
      select jsonb_agg(t.value || jsonb_build_object('questions',(
        select jsonb_agg(q.value || '{"correct":[],"accepted":[]}'::jsonb order by q.n)
        from jsonb_array_elements(t.value->'questions') with ordinality q(value,n)
      )) order by t.n)
      from jsonb_array_elements(p.value->'tasks') with ordinality t(value,n)
    )) order by p.n)
    from jsonb_array_elements(worksheet->'parts') with ordinality p(value,n)
  ));
end$$;
