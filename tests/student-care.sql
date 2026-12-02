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

insert into auth.users(id) values ('a1000000-0000-4000-8000-000000000005'),('a1000000-0000-4000-8000-000000000006');
insert into public.profiles(id,full_name) values ('a1000000-0000-4000-8000-000000000005','QLCL fixture'),('a1000000-0000-4000-8000-000000000006','Admin fixture');
insert into public.branch_managers values ('a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000005');
insert into public.platform_admins values ('a1000000-0000-4000-8000-000000000006');
insert into public.branches(id,name) values('a2000000-0000-4000-8000-000000000002','Other branch');
insert into public.classes(id,branch_id,course_version_id,name) values('a4000000-0000-4000-8000-000000000003','a2000000-0000-4000-8000-000000000002','a3000000-0000-4000-8000-000000000001','Other branch class');
insert into public.class_teachers values('a4000000-0000-4000-8000-000000000003','a1000000-0000-4000-8000-000000000002');
insert into public.enrollments(id,class_id,student_id,status) values('a5000000-0000-4000-8000-000000000003','a4000000-0000-4000-8000-000000000003','a1000000-0000-4000-8000-000000000004','active');
insert into auth.users(id) values('a1000000-0000-4000-8000-000000000007');
insert into public.profiles(id,full_name) values('a1000000-0000-4000-8000-000000000007','Reception without care grant');
insert into public.branch_staff values('a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000007');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001"}',true);
do $$declare first_id uuid; retry_id uuid; begin
 first_id:=public.record_student_care('a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000001','a8000000-0000-4000-8000-000000000001',array[3,2,1,3,2]::smallint[],' First note ');
 retry_id:=public.record_student_care('a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000001','a8000000-0000-4000-8000-000000000001',array[3,2,1,3,2]::smallint[],'First note');
 if first_id<>retry_id or (select count(*) from public.student_care_records)<>1 then raise exception 'Retry duplicated'; end if;
 begin perform public.record_student_care('a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000001','a8000000-0000-4000-8000-000000000001',array[1,1,1,1,1]::smallint[],'Changed');raise exception 'Nonce reuse allowed'; exception when invalid_parameter_value then null;end;
 begin perform public.record_student_care('a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000002','a8000000-0000-4000-8000-000000000003',array[3,2,1,3,2]::smallint[],'');raise exception 'Wrong enrollment allowed';exception when invalid_parameter_value then null;end;
 begin perform public.record_student_care('a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000001','a8000000-0000-4000-8000-000000000003',array[3,2,null,3,2]::smallint[],'');raise exception 'Null rating allowed';exception when invalid_parameter_value then null;end;
 begin insert into public.student_care_records default values;raise exception 'Direct insert allowed';exception when insufficient_privilege then null;end;
end;$$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000005"}',true);
select public.record_student_care('a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000001','a8000000-0000-4000-8000-000000000002',array[1,2,3,2,3]::smallint[],'QLCL note');
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001"}',true);
do $$begin if (select count(*) from public.student_care_records)<>2 or (select max(visit_number) from public.student_care_records)<>2 or not exists(select 1 from public.student_care_records where actor_name='QLCL fixture') then raise exception 'Teacher cannot read QLCL history';end if;end;$$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000002"}',true);
do $$begin
 if exists(select 1 from public.student_care_records) then raise exception 'Other teacher leaked records';end if;
 begin perform public.record_student_care('a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000001',gen_random_uuid(),array[1,2,3,2,3]::smallint[],'');raise exception 'Other teacher wrote';exception when insufficient_privilege then null;end;
end;$$;
select public.record_student_care('a4000000-0000-4000-8000-000000000003','a5000000-0000-4000-8000-000000000003','a8000000-0000-4000-8000-000000000004',array[1,2,3,2,3]::smallint[],'Other branch note');
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000005"}',true);
do $$begin
 if (select count(*) from public.student_care_records)<>2 then raise exception 'Manager leaked other branch';end if;
 begin perform public.record_student_care('a4000000-0000-4000-8000-000000000003','a5000000-0000-4000-8000-000000000003',gen_random_uuid(),array[1,2,3,2,3]::smallint[],'');raise exception 'Manager wrote outside branch';exception when insufficient_privilege then null;end;
end;$$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000007"}',true);
do $$begin
 if exists(select 1 from public.student_care_records) then raise exception 'Ungrant staff leaked records';end if;
 begin perform public.record_student_care('a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000001',gen_random_uuid(),array[1,2,3,2,3]::smallint[],'');raise exception 'Ungrant staff wrote';exception when insufficient_privilege then null;end;
end;$$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000003"}',true);
do $$begin
 if exists(select 1 from public.student_care_records) then raise exception 'Student leaked records';end if;
 begin perform public.record_student_care('a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000001',gen_random_uuid(),array[1,2,3,2,3]::smallint[],'');raise exception 'Student wrote';exception when insufficient_privilege then null;end;
end;$$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000006"}',true);
do $$begin
 if (select count(*) from public.student_care_records where class_id in ('a4000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000002','a4000000-0000-4000-8000-000000000003'))<>3 then raise exception 'Admin cannot read';end if;
 begin update public.student_care_records set notes='Edit';raise exception 'Admin edited';exception when insufficient_privilege then null;end;
 begin delete from public.student_care_records;raise exception 'Admin deleted';exception when insufficient_privilege then null;end;
end;$$;
reset role;
do $$begin
 begin update public.student_care_records set notes='Owner edit';raise exception 'Owner edited';exception when sqlstate '55000' then null;end;
 begin delete from public.student_care_records;raise exception 'Owner deleted';exception when sqlstate '55000' then null;end;
 begin truncate public.student_care_records;raise exception 'Owner truncated';exception when sqlstate '55000' then null;end;
 if (select count(*) from public.audit_logs where event='student_care_recorded' and class_id in ('a4000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000002','a4000000-0000-4000-8000-000000000003'))<>3 then raise exception 'Audit/retry mismatch';end if;
end;$$;
set local role anon;
do $$begin
 begin perform public.record_student_care('a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000001',gen_random_uuid(),array[1,2,3,2,3]::smallint[],'');raise exception 'Anonymous wrote';exception when insufficient_privilege then null;end;
end;$$;
reset role;
select 'Immutable care: scope, shared history, validation, retry, ordinal, audit and immutability passed' as result;
rollback;
