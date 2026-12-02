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

-- Add a low-value question: one correct high-value question is still only 1/3.
insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points,options) values('70000000-0000-4000-8000-000000000005','60000000-0000-4000-8000-000000000001',3,'quiz','Low value',1,'["A","B"]');
insert into private.answer_keys values('70000000-0000-4000-8000-000000000005',0);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002"}',true);
do $$begin
 begin perform public.open_assignment('60000000-0000-4000-8000-000000000001');raise exception 'FAIL student opening';exception when insufficient_privilege then null;end;
 begin perform public.submit_assignment('60000000-0000-4000-8000-000000000001','{"70000000-0000-4000-8000-000000000001":"0","70000000-0000-4000-8000-000000000002":"Text","70000000-0000-4000-8000-000000000005":"1"}');raise exception 'FAIL closed submit';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001"}',true);
select public.open_assignment('60000000-0000-4000-8000-000000000001');
do $$declare first_due timestamptz;begin
 select due_at into first_due from public.class_assignments where id='60000000-0000-4000-8000-000000000001';
 if public.open_assignment('60000000-0000-4000-8000-000000000001')<>first_due then raise exception 'FAIL deadline extended';end if;
 if exists(select 1 from public.class_assignments where opened_at is not null and due_at-opened_at<>interval '72 hours') then raise exception 'FAIL window length';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002"}',true);
select public.submit_assignment('60000000-0000-4000-8000-000000000001','{"70000000-0000-4000-8000-000000000001":"0","70000000-0000-4000-8000-000000000002":"Text","70000000-0000-4000-8000-000000000005":"1"}');
do $$begin if public.assignment_progress('60000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001')->>'status'<>'pending_grading' then raise exception 'FAIL pending grading';end if;end$$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001"}',true);
select public.override_answer_score((select id from public.submission_answers where question_id='70000000-0000-4000-8000-000000000002'),0,'Teacher evaluation');
do $$begin if (public.assignment_progress('60000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001')->>'score')::numeric<>0 then raise exception 'FAIL question count threshold';end if;end$$;
select public.override_answer_score((select id from public.submission_answers where question_id='70000000-0000-4000-8000-000000000005'),1,'Machine answer reviewed');
do $$begin
 if public.assignment_progress('60000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001')->>'status'<>'completed' then raise exception 'FAIL teacher override threshold';end if;
 if not exists(select 1 from public.audit_logs where event='answer_score_overridden' and after_value->>'reason'='Machine answer reviewed') then raise exception 'FAIL audit';end if;
end$$;
reset role;
update public.class_assignments set opened_at=now()-interval '96 hours',due_at=now()-interval '24 hours' where id='60000000-0000-4000-8000-000000000002';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002"}',true);
do $$begin
 if (public.assignment_progress('60000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000001')->>'score')::numeric<>0 then raise exception 'FAIL expired missing zero';end if;
 perform public.submit_assignment('60000000-0000-4000-8000-000000000002','{"70000000-0000-4000-8000-000000000003":"0"}');
 if public.assignment_progress('60000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000001')->>'status'<>'completed' then raise exception 'FAIL late completion';end if;
 begin perform public.override_answer_score((select id from public.submission_answers limit 1),1,'Student attempt');raise exception 'FAIL student grade override';exception when insufficient_privilege then null;end;
end$$;
rollback;
select 'PASS 72-hour window, question-count threshold, manual override, audits';
