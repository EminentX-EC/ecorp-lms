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


insert into public.enrollments(id,class_id,student_id,status) values('40000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','withdrawn');
insert into public.class_sessions(id,class_id,number,title,starts_at,is_vlog) values
('50000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001',2,'L2',now()-interval '2 days',false),
('50000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000001',3,'Vlog',now()-interval '1 day',true),
('50000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000001',4,'L4',now()-interval '1 day',false);
insert into public.class_assignments(id,class_id,session_id,title) values
('60000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','Pending'),
('60000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','Locked'),
('60000000-0000-4000-8000-000000000005','30000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','Still open');
insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points) values('70000000-0000-4000-8000-000000000004','60000000-0000-4000-8000-000000000003',1,'written','Pending',1);
update public.class_assignments set opened_at=now()-interval '96 hours',due_at=now()-interval '24 hours' where id in ('60000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000002','60000000-0000-4000-8000-000000000003');
update public.class_assignments set opened_at=now(),due_at=now()+interval '72 hours' where id='60000000-0000-4000-8000-000000000005';
insert into public.classes(id,branch_id,course_version_id,name) values('30000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Empty overview class');
insert into public.class_teachers values('30000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002"}',true);
select public.submit_assignment('60000000-0000-4000-8000-000000000001','{"70000000-0000-4000-8000-000000000001":"1","70000000-0000-4000-8000-000000000002":"Wrong"}');
select public.submit_assignment('60000000-0000-4000-8000-000000000003','{"70000000-0000-4000-8000-000000000004":"Await grade"}');
reset role;
update public.submission_answers set earned_points=0 where question_id='70000000-0000-4000-8000-000000000002';
insert into public.attendance_windows(id,class_id,session_id,opened_by,opened_at,closes_at)
select ('80000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'30000000-0000-4000-8000-000000000001',('50000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'00000000-0000-4000-8000-000000000001',now()-interval '4 hours',now()-interval '1 hour' from unnest(array[1,2,4])i;
insert into public.attendance_window_members(window_id,class_id,enrollment_id) select id,class_id,'40000000-0000-4000-8000-000000000001' from public.attendance_windows where class_id='30000000-0000-4000-8000-000000000001';
insert into public.attendance_records(enrollment_id,session_id,class_id,window_id,checked_at) values('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000001','80000000-0000-4000-8000-000000000004',now()-interval '3 hours');
insert into public.attendance_feedback values('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000001',1,1);
insert into public.student_care_records(class_id,enrollment_id,actor_id,actor_name,request_id,visit_number,ratings) values
('30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','Test teacher','90000000-0000-4000-8000-000000000001',1,array[1,1,1,1,1]::smallint[]),
('30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','Test teacher','90000000-0000-4000-8000-000000000002',2,array[3,3,3,3,3]::smallint[]);

insert into public.platform_admins(user_id) values('00000000-0000-4000-8000-000000000001');
insert into public.branches(id,name) values('10000000-0000-4000-8000-000000000002','Empty admin branch');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001"}',true);
do $$declare j jsonb;b jsonb;e jsonb;m date;begin
 m:=date_trunc('month',now() at time zone 'Asia/Ho_Chi_Minh')::date;
 j:=public.admin_dashboard_report(m);
 select x into b from jsonb_array_elements(j->'branches')x where x->>'id'='10000000-0000-4000-8000-000000000001';
 select x into e from jsonb_array_elements(j->'branches')x where x->>'id'='10000000-0000-4000-8000-000000000002';
 if b->>'classes'<>'3' or b->>'enrolled'<>'3' or b->>'active'<>'2' or b->>'withdrawn'<>'1' then raise exception 'Wrong counts %',b;end if;
 if b->>'absences'<>'2' or b->>'missing'<>'2' or b->>'taught'<>'3' or b->>'attention'<>'1' then raise exception 'Wrong learning %',b;end if;
 if abs((b->>'absence_percent')::numeric-100.0*2/3)>.0001 or abs((b->>'missing_percent')::numeric-100.0*2/3)>.0001 then raise exception 'Wrong sheet percentages';end if;
 if b->>'care_visits'<>'2' or b->>'feedback_teacher'<>'1' or b->>'feedback_ecorp'<>'1' then raise exception 'Fanout in care/feedback';end if;
 if b->>'care_qlcl' is not null or b->>'care_under_four' is not null or b->>'feedback_resolved' is not null then raise exception 'Invented metrics';end if;
 if e->>'classes'<>'0' or e->>'absence_percent' is not null or e->>'care_qlcl' is not null then raise exception 'Wrong empty branch';end if;
 if j::text like '%Test student%' or j::text like '%Await grade%' or j::text like '%answer_keys%' then raise exception 'Private detail leak';end if;
 j:=public.admin_dashboard_report((m+interval '2 months')::date);
 select x into b from jsonb_array_elements(j->'branches')x where x->>'id'='10000000-0000-4000-8000-000000000001';
 if b->>'care_visits'<>'0' or b->>'missing'<>'0' or b->>'absences'<>'0' or b->>'absence_percent' is not null then raise exception 'Period filter failed';end if;
 begin perform public.admin_dashboard_report(m+1);raise exception 'Invalid month accepted';exception when invalid_parameter_value then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002"}',true);
do $$begin
 begin perform public.admin_dashboard_report('2026-12-01');raise exception 'Student report allowed';exception when insufficient_privilege then null;end;
 begin perform private.admin_dashboard_report('2026-12-01');raise exception 'Student private report allowed';exception when insufficient_privilege then null;end;
end$$;
reset role;
delete from public.platform_admins where user_id='00000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001"}',true);
do $$begin begin perform public.admin_dashboard_report('2026-12-01');raise exception 'Teacher report allowed';exception when insufficient_privilege then null;end;end$$;
reset role;
do $$begin if has_function_privilege('anon','public.admin_dashboard_report(date)','execute') or has_function_privilege('anon','private.admin_dashboard_report(date)','execute') then raise exception 'Anon report allowed';end if;end$$;
rollback;
select 'Admin report counts, period, empty states, sheet percentages and role boundaries passed' as result;
