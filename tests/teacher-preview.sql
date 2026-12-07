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

insert into public.class_sessions(id,class_id,number,title,starts_at) values ('50000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002',1,'Other',now());
insert into public.class_assignments(id,class_id,session_id,title) values ('60000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000002','50000000-0000-4000-8000-000000000002','Other');
insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points,options) values ('70000000-0000-4000-8000-000000000004','60000000-0000-4000-8000-000000000003',1,'written','Other question',1,null);
insert into auth.users(id) values('00000000-0000-4000-8000-000000000005'),('00000000-0000-4000-8000-000000000006');
insert into public.profiles(id,full_name) values('00000000-0000-4000-8000-000000000005','Preview manager'),('00000000-0000-4000-8000-000000000006','Preview admin');
insert into public.branch_managers values('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005');
insert into public.platform_admins values('00000000-0000-4000-8000-000000000006');
insert into public.lesson_templates(id,course_version_id,template_key,title,content)
values('61000000-0000-4000-8000-000000000010','20000000-0000-4000-8000-000000000001','preview-key-fixture','Fixture','{}');
update public.class_assignments set template_id='61000000-0000-4000-8000-000000000010'
where id='60000000-0000-4000-8000-000000000001';
update public.assignment_questions set ui_key='gap'
where id='70000000-0000-4000-8000-000000000002';
insert into private.lesson_template_text_keys values
('61000000-0000-4000-8000-000000000010','gap',array['2','two']);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$declare r jsonb; payload jsonb := '{"70000000-0000-4000-8000-000000000001":"0","70000000-0000-4000-8000-000000000002":"Practice"}';begin
 r:=public.check_teacher_preview('60000000-0000-4000-8000-000000000001',payload);
 if jsonb_array_length(r)<>2 or r#>>'{0,correct}'<>'true' or jsonb_typeof(r#>'{1,correct}')<>'null' then raise exception 'Wrong correctness/manual result';end if;
 if r::text ~ 'correct_option|score|max_points|earned_points' then raise exception 'Leaked key or score';end if;
 r:=public.check_teacher_preview('60000000-0000-4000-8000-000000000001',jsonb_set(payload,'{70000000-0000-4000-8000-000000000001}','"1"'));
 if r#>>'{0,correct}'<>'false' then raise exception 'Incorrect choice not detected';end if;
 begin perform public.check_teacher_preview('60000000-0000-4000-8000-000000000003','{"70000000-0000-4000-8000-000000000004":"Practice"}');raise exception 'Cross-class preview allowed';exception when insufficient_privilege then null;end;
 begin perform public.check_teacher_preview('60000000-0000-4000-8000-000000000001','{}');raise exception 'Missing answers allowed';exception when invalid_parameter_value then null;end;
 begin perform public.check_teacher_preview('60000000-0000-4000-8000-000000000001',jsonb_set(payload,'{70000000-0000-4000-8000-000000000001}','"99"'));raise exception 'Invalid option allowed';exception when invalid_parameter_value then null;end;
 begin perform public.check_teacher_preview('60000000-0000-4000-8000-000000000001',payload||'{"70000000-0000-4000-8000-000000000004":"Practice"}');raise exception 'Foreign question allowed';exception when invalid_parameter_value then null;end;
end $$;
do $$declare key jsonb;begin
 key := public.teacher_assignment_answer_key('60000000-0000-4000-8000-000000000001');
 assert key#>>'{0,response}'='0';
 assert key#>>'{1,response}'='2';
 assert key#>>'{1,variants,1}'='two';
 begin
   perform public.teacher_assignment_answer_key('60000000-0000-4000-8000-000000000003');
   raise exception 'Cross-class key allowed';
 exception when insufficient_privilege then null; end;
 assert not has_table_privilege('authenticated','private.lesson_template_text_keys','SELECT');
end$$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$begin
 begin perform public.check_teacher_preview('60000000-0000-4000-8000-000000000002','{"70000000-0000-4000-8000-000000000003":"0"}');raise exception 'Student preview allowed';exception when insufficient_privilege then null;end;
 begin
   perform public.teacher_assignment_answer_key('60000000-0000-4000-8000-000000000001');
   raise exception 'Student key allowed';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated"}',true);
select public.check_teacher_preview('60000000-0000-4000-8000-000000000003','{"70000000-0000-4000-8000-000000000004":"Practice"}');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}',true);
select public.check_teacher_preview('60000000-0000-4000-8000-000000000002','{"70000000-0000-4000-8000-000000000003":"0"}');
reset role;
set local role anon;
select set_config('request.jwt.claims','{}',true);
do $$begin
 begin perform public.check_teacher_preview('60000000-0000-4000-8000-000000000002','{"70000000-0000-4000-8000-000000000003":"0"}');raise exception 'Anonymous preview allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$begin
 if exists(select 1 from public.submissions where class_id in('30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002')) or exists(select 1 from public.lesson_results where class_id='30000000-0000-4000-8000-000000000001') or exists(select 1 from public.assessment_scores where enrollment_id='40000000-0000-4000-8000-000000000001') or exists(select 1 from public.published_results where enrollment_id='40000000-0000-4000-8000-000000000001') then raise exception 'Preview wrote academic data';end if;
end $$;
rollback;
select 'teacher preview checks passed' as result;
