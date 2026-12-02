-- Transactional integration tests; synthetic identities and all records roll back.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into public.profiles(id,full_name) values ('00000000-0000-4000-8000-000000000001','Test teacher'),('00000000-0000-4000-8000-000000000002','Test student'),('00000000-0000-4000-8000-000000000003','Other student');
insert into public.branches(id,name) values ('10000000-0000-4000-8000-000000000001','Test branch');
insert into public.course_versions(id,title,policy_id) values ('20000000-0000-4000-8000-000000000001','Standard test','standard-v1'),('20000000-0000-4000-8000-000000000002','Elementary test','elementary-v1');
insert into public.classes(id,branch_id,course_version_id,name) values ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Test class'),('30000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002','Other class');
insert into public.class_teachers values ('30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001');
insert into public.enrollments(id,class_id,student_id) values ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'),('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003');
update public.classes set starts_on='2026-11-30',schedule_days=array[1,3,5],start_time='17:30',end_time='19:30' where id='30000000-0000-4000-8000-000000000001';
update public.profiles set gender='female',phone='private-phone' where id='00000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$declare j jsonb;begin
 select to_jsonb(x) into j from public.student_class_details('30000000-0000-4000-8000-000000000001') x;
 if j->>'starts_on'<>'2026-11-30' or j#>>'{teachers,0,full_name}'<>'Test teacher' or j#>>'{teachers,0,gender}'<>'female' or j->>'start_time'<>'17:30:00' then raise exception 'Class details incorrect';end if;
 if j::text like '%private-phone%' then raise exception 'Contact data exposed';end if;
 if exists(select 1 from public.profiles where id='00000000-0000-4000-8000-000000000001') then raise exception 'Profile RLS broadened';end if;
 if exists(select 1 from public.student_class_details('30000000-0000-4000-8000-000000000002')) then raise exception 'Foreign class metadata exposed';end if;
 if private.student_class_teacher_names('30000000-0000-4000-8000-000000000002')<>'[]'::jsonb then raise exception 'Foreign teacher exposed';end if;
end;$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $$begin if exists(select 1 from public.student_class_details('30000000-0000-4000-8000-000000000001')) then raise exception 'Foreign student sees details';end if;end;$$;
reset role;
select 'student class details: assigned teacher, schedule, start date, membership and privacy passed' as result;
rollback;
