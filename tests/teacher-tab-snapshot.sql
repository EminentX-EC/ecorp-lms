-- Teacher workspace integration: synthetic identities and all writes roll back.
begin;
insert into auth.users(id) select ('a1000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid from generate_series(1,4) i;
insert into public.profiles(id,full_name) select id,'Teacher workspace fixture' from auth.users where id::text like 'a1000000-%';
insert into public.branches(id,name) values('a2000000-0000-4000-8000-000000000001','Teacher workspace');
insert into public.course_versions(id,title,policy_id) values('a3000000-0000-4000-8000-000000000001','Workspace course','standard-v1');
insert into public.classes(id,branch_id,course_version_id,name) values
 ('a4000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','a3000000-0000-4000-8000-000000000001','Teacher workspace A'),
 ('a4000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000001','a3000000-0000-4000-8000-000000000001','Teacher workspace B');
insert into public.class_teachers values
 ('a4000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001'),
 ('a4000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000002');
insert into public.enrollments(id,class_id,student_id,status) values
 ('a5000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000003','active'),
 ('a5000000-0000-4000-8000-000000000002','a4000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000004','active');
insert into public.class_sessions(id,class_id,number,title,starts_at) values
 ('a6000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000001',1,'Lesson 1',now()),
 ('a6000000-0000-4000-8000-000000000002','a4000000-0000-4000-8000-000000000002',1,'Lesson 1',now());
insert into public.class_assignments(id,class_id,session_id,title) values
 ('a7000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000001','Workspace assignment'),
 ('a7000000-0000-4000-8000-000000000002','a4000000-0000-4000-8000-000000000002','a6000000-0000-4000-8000-000000000002','Workspace assignment');
insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points) values
 ('a8000000-0000-4000-8000-000000000001','a7000000-0000-4000-8000-000000000001',1,'written','Write a response',1),
 ('a8000000-0000-4000-8000-000000000002','a7000000-0000-4000-8000-000000000002',1,'written','Write a response',1);

-- A missing submission past the 72-hour boundary must project zero without writes.
update public.class_assignments set opened_at=now()-interval '73 hours',due_at=now()-interval '1 hour'
where id='a7000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001"}',true);
do $$declare j jsonb; begin
 j:=public.teacher_class_panel('a4000000-0000-4000-8000-000000000001','roster');
 if jsonb_array_length(j->'enrollments')<>1 or jsonb_array_length(j->'assignments')<>0 or jsonb_array_length(j->'questions')<>0 then raise exception 'Roster overfetch';end if;
 j:=public.teacher_class_panel('a4000000-0000-4000-8000-000000000001','grades');
 if (j->'lessons'->0->>'score')::numeric<>0 then raise exception 'Expired work must project zero';end if;
 if exists(select 1 from public.lesson_results where class_id='a4000000-0000-4000-8000-000000000001') or exists(select 1 from public.audit_logs where class_id='a4000000-0000-4000-8000-000000000001') then raise exception 'Reading tab wrote scores/audit';end if;
 begin perform public.teacher_class_panel('a4000000-0000-4000-8000-000000000002','roster');raise exception 'Cross-class access allowed';exception when insufficient_privilege then null;end;
 begin perform public.teacher_class_panel('a4000000-0000-4000-8000-000000000001','grading','a5000000-0000-4000-8000-000000000002');raise exception 'Cross-class review allowed';exception when insufficient_privilege then null;end;
end$$;
reset role;
update public.class_assignments set opened_at=now(),due_at=now()+interval '72 hours' where id='a7000000-0000-4000-8000-000000000001';
insert into public.submissions(id,assignment_id,class_id,enrollment_id) values('a9000000-0000-4000-8000-000000000001','a7000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000001');
insert into public.submission_answers(submission_id,question_id,response,max_points) values('a9000000-0000-4000-8000-000000000001','a8000000-0000-4000-8000-000000000001','Private written answer',1);
set local role authenticated;
do $$declare j jsonb;begin
 j:=public.teacher_class_panel('a4000000-0000-4000-8000-000000000001','grades');
 if jsonb_array_length(j->'lessons')<>0 then raise exception 'Pending grading is not zero';end if;
 j:=public.teacher_class_panel('a4000000-0000-4000-8000-000000000001','assignments');
 if j::text like '%Private written answer%' or j->'questions'->0 ? 'prompt' or j->'questions'->0 ? 'options' then raise exception 'Assignment cards fetched full answer/question content';end if;
 j:=public.teacher_class_panel('a4000000-0000-4000-8000-000000000001','grading','a5000000-0000-4000-8000-000000000001');
 if j::text not like '%Private written answer%' or jsonb_array_length(j->'enrollments')<>1 then raise exception 'Targeted review missing';end if;
end$$;
reset role;
update public.submission_answers set earned_points=1 where submission_id='a9000000-0000-4000-8000-000000000001';
set local role authenticated;
select public.save_assessments('a5000000-0000-4000-8000-000000000001','{"mid":8,"final":9}'::jsonb);
select public.publish_scores('a5000000-0000-4000-8000-000000000001');
do $$declare j jsonb;begin
 j:=public.teacher_class_panel('a4000000-0000-4000-8000-000000000001','grades');
 if (j->'lessons'->0->>'score')::numeric<>10 or jsonb_array_length(j->'published')<>1 then raise exception 'Correct grade/publication missing';end if;
end$$;
reset role;
update public.submission_answers set earned_points=0 where submission_id='a9000000-0000-4000-8000-000000000001';
set local role authenticated;
do $$declare j jsonb;begin
 j:=public.teacher_class_panel('a4000000-0000-4000-8000-000000000001','grades');
 if (j->'lessons'->0->>'score')::numeric<>0 or jsonb_array_length(j->'published')<>0 then raise exception 'Stale publication leaked';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000003"}',true);
do $$begin begin perform public.teacher_class_panel('a4000000-0000-4000-8000-000000000001','roster');raise exception 'Student teacher access allowed';exception when insufficient_privilege then null;end;end$$;
reset role;
do $$begin if has_function_privilege('anon','public.teacher_class_panel(uuid,text,uuid)','execute') then raise exception 'Anonymous execution granted';end if;end$$;
rollback;
select 'teacher tab snapshots passed' as result;
