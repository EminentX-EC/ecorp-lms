-- Cover foreign keys used by class/branch authorization and score aggregation.
create index on public.audit_logs(actor_id);
create index on public.class_assignments(session_id,class_id);
drop index public.class_assignments_session_id_idx;
create index on public.class_sessions(curriculum_lesson_id);
create index on public.classes(branch_id);
create index on public.classes(course_version_id);
create index on public.course_versions(policy_id);
create index on public.curriculum_lessons(course_version_id);
create index on public.lesson_results(enrollment_id,class_id);
create index on public.lesson_results(session_id,class_id);
drop index public.lesson_results_session_id_idx;
create index on public.published_results(published_by);
create index on public.submission_answers(graded_by);
create index on public.submissions(assignment_id,class_id);
create index on public.submissions(enrollment_id,class_id);
drop index public.submissions_enrollment_id_idx;
