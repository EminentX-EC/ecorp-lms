-- Historical classes may use a different Vlog flag. Still check titles and lesson IDs.
do $$
declare
  src text := pg_get_functiondef('private.save_managed_class_before_permissions(jsonb)'::regprocedure);
  revised text;
begin
  revised := replace(src,'jsonb_build_array(s.title,s.curriculum_lesson_id,s.is_vlog)',
    'jsonb_build_array(s.title,s.curriculum_lesson_id,case when not exists(select from public.course_session_plans plan where plan.course_version_id=vid) then s.is_vlog end)');
  if revised=src then raise exception 'Unexpected managed class definition'; end if;
  execute revised;
end$$;
