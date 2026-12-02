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

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001"}',true);
select public.open_attendance('30000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002"}',true);
do $$declare wid uuid; r jsonb;begin
 select id into wid from public.attendance_windows where class_id='30000000-0000-4000-8000-000000000001';
 begin perform public.check_in(wid);raise exception 'FAIL legacy bypass';exception when raise_exception then if sqlerrm='FAIL legacy bypass' then raise;end if;end;
 begin perform public.check_in_with_feedback(wid,null,1::smallint);raise exception 'FAIL missing feedback';exception when invalid_parameter_value then null;end;
 if exists(select 1 from public.attendance_records) then raise exception 'FAIL partial attendance';end if;
 r:=public.check_in_with_feedback(wid,3::smallint,1::smallint);
 if r->>'teacher_rating'<>'3' or r->>'ecorp_rating'<>'1' then raise exception 'FAIL saved ratings';end if;
 r:=public.check_in_with_feedback(wid,1::smallint,2::smallint);
 if r->>'teacher_rating'<>'3' or (select count(*) from public.attendance_records)<>1 or (select count(*) from public.attendance_feedback)<>1 then raise exception 'FAIL duplicate/changed feedback';end if;
 if jsonb_array_length(public.student_attendance_options())<1 then raise exception 'FAIL own options';end if;
 begin insert into public.attendance_feedback values('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001',2,2);raise exception 'FAIL direct insert';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003"}',true);
do $$begin if exists(select 1 from public.attendance_feedback) then raise exception 'FAIL other student feedback';end if;
 begin perform public.check_in_with_feedback((select id from public.attendance_windows limit 1),2::smallint,2::smallint);raise exception 'FAIL other class';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001"}',true);
do $$declare j jsonb;begin
 if (select count(*) from public.attendance_feedback)<>1 then raise exception 'FAIL teacher scope';end if;
 j:=public.teacher_class_panel('30000000-0000-4000-8000-000000000001','attendance');
 if jsonb_array_length(j->'attendanceFeedback')<>1 then raise exception 'FAIL feedback snapshot';end if;
end$$;
reset role;
do $$begin
 begin update public.attendance_feedback set teacher_rating=1;raise exception 'FAIL immutable feedback';exception when insufficient_privilege then null;end;
end$$;
set local role anon;
do $$begin
 if has_function_privilege('anon','public.check_in_with_feedback(uuid,smallint,smallint)','execute') then raise exception 'FAIL anon';end if;
end$$;
rollback;
select 'attendance feedback passed' as result;
