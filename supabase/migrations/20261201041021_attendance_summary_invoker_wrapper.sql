alter function public.teacher_attendance_summary() set schema private;
create function public.teacher_attendance_summary() returns table(class_id uuid,enrollment_id uuid,absence_count bigint)
language sql stable security invoker set search_path='' as $$select * from private.teacher_attendance_summary();$$;
revoke all on function public.teacher_attendance_summary() from public,anon;
grant execute on function public.teacher_attendance_summary() to authenticated;
