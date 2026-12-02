-- A narrow projection: class membership grants names, never teacher contact/profile access.
create function private.student_class_teacher_names(cid uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('full_name',p.full_name,'gender',p.gender) order by p.full_name,p.id),'[]'::jsonb)
 from public.class_teachers ct join public.profiles p on p.id=ct.teacher_id
 where ct.class_id=cid and auth.uid() is not null and exists(select 1 from public.enrollments e where e.class_id=cid and e.student_id=auth.uid());
$$;
revoke all on function private.student_class_teacher_names(uuid) from public,anon;
grant execute on function private.student_class_teacher_names(uuid) to authenticated;
create function public.student_class_details(cid uuid) returns table(schedule_days integer[],start_time time,end_time time,starts_on date,teachers jsonb)
language sql stable security invoker set search_path='' as $$
 select c.schedule_days,c.start_time,c.end_time,c.starts_on,private.student_class_teacher_names(c.id)
 from public.classes c where c.id=cid and auth.uid() is not null
 and exists(select 1 from public.enrollments e where e.class_id=c.id and e.student_id=auth.uid());
$$;
revoke all on function public.student_class_details(uuid) from public,anon;
grant execute on function public.student_class_details(uuid) to authenticated;
