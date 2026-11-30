-- User-requested reset: keep identities, scopes, enrollments and course history;
-- remove synthetic learning content, attempts and grades. Trusted operator only.
begin;
do $$begin if exists(select 1 from public.audit_logs where event='demo_cohort_20261130_learning_reset') then raise exception 'Reset already completed; refusing to delete subsequent learner work';end if;end$$;
create temporary table reset_classes on commit drop as
select id from public.classes where branch_id=md5('ecorp-demo-20261130:branch')::uuid
or id='84000000-0000-4000-8000-000000000001';
do $$begin
 if exists(select 1 from public.enrollments e join reset_classes c on c.id=e.class_id join auth.users u on u.id=e.student_id where u.raw_app_meta_data->>'ecorp_demo_cohort' is distinct from '20261130') then raise exception 'Non-demo enrollment found; reset stopped';end if;
 if exists(select 1 from public.enrollments where class_id='84000000-0000-4000-8000-000000000001') then raise exception 'Old fixture class is in use; reset stopped';end if;
end$$;
delete from public.published_results where enrollment_id in(select e.id from public.enrollments e join reset_classes c on c.id=e.class_id);
delete from public.assessment_scores where enrollment_id in(select e.id from public.enrollments e join reset_classes c on c.id=e.class_id);
delete from public.lesson_results where class_id in(select id from reset_classes);
delete from public.submission_answers where submission_id in(select id from public.submissions where class_id in(select id from reset_classes));
delete from public.submissions where class_id in(select id from reset_classes);
delete from private.answer_keys where question_id in(select q.id from public.assignment_questions q join public.class_assignments a on a.id=q.assignment_id where a.class_id in(select id from reset_classes));
delete from public.assignment_questions where assignment_id in(select id from public.class_assignments where class_id in(select id from reset_classes));
delete from public.class_assignments where class_id in(select id from reset_classes);
-- Remove seeded score history as well, keeping identity/bootstrap audit markers.
delete from public.audit_logs where class_id in(select id from reset_classes);
delete from public.class_sessions where class_id='84000000-0000-4000-8000-000000000001';
delete from public.class_teachers where class_id='84000000-0000-4000-8000-000000000001';
delete from public.classes where id='84000000-0000-4000-8000-000000000001';
-- Immutable legacy course_versions remain unreferenced, rather than bypassing
-- the policy/version protection trigger to destroy a version from history.
delete from public.curriculum_lessons where id='83000000-0000-4000-8000-000000000001' and not exists(select 1 from public.class_sessions where curriculum_lesson_id='83000000-0000-4000-8000-000000000001');
delete from public.branches where id='81000000-0000-4000-8000-000000000001' and not exists(select 1 from public.classes where branch_id='81000000-0000-4000-8000-000000000001') and not exists(select 1 from public.branch_managers where branch_id='81000000-0000-4000-8000-000000000001') and not exists(select 1 from public.branch_staff where branch_id='81000000-0000-4000-8000-000000000001');
insert into public.audit_logs(event,after_value) values('demo_cohort_20261130_learning_reset',jsonb_build_object('reason','User requested identities and class metadata only; no submitted work, scores or sample exercises'));
commit;
