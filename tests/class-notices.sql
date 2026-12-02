-- Transactional integration tests; synthetic identities and all records roll back.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into public.profiles(id,full_name) values ('00000000-0000-4000-8000-000000000001','Test teacher'),('00000000-0000-4000-8000-000000000002','Test student'),('00000000-0000-4000-8000-000000000003','Other student');
insert into public.branches(id,name) values ('10000000-0000-4000-8000-000000000001','Test branch');
insert into public.course_versions(id,title,policy_id) values ('20000000-0000-4000-8000-000000000001','Standard test','standard-v1'),('20000000-0000-4000-8000-000000000002','Elementary test','elementary-v1');
insert into public.classes(id,branch_id,course_version_id,name) values ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Test class'),('30000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002','Other class');
insert into public.class_teachers values ('30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001');
insert into public.enrollments(id,class_id,student_id) values ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'),('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
insert into public.class_notices(id,class_id,title,body) values('90000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','  Test notice  ','  Class only  ');
do $$begin
 if not exists(select 1 from public.class_notices where author_name='Test teacher' and title='Test notice' and body='Class only' and class_name='Test class') then raise exception 'Missing server sender';end if;
 begin insert into public.class_notices(class_id,title,body) values('30000000-0000-4000-8000-000000000002','Wrong class','Body');raise exception 'Foreign class insert allowed';exception when insufficient_privilege then null;end;
 begin update public.class_notices set title='Changed';raise exception 'Update allowed';exception when insufficient_privilege then null;end;
 begin insert into public.class_notices(id,class_id,title,body,author_id) values(gen_random_uuid(),'30000000-0000-4000-8000-000000000001','Spoof','Body','00000000-0000-4000-8000-000000000002');raise exception 'Spoof allowed';exception when insufficient_privilege then null;end;
end;$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$begin
 if (select count(*) from public.class_notices where id='90000000-0000-4000-8000-000000000001')<>1 then raise exception 'Member cannot read';end if;
 begin insert into public.class_notices(class_id,title,body) values('30000000-0000-4000-8000-000000000001','Student cannot post','Body');raise exception 'Student insert allowed';exception when insufficient_privilege then null;end;
end;$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $$begin if exists(select 1 from public.class_notices where id='90000000-0000-4000-8000-000000000001') then raise exception 'Foreign member sees notice';end if;end;$$;
reset role;
select 'class notices: scope, member read, sender, validation and immutable grants passed' as result;
rollback;
