-- Transactional integration tests; synthetic identities and all records roll back.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into public.profiles(id,full_name) values ('00000000-0000-4000-8000-000000000001','Test teacher'),('00000000-0000-4000-8000-000000000002','Test student'),('00000000-0000-4000-8000-000000000003','Other student');
insert into public.branches(id,name) values ('10000000-0000-4000-8000-000000000001','Test branch');
insert into public.course_versions(id,title,policy_id) values ('20000000-0000-4000-8000-000000000001','Standard test','standard-v1'),('20000000-0000-4000-8000-000000000002','Elementary test','elementary-v1');
insert into public.classes(id,branch_id,course_version_id,name) values ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Test class'),('30000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002','Other class');
insert into public.class_teachers values ('30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001');
insert into public.enrollments(id,class_id,student_id) values ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'),('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003');

insert into public.teaching_staff(user_id)values('00000000-0000-4000-8000-000000000001');
insert into public.platform_admins(user_id)values('00000000-0000-4000-8000-000000000003');
insert into public.branches(id,name)values('10000000-0000-4000-8000-000000000002','Other branch');
insert into public.class_sessions(id,class_id,number,title,starts_at,is_vlog)values('50000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001',1,'L1','2020-01-01',false),('50000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001',2,'L2','2030-01-01',true);
insert into public.lesson_templates(id,course_version_id,template_key,title,content)values('60000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','lifecycle-fixture','Fixture','{}');
insert into public.class_assignments(id,class_id,session_id,title,template_id)values('61000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','Fixture','60000000-0000-4000-8000-000000000001');
insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points,options,ui_key)values('70000000-0000-4000-8000-000000000001','61000000-0000-4000-8000-000000000001',1,'quiz','Question',1,'["A","B"]','q1');
insert into private.answer_keys values('70000000-0000-4000-8000-000000000001',0);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $$declare p jsonb;cid uuid;opts jsonb;begin
 opts:=public.class_management_options();if not(opts->'teachers'@>'[{"id":"00000000-0000-4000-8000-000000000001"}]')then raise exception 'Teacher choices missing';end if;
 p:='{"id":"30000000-0000-4000-8000-000000000009","is_new":true,"revision":0,"branch_id":"10000000-0000-4000-8000-000000000001","course_version_id":"20000000-0000-4000-8000-000000000001","teacher_id":"00000000-0000-4000-8000-000000000001","name":"New lifecycle class","starts_on":"2030-01-01","start_time":"17:30","end_time":"19:30","schedule_days":[1,3,5]}';
 cid:=public.save_managed_class(p);
 if public.save_managed_class(p)<>cid then raise exception 'Retry not idempotent';end if;
 if(select count(*)from public.class_sessions where class_id=cid)<>2 then raise exception 'Session plan missing';end if;
 if exists(select 1 from public.class_sessions where class_id=cid and extract(isodow from starts_at at time zone'Asia/Ho_Chi_Minh')not in(1,3,5))then raise exception 'Wrong timezone/schedule';end if;
 if(select count(*)from public.class_assignments where class_id=cid and opened_at is null)<>1 then raise exception 'Template assignment missing/auto opened';end if;
 if(select count(*)from public.submissions where class_id=cid)<>0 then raise exception 'Work copied';end if;
 if public.class_list_report()::text like '%correct_option%'then raise exception 'Key leaked';end if;
 p:=p||'{"is_new":false,"schedule_days":[2,4]}';perform public.save_managed_class(p);
 begin perform public.save_managed_class(p);raise exception 'Stale save allowed';exception when serialization_failure then null;end;
 begin perform public.save_managed_class(p||'{"revision":1,"course_version_id":"20000000-0000-4000-8000-000000000002"}');raise exception 'Course changed after plan';exception when invalid_parameter_value then null;end;
end$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$begin begin perform public.class_management_options();raise exception 'Teacher options allowed';exception when insufficient_privilege then null;end;begin perform public.delete_managed_class('30000000-0000-4000-8000-000000000009',1);raise exception 'Teacher delete allowed';exception when insufficient_privilege then null;end;end$$;
reset role;
insert into public.attendance_windows(id,class_id,session_id,opened_by,opened_at,closes_at)select '80000000-0000-4000-8000-000000000001',s.class_id,s.id,'00000000-0000-4000-8000-000000000001',now(),now()+interval '3 hours'from public.class_sessions s where s.class_id='30000000-0000-4000-8000-000000000009'and number=1;
insert into public.branch_managers values('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$declare p jsonb;begin
 if exists(select 1 from jsonb_array_elements(public.class_management_options()->'branches')b where b->>'id'='10000000-0000-4000-8000-000000000002')then raise exception 'Foreign branch option leaked';end if;
 p:='{"id":"30000000-0000-4000-8000-000000000009","is_new":false,"revision":1,"branch_id":"10000000-0000-4000-8000-000000000002","course_version_id":"20000000-0000-4000-8000-000000000001","teacher_id":"00000000-0000-4000-8000-000000000001","name":"New lifecycle class","starts_on":"2030-01-01","start_time":"17:30","end_time":"19:30","schedule_days":[2,4]}';
 begin perform public.save_managed_class(p);raise exception 'Foreign branch move allowed';exception when insufficient_privilege then null;end;
 perform public.delete_managed_class('30000000-0000-4000-8000-000000000009',1);
 if private.can_teach('30000000-0000-4000-8000-000000000009')then raise exception 'Deleted class still teachable';end if;
 if exists(select 1 from jsonb_array_elements(public.class_list_report())v where v->>'id'='30000000-0000-4000-8000-000000000009')then raise exception 'Deleted class still listed';end if;
end$$;
reset role;
do $$begin
 if(select count(*)from public.class_sessions where class_id='30000000-0000-4000-8000-000000000009')<>2 or(select count(*)from public.class_assignments where class_id='30000000-0000-4000-8000-000000000009')<>1 then raise exception 'History deleted';end if;
 if not exists(select 1 from public.attendance_windows where id='80000000-0000-4000-8000-000000000001'and cancelled and closed_at is not null)then raise exception 'Live attendance left open on deleted class';end if;
 if not exists(select 1 from private.answer_keys k join public.assignment_questions q on q.id=k.question_id join public.class_assignments a on a.id=q.assignment_id where a.class_id='30000000-0000-4000-8000-000000000009'and k.correct_option=0)then raise exception 'Template key not instantiated';end if;
 if has_function_privilege('anon','public.save_managed_class(jsonb)','execute')then raise exception 'Anon lifecycle allowed';end if;
end$$;
rollback;
select 'Class lifecycle: scopes, plan/template instantiation, retry, revision and history passed'as result;
