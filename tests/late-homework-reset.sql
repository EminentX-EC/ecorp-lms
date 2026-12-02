-- Transactional integration tests; synthetic identities and all records roll back.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into public.profiles(id,full_name) values ('00000000-0000-4000-8000-000000000001','Test teacher'),('00000000-0000-4000-8000-000000000002','Test student'),('00000000-0000-4000-8000-000000000003','Other student');
insert into public.branches(id,name) values ('10000000-0000-4000-8000-000000000001','Test branch');
insert into public.course_versions(id,title,policy_id) values ('20000000-0000-4000-8000-000000000001','Standard test','standard-v1'),('20000000-0000-4000-8000-000000000002','Elementary test','elementary-v1');
insert into public.classes(id,branch_id,course_version_id,name) values ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Test class'),('30000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002','Other class');
insert into public.class_teachers values ('30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001');
insert into public.enrollments(id,class_id,student_id) values ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'),('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003');
insert into public.class_sessions(id,class_id,number,title,starts_at) values ('50000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001',1,'L1',now());
insert into public.class_assignments(id,class_id,session_id,title) values ('60000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','Mixed'),('60000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','Quiz');
insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points,options) values ('70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001',1,'quiz','Quiz',7,'["Correct","Wrong"]'),('70000000-0000-4000-8000-000000000002','60000000-0000-4000-8000-000000000001',2,'written','Written',3,null),('70000000-0000-4000-8000-000000000003','60000000-0000-4000-8000-000000000002',1,'quiz','Quiz 2',20,'["Correct","Wrong"]');
insert into private.answer_keys values ('70000000-0000-4000-8000-000000000001',0),('70000000-0000-4000-8000-000000000003',0);

update public.class_assignments set opened_at=now()-interval '96 hours',due_at=now()-interval '24 hours';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002"}',true);
do $$begin if public.assignment_progress('60000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000001')->>'status'<>'not_completed' then raise exception 'FAIL overdue';end if;end$$;
select public.submit_assignment('60000000-0000-4000-8000-000000000001','{"70000000-0000-4000-8000-000000000001":"0","70000000-0000-4000-8000-000000000002":"First response"}');
select public.submit_assignment('60000000-0000-4000-8000-000000000002','{"70000000-0000-4000-8000-000000000003":"1"}');
do $$begin
 begin perform public.reset_homework('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','90000000-0000-4000-8000-000000000001');raise exception 'FAIL student reset';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001"}',true);
select public.override_answer_score((select id from public.submission_answers where question_id='70000000-0000-4000-8000-000000000002'),3,'Fixture manual grade');
do $$declare j jsonb;n integer;begin
 j:=public.teacher_class_panel('30000000-0000-4000-8000-000000000001','grades');
 if j#>>'{lessonCompletions,0,value}' is distinct from '0' then raise exception 'FAIL partial Lesson became 1';end if;
 n:=public.reset_homework('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','90000000-0000-4000-8000-000000000001');
 if n<>2 or (select count(*) from public.homework_reset_history)<>2 then raise exception 'FAIL archive count';end if;
 if exists(select 1 from public.submissions) or exists(select 1 from public.submission_answers) then raise exception 'FAIL active work not reset';end if;
 if not exists(select 1 from public.homework_reset_history where jsonb_array_length(answers_snapshot)=2 and submission_snapshot->>'submitted_at' is not null) then raise exception 'FAIL archive payload';end if;
 if (public.lesson_homework_state('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001')->>'status')<>'not_completed' then raise exception 'FAIL reset overdue 0';end if;
 begin perform public.reset_homework('40000000-0000-4000-8000-000000000002','50000000-0000-4000-8000-000000000001','90000000-0000-4000-8000-000000000002');raise exception 'FAIL foreign class reset';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002"}',true);
select public.submit_assignment('60000000-0000-4000-8000-000000000001','{"70000000-0000-4000-8000-000000000001":"0","70000000-0000-4000-8000-000000000002":"Improved response"}');
select public.submit_assignment('60000000-0000-4000-8000-000000000002','{"70000000-0000-4000-8000-000000000003":"0"}');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001"}',true);
do $$declare j jsonb;n integer;begin
 j:=public.teacher_class_panel('30000000-0000-4000-8000-000000000001','grades');
 if jsonb_typeof(j#>'{lessonCompletions,0,value}') is distinct from 'null' then raise exception 'FAIL pending became 0 or 1';end if;
 n:=public.reset_homework('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','90000000-0000-4000-8000-000000000001');
 if n<>0 or (select count(*) from public.submissions)<>2 then raise exception 'FAIL retry reset new attempt';end if;
end$$;
select public.override_answer_score((select id from public.submission_answers where question_id='70000000-0000-4000-8000-000000000002'),3,'Fixture improved response');
do $$declare j jsonb;begin
 j:=public.teacher_class_panel('30000000-0000-4000-8000-000000000001','grades');
 if j#>>'{lessonCompletions,0,value}' is distinct from '1' then raise exception 'FAIL late complete not 1';end if;
 if (select count(*) from public.audit_logs where event='homework_reset')<>1 then raise exception 'FAIL reset audit';end if;
end$$;
reset role;
do $$begin begin update public.homework_reset_history set reset_at=now();raise exception 'FAIL history editable';exception when insufficient_privilege then null;end;end$$;
rollback;
select 'late homework and reset passed' as result;
