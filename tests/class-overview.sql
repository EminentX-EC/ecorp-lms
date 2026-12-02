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
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001"}',true);
do $$declare j jsonb;o jsonb;begin
 j:=public.teacher_class_panel('30000000-0000-4000-8000-000000000003','overview');
 if j#>>'{overview,students,active}' is distinct from '0' or j#>>'{overview,homework,total}' is distinct from '0' or jsonb_array_length(j#>'{overview,followUp}')<>0 then raise exception 'Wrong empty class';end if;
 j:=public.teacher_class_panel('30000000-0000-4000-8000-000000000001','overview');o:=j->'overview';
 if o#>>'{students,enrolled}' is distinct from '2' or o#>>'{students,active}' is distinct from '1' or o#>>'{students,withdrawn}' is distinct from '1' or o#>>'{students,attention}' is distinct from '1' then raise exception 'Wrong enrollment stats %',o;end if;
 if o#>>'{homework,total}' is distinct from '5' or o#>>'{homework,missing}' is distinct from '2' or o#>>'{homework,notSubmitted}' is distinct from '1' or o#>>'{homework,notPassed}' is distinct from '1' or o#>>'{homework,pending}' is distinct from '1' or o#>>'{homework,locked}' is distinct from '1' then raise exception 'Wrong homework stats %',o;end if;
 if o#>>'{attendance,present}' is distinct from '1' or o#>>'{attendance,absent}' is distinct from '2' or o#>>'{attendance,frequentAbsentees}' is distinct from '1' then raise exception 'Wrong attendance %',o;end if;
 if o#>>'{care,visits}' is distinct from '2' or o#>>'{care,dissatisfied}' is distinct from '1' or o#>>'{care,coveredActive}' is distinct from '1' then raise exception 'Care double count %',o;end if;
 if o#>>'{feedback,teacher}' is distinct from '1' or o#>>'{feedback,ecorp}' is distinct from '1' or jsonb_array_length(o->'followUp')<>1 then raise exception 'Wrong feedback/follow up %',o;end if;
 if jsonb_array_length(j->'submissions')<>0 or jsonb_array_length(j->'questions')<>0 then raise exception 'Heavy answers leaked into overview';end if;
 begin perform public.teacher_class_panel('30000000-0000-4000-8000-000000000002','overview');raise exception 'Cross-class overview allowed';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002"}',true);
do $$begin begin perform public.teacher_class_panel('30000000-0000-4000-8000-000000000001','overview');raise exception 'Student overview allowed';exception when insufficient_privilege then null;end;end$$;
reset role;
do $$begin if has_function_privilege('anon','public.teacher_class_panel(uuid,text,uuid)','execute') then raise exception 'Anon overview allowed';end if;if (select provolatile from pg_proc where oid='private.teacher_class_overview(uuid)'::regprocedure)<>'s' then raise exception 'Overview not stable';end if;end$$;
rollback;
select 'Class overview: counts, threshold, empty states, roster history and access passed' as result;
