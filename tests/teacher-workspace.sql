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
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001"}',true);
do $$declare opened timestamptz;begin
 if (select count(*) from public.classes)<>1 then raise exception 'FAIL teacher class read scope';end if;
 if exists(select 1 from public.profiles where id='a1000000-0000-4000-8000-000000000004') then raise exception 'FAIL other learner exposed';end if;
 perform public.update_profile('a1000000-0000-4000-8000-000000000003','Updated learner','0900000000');
 perform public.set_enrollment('a4000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000003','withdrawn');
 if (select status from public.enrollments where id='a5000000-0000-4000-8000-000000000001')<>'withdrawn' then raise exception 'FAIL reversible withdrawal';end if;
 perform public.set_enrollment('a4000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000003','active');
 begin perform public.update_profile('a1000000-0000-4000-8000-000000000004','Forbidden','');raise exception 'FAIL cross-class learner edit';exception when insufficient_privilege then null;end;
 begin perform public.set_enrollment('a4000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000004','withdrawn');raise exception 'FAIL cross-class enrollment edit';exception when insufficient_privilege then null;end;
 begin perform public.open_assignment('a7000000-0000-4000-8000-000000000002');raise exception 'FAIL cross-class opening';exception when insufficient_privilege then null;end;
 perform public.open_assignment('a7000000-0000-4000-8000-000000000001');
 select due_at into opened from public.class_assignments where id='a7000000-0000-4000-8000-000000000001';
 perform public.open_assignment('a7000000-0000-4000-8000-000000000001');
 if (select due_at<>opened or due_at-opened_at<>interval '72 hours' from public.class_assignments where id='a7000000-0000-4000-8000-000000000001') then raise exception 'FAIL opening window';end if;
end$$;
reset role;
do $$begin
 if (select full_name from public.profiles where id='a1000000-0000-4000-8000-000000000003')<>'Updated learner' then raise exception 'FAIL persisted learner edit';end if;
 if not exists(select 1 from public.enrollments where id='a5000000-0000-4000-8000-000000000001' and status='active') then raise exception 'FAIL enrollment identity preserved';end if;
end$$;
rollback;
select 'PASS teacher workspace scope, learner edits, reversible enrollment and opening';
