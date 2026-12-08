-- Scoped read, repeat care, and strict reward threshold. All fixtures roll back.
begin;

insert into auth.users(id) values
  ('e8100000-0000-4000-8000-000000000001'),
  ('e8100000-0000-4000-8000-000000000002'),
  ('e8100000-0000-4000-8000-000000000003');
insert into public.profiles(id, full_name) select id, 'Dashboard fixture'
  from auth.users where id::text like 'e8100000-%';
insert into public.branches(id, name) values ('e8200000-0000-4000-8000-000000000001', 'Dashboard fixture');
insert into public.course_versions(id, title, policy_id)
  values ('e8300000-0000-4000-8000-000000000001', 'Dashboard fixture', 'standard-v1');
insert into public.classes(id, branch_id, course_version_id, name) values
  ('e8400000-0000-4000-8000-000000000001', 'e8200000-0000-4000-8000-000000000001', 'e8300000-0000-4000-8000-000000000001', 'Dashboard A'),
  ('e8400000-0000-4000-8000-000000000002', 'e8200000-0000-4000-8000-000000000001', 'e8300000-0000-4000-8000-000000000001', 'Dashboard B');
insert into public.class_teachers values
  ('e8400000-0000-4000-8000-000000000001', 'e8100000-0000-4000-8000-000000000001'),
  ('e8400000-0000-4000-8000-000000000002', 'e8100000-0000-4000-8000-000000000002');
insert into public.enrollments(id, class_id, student_id, status) values
  ('e8500000-0000-4000-8000-000000000001', 'e8400000-0000-4000-8000-000000000001', 'e8100000-0000-4000-8000-000000000003', 'active');
insert into public.class_sessions(id, class_id, number, title, starts_at) values
  ('e8600000-0000-4000-8000-000000000001', 'e8400000-0000-4000-8000-000000000001', 1, 'Lesson 1', now()),
  ('e8600000-0000-4000-8000-000000000002', 'e8400000-0000-4000-8000-000000000001', 2, 'Lesson 2', now());
insert into public.attendance_windows(id,class_id,session_id,opened_by,opened_at,closes_at) values
  ('e8700000-0000-4000-8000-000000000001', 'e8400000-0000-4000-8000-000000000001',
  'e8600000-0000-4000-8000-000000000001', 'e8100000-0000-4000-8000-000000000001', now()-interval '4 hours',now()-interval '1 hour');
insert into public.attendance_window_members values
  ('e8700000-0000-4000-8000-000000000001','e8400000-0000-4000-8000-000000000001','e8500000-0000-4000-8000-000000000001');
insert into public.attendance_records(enrollment_id,session_id,class_id,window_id) values
  ('e8500000-0000-4000-8000-000000000001','e8600000-0000-4000-8000-000000000001',
   'e8400000-0000-4000-8000-000000000001','e8700000-0000-4000-8000-000000000001');
insert into public.attendance_feedback values
  ('e8500000-0000-4000-8000-000000000001','e8600000-0000-4000-8000-000000000001',
   'e8400000-0000-4000-8000-000000000001',1,1);
insert into public.class_assignments(id,class_id,session_id,title,opened_at,due_at) values
  ('e8800000-0000-4000-8000-000000000001','e8400000-0000-4000-8000-000000000001','e8600000-0000-4000-8000-000000000001',
   'Fixture homework',now()-interval '72 hours',now());
insert into public.assignment_questions(assignment_id,position,kind,prompt,max_points)
  select 'e8800000-0000-4000-8000-000000000001',i,'written','Fixture question',1 from generate_series(1,5) i;
insert into public.submissions(id,assignment_id,class_id,enrollment_id) values
  ('e8900000-0000-4000-8000-000000000001','e8800000-0000-4000-8000-000000000001','e8400000-0000-4000-8000-000000000001',
   'e8500000-0000-4000-8000-000000000001');
insert into public.submission_answers(submission_id,question_id,response,max_points,earned_points)
  select 'e8900000-0000-4000-8000-000000000001',id,'Fixture response',1,case when position=5 then 0 else 1 end
  from public.assignment_questions where assignment_id='e8800000-0000-4000-8000-000000000001';

set local role authenticated;
select set_config('request.jwt.claim.sub','e8100000-0000-4000-8000-000000000001',true);
do $$
declare
  cid uuid := 'e8400000-0000-4000-8000-000000000001';
  sid uuid := 'e8600000-0000-4000-8000-000000000001';
  eid uuid := 'e8500000-0000-4000-8000-000000000001';
  nonce uuid := 'e8910000-0000-4000-8000-000000000001';
  scores smallint[] := array[3,3,3,3,3]::smallint[];
  care_id uuid;
  report jsonb;
  session jsonb;
begin
  care_id := public.record_teacher_session_care(cid,sid,eid,nonce,scores,'Fixture');
  if public.record_teacher_session_care(cid,sid,eid,nonce,scores,'Fixture') is distinct from care_id then
    raise exception 'Care replay duplicated the record';
  end if;
  perform public.record_teacher_session_care(cid,sid,eid,'e8910000-0000-4000-8000-000000000002',scores,'Fixture');
  begin
    perform public.record_teacher_session_care(cid,'e8600000-0000-4000-8000-000000000002',eid,nonce,scores,'Fixture');
    raise exception 'Care linked to a session without a completed attendance window';
  exception when invalid_parameter_value then null;
  end;
  report := public.teacher_dashboard_report();
  if jsonb_array_length(report->'classes') <> 1 or (report->'classes'->0->>'id')::uuid is distinct from cid then
    raise exception 'Dashboard leaked another teacher class';
  end if;
  select item into session from jsonb_array_elements(report->'sessions') item where (item->>'id')::uuid=sid;
  if (session->>'reward')::integer is distinct from 0 or (session->>'homework_points')::numeric is distinct from 8::numeric
     or (session->>'expected')::integer is distinct from 1 or (session->>'present')::integer is distinct from 1
     or (session->>'feedback')::integer is distinct from 1 or (session->>'visits')::integer is distinct from 2
     or (session->>'students_cared')::integer is distinct from 1 then
    raise exception 'Unexpected report session %',session;
  end if;
end $$;

reset role;
update public.submission_answers set earned_points=1 where submission_id='e8900000-0000-4000-8000-000000000001';
update public.role_permissions set allowed=false where role='teacher' and code='feedback.view';
set local role authenticated;
do $$
declare session jsonb;
begin
  select item into session from jsonb_array_elements(public.teacher_dashboard_report()->'sessions') item
  where item->>'id'='e8600000-0000-4000-8000-000000000001';
  if (session->>'reward')::integer is distinct from 50000 or (session->>'feedback')::integer is distinct from 0 then
    raise exception 'Incorrect reward or feedback scope %',session;
  end if;
  if has_function_privilege('authenticated','private.teacher_dashboard_report_unfiltered()','execute') then
    raise exception 'Unfiltered report can be called directly';
  end if;
end $$;
select set_config('request.jwt.claim.sub','e8100000-0000-4000-8000-000000000003',true);
do $$begin
  begin perform public.teacher_dashboard_report(); raise exception 'Student dashboard access allowed';
  exception when insufficient_privilege then null; end;
end$$;
rollback;
select 'teacher dashboard scope, care and reward passed' as result;
