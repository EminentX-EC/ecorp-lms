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
insert into public.class_notices(id,class_id,title,body) values('90000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','Teacher notice','Body');
do $$begin
 if (select source from public.class_notices where id='90000000-0000-4000-8000-000000000001')<>'Teacher' then raise exception 'Wrong teacher sender';end if;
 begin insert into public.class_notices(class_id,title,body,source)values('30000000-0000-4000-8000-000000000001','Spoof','Body','ECORP');raise exception 'Sender spoof allowed';exception when insufficient_privilege then null;end;
end$$;
reset role;
insert into public.branch_managers(branch_id,manager_id)values('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
insert into public.class_notices(id,class_id,title,body)values('90000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001','QLCL notice','Body');
do $$begin if (select source from public.class_notices where id='90000000-0000-4000-8000-000000000002')<>'Academic Dept' then raise exception 'Wrong QLCL sender';end if;end$$;
reset role;
insert into public.platform_admins(user_id)values('00000000-0000-4000-8000-000000000001');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
insert into public.class_notices(id,class_id,title,body)values('90000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000001','Admin notice','Body');
do $$begin
 if (select source from public.class_notices where id='90000000-0000-4000-8000-000000000003')<>'ECORP' then raise exception 'Wrong admin sender';end if;
 if (select source from public.class_notices where id='90000000-0000-4000-8000-000000000001')<>'Teacher' or (select source from public.class_notices where id='90000000-0000-4000-8000-000000000002')<>'Academic Dept' then raise exception 'Historical source changed after promotion';end if;
 begin update public.class_notices set source='Teacher' where id='90000000-0000-4000-8000-000000000003';raise exception 'Source update allowed';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$begin if (select count(*) from public.class_notices where class_id='30000000-0000-4000-8000-000000000001' and source in ('Teacher','Academic Dept','ECORP'))<>3 then raise exception 'Enrolled student cannot read all sources';end if;end$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $$begin if exists(select 1 from public.class_notices where class_id='30000000-0000-4000-8000-000000000001') then raise exception 'Admin-branded class notice became broadcast';end if;end$$;
reset role;
rollback;
select 'Sender identity: three roles, snapshot, spoof prevention and class scope passed' as result;
