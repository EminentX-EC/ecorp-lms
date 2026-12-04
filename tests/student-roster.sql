-- Transactional integration tests; synthetic identities and all records roll back.
begin;
insert into auth.users(id,email) values ('00000000-0000-4000-8000-000000000001','teacher@roster.invalid'),('00000000-0000-4000-8000-000000000002','current@roster.invalid'),('00000000-0000-4000-8000-000000000003','existing@roster.invalid'),('00000000-0000-4000-8000-000000000004','new@roster.invalid');
insert into public.profiles(id,full_name) values ('00000000-0000-4000-8000-000000000001','Test teacher'),('00000000-0000-4000-8000-000000000002','Test student'),('00000000-0000-4000-8000-000000000003','Other student');
insert into public.branches(id,name) values ('10000000-0000-4000-8000-000000000001','Test branch');
insert into public.course_versions(id,title,policy_id) values ('20000000-0000-4000-8000-000000000001','Standard test','standard-v1'),('20000000-0000-4000-8000-000000000002','Elementary test','elementary-v1');
insert into public.classes(id,branch_id,course_version_id,name) values ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Test class'),('30000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002','Other class');
insert into public.class_teachers values ('30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001');
insert into public.enrollments(id,class_id,student_id) values ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'),('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$declare r jsonb;begin
r:=public.student_import_preview('30000000-0000-4000-8000-000000000001','[{"full_name":"New","email":"fresh@roster.invalid"},{"full_name":"Existing","email":" EXISTING@roster.invalid "},{"full_name":"Current","email":"current@roster.invalid"},{"full_name":"Staff","email":"teacher@roster.invalid"}]');
if r#>>'{0,status}' is distinct from 'new_account' or r#>>'{1,status}' is distinct from 'existing_account' or r#>>'{2,status}' is distinct from 'already_in_class' or r#>>'{3,status}' is distinct from 'staff_account' then raise exception 'Wrong preview states: %',r;end if;
begin perform public.student_import_lookup('00000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','existing@roster.invalid');raise exception 'Direct lookup allowed';exception when insufficient_privilege then null;end;
begin perform public.student_import_preview('30000000-0000-4000-8000-000000000002','[{"full_name":"New","email":"fresh@roster.invalid"}]');raise exception 'Cross-class preview allowed';exception when insufficient_privilege then null;end;
end$$;
reset role;
set local role service_role;
do $$declare r jsonb;student jsonb:='{"full_name":"Do not overwrite","email":"existing@roster.invalid","phone":"0999999999","gender":"female","birth_year":2005}';begin
r:=public.student_import_commit('00000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','80000000-0000-4000-8000-000000000001',student,'00000000-0000-4000-8000-000000000003');if r->>'status' is distinct from 'added' then raise exception 'Existing account not enrolled';end if;
perform public.student_import_commit('00000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','80000000-0000-4000-8000-000000000001',student,'00000000-0000-4000-8000-000000000003');
r:=public.student_import_commit('00000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','80000000-0000-4000-8000-000000000002','{"full_name":"New learner","email":"new@roster.invalid","phone":"0901234567","gender":"male","birth_year":2005,"parent_name":"Test Parent","parent_phone":"0909876543"}','00000000-0000-4000-8000-000000000004');if r->>'status' is distinct from 'added' then raise exception 'New learner not enrolled';end if;
r:=public.student_import_commit('00000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','80000000-0000-4000-8000-000000000003','{"full_name":"Current","email":"current@roster.invalid"}','00000000-0000-4000-8000-000000000002');if r->>'status' is distinct from 'already_in_class' then raise exception 'Duplicate enrollment not detected';end if;
begin perform public.student_import_commit('00000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002','80000000-0000-4000-8000-000000000004',student,'00000000-0000-4000-8000-000000000003');raise exception 'Cross-class commit allowed';exception when insufficient_privilege then null;end;
begin perform public.student_import_commit('00000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','80000000-0000-4000-8000-000000000005','{"full_name":"Staff","email":"teacher@roster.invalid"}','00000000-0000-4000-8000-000000000001');raise exception 'Staff enrolled';exception when insufficient_privilege then null;end;
end$$;
reset role;
do $$begin
if (select full_name from public.profiles where id='00000000-0000-4000-8000-000000000003')<>'Other student' then raise exception 'Existing profile overwritten';end if;
if (select phone from public.profiles where id='00000000-0000-4000-8000-000000000004')<>'0901234567' then raise exception 'New metadata missing';end if;
if (select count(*) from public.enrollments where class_id='30000000-0000-4000-8000-000000000001' and student_id='00000000-0000-4000-8000-000000000003')<>1 then raise exception 'Duplicate enrollment';end if;
if (select count(*) from public.audit_logs where event='student_enrolled' and class_id='30000000-0000-4000-8000-000000000001')<>2 then raise exception 'Duplicate/missing audit';end if;
end$$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$declare r jsonb;begin r:=public.teacher_class_panel('30000000-0000-4000-8000-000000000001','roster');if not exists(select 1 from jsonb_array_elements(r->'students') s where s->>'email'='existing@roster.invalid') then raise exception 'Roster email missing';end if;end$$;
do $$declare roster jsonb;begin
 roster := public.teacher_class_panel('30000000-0000-4000-8000-000000000001','roster');
 assert exists(select 1 from jsonb_array_elements(roster->'students') student
  where student->>'parent_name'='Test Parent' and student->>'parent_phone'='0909876543');
 perform public.update_student_details_with_parent(
  '30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004',
  'New learner','0901234567','male',2005,'active','Test Parent','0912345678');
 roster := public.teacher_class_panel('30000000-0000-4000-8000-000000000001','roster');
 assert exists(select 1 from jsonb_array_elements(roster->'students') student
  where student->>'parent_phone'='0912345678');
 begin
  perform public.update_student_details_with_parent(
   '30000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003',
   'Other student','','male',null,'active','Blocked','0912345678');
  raise exception 'Parent contact changed across class scope';
 exception when insufficient_privilege then null; end;
end$$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$begin begin perform public.student_import_preview('30000000-0000-4000-8000-000000000001','[{"full_name":"New","email":"fresh@roster.invalid"}]');raise exception 'Student preview allowed';exception when insufficient_privilege then null;end;end$$;
rollback;
select 'student roster: preview, role scope, enrollment reuse, profile preservation, retry and email passed' as result;
