-- Show actual points earned without changing completion or publication rules.
create or replace function private.teacher_class_panel(cid uuid,view_name text,target_enrollment uuid default null)returns jsonb language plpgsql stable security definer set search_path=''as $$declare result jsonb;cap text;begin
 cap:=case view_name when 'roster'then 'roster.view'when 'care'then 'care.view'when 'attendance'then 'attendance.view'when 'grades'then 'grades.view'when 'grading'then 'grades.view'when 'assignments'then 'assignment.view'else 'report.view'end;
 perform private.require_cap(cap,cid);
 result:=private.teacher_class_panel_before_permissions(cid,case when view_name='care'then 'roster'else view_name end,target_enrollment);
 result:=jsonb_set(result,'{permissions}',coalesce((select jsonb_agg(code)from public.permission_catalog p where private.actor_has(auth.uid(),p.code,cid)),'[]'));
 if not private.actor_has(auth.uid(),'care.view',cid)then result:=jsonb_set(result,'{care}','[]');end if;
 if not private.actor_has(auth.uid(),'feedback.view',cid)then result:=jsonb_set(result,'{attendanceFeedback}','[]');end if;
 if not private.actor_has(auth.uid(),'roster.view',cid)and view_name='overview'then result:=jsonb_set(result,'{overview,followUp}','[]');end if;
 if view_name='assignments'then result:=jsonb_set(result,'{submissions}',coalesce((select jsonb_agg(value-'submission_answers')from jsonb_array_elements(result->'submissions')),'[]'));end if;
 if view_name='roster' then
   result := jsonb_set(result,'{students}',private.roster_with_parent_contacts(result->'students'));
 end if;
 if view_name='grades' then
   result := result || jsonb_build_object('submittedLessonScores', coalesce((
     select jsonb_agg(jsonb_build_object(
       'enrollment_id', lesson.enrollment_id, 'session_id', lesson.session_id,
       'score', earned.points * 10 / nullif(lesson.max_points, 0)
     ))
     from jsonb_to_recordset(result->'lessons')
       as lesson(enrollment_id uuid, session_id uuid, max_points numeric)
     cross join lateral (
       select sum(answer.earned_points) as points
       from public.class_assignments assignment
       join public.submissions submission on submission.assignment_id = assignment.id
         and submission.enrollment_id = lesson.enrollment_id
       join public.submission_answers answer on answer.submission_id = submission.id
       where assignment.class_id = cid and assignment.session_id = lesson.session_id
     ) earned
     where earned.points is not null
   ), '[]'::jsonb));
 end if;
 return result;
end$$;
