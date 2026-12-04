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
insert into auth.users(id,email)values('00000000-0000-4000-8000-000000000004','care-fixture@example.test'),('00000000-0000-4000-8000-000000000005','quality-fixture@example.test');
insert into public.profiles(id,full_name)values('00000000-0000-4000-8000-000000000004','CSKH fixture'),('00000000-0000-4000-8000-000000000005','QLCL fixture');
insert into public.staff_accounts(user_id,role)values('00000000-0000-4000-8000-000000000001','teacher'),('00000000-0000-4000-8000-000000000003','admin'),('00000000-0000-4000-8000-000000000004','cskh'),('00000000-0000-4000-8000-000000000005','qlcl');
insert into public.staff_scopes(user_id,class_id)values('00000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000001');
insert into public.branch_managers(branch_id,manager_id)values('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
do $$declare d jsonb;begin
 assert jsonb_array_length(public.care_class_list())=1;
 d:=public.care_class_panel('30000000-0000-4000-8000-000000000001');
 assert jsonb_array_length(d->'students')=1;
 assert d->'submissions'='[]'and d->'assessments'='[]'and d->'attendance'='[]';
 begin perform public.care_class_panel('30000000-0000-4000-8000-000000000002');raise exception 'CSKH cross-class allowed';exception when insufficient_privilege then null;end;
 begin perform public.teacher_class_panel('30000000-0000-4000-8000-000000000001','grades');raise exception 'CSKH grade access allowed';exception when insufficient_privilege then null;end;
 begin perform public.open_attendance('30000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001');raise exception 'CSKH attendance allowed';exception when insufficient_privilege then null;end;
 begin perform public.open_assignment('61000000-0000-4000-8000-000000000001');raise exception 'CSKH Unlock allowed';exception when insufficient_privilege then null;end;
 begin perform public.student_import_preview('30000000-0000-4000-8000-000000000001','[]');raise exception 'CSKH enrollment allowed';exception when insufficient_privilege then null;end;
 begin perform public.administration_snapshot();raise exception 'CSKH admin allowed';exception when insufficient_privilege then null;end;
 begin perform public.training_catalog();raise exception 'CSKH training allowed';exception when insufficient_privilege then null;end;
 perform public.record_student_care('30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001',gen_random_uuid(),array[3,3,2,3,3]::smallint[],'Fixture');
 assert(select count(*)=1 from public.student_care_records);
 assert(select count(*)=0 from public.assignment_questions);
 assert(select count(*)=0 from public.attendance_windows);
end$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $$declare revision integer;begin
 assert jsonb_array_length(public.administration_snapshot()->'catalog')>20;
 assert (public.administration_snapshot()->'accounts'->'items'->0)?'legacyBranches';
 assert (public.administration_snapshot()->'accounts'->'items'->0)?'legacyClasses';
 select(public.administration_snapshot()->>'revision')::integer into revision;
 perform public.save_role_permissions(jsonb_build_object('role','teacher','revision',revision,'allowed',jsonb_build_array('class.view','roster.view')));
 begin perform public.save_role_permissions(jsonb_build_object('role','teacher','revision',revision,'allowed','[]'::jsonb));raise exception 'stale role save allowed';exception when serialization_failure then null;end;
 begin perform public.save_role_permissions(jsonb_build_object('role','cskh','revision',revision+1,'allowed',jsonb_build_array('class.delete')));raise exception 'CSKH expanded allowed';exception when invalid_parameter_value then null;end;
 perform public.save_user_permissions(jsonb_build_object('user_id','00000000-0000-4000-8000-000000000001','revision',0,'grants',jsonb_build_array(jsonb_build_object('code','assignment.unlock','scope_type','assigned','course_version_id',null))));
end$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$begin
 assert public.open_assignment('61000000-0000-4000-8000-000000000001')is not null;
 begin perform public.reset_homework('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001',gen_random_uuid());raise exception 'revoked Reset allowed';exception when insufficient_privilege then null;end;
 begin perform public.open_attendance('30000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001');raise exception 'revoked attendance allowed';exception when insufficient_privilege then null;end;
 begin perform public.teacher_class_panel('30000000-0000-4000-8000-000000000001','grades');raise exception 'revoked grade read allowed';exception when insufficient_privilege then null;end;
 begin perform public.administration_snapshot();raise exception 'teacher admin allowed';exception when insufficient_privilege then null;end;
end$$;
reset role;
insert into auth.users(id,email)values('00000000-0000-4000-8000-000000000006','new-person@example.test');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $$declare p jsonb;begin
 p:='{"id":"00000000-0000-4000-8000-000000000006","mode":"create","revision":0,"email":"new-person@example.test","full_name":"New Teacher","phone":"0901234567","gender":"female","birth_year":1998,"role":"teacher","enabled":true,"scopes":[{"branch_id":"10000000-0000-4000-8000-000000000001","class_id":null}]}';
 assert public.save_staff_account(p)='00000000-0000-4000-8000-000000000006';
 begin perform public.save_staff_account(p);raise exception 'reuse without confirmation accepted';exception when invalid_parameter_value then null;end;
 assert not private.actor_scope('00000000-0000-4000-8000-000000000006','30000000-0000-4000-8000-000000000002');
 begin
  perform public.save_staff_account(p||'{"mode":"edit","scopes":[{"branch_id":null,"class_id":"30000000-0000-4000-8000-000000000002"}]}');
  raise exception 'staff form accepted a class assignment';
 exception when invalid_parameter_value then null; end;
 perform public.save_staff_account(p||'{"reuse_existing":true}');
end$$;
reset role;
-- Simulate the assignment written by class management.
insert into public.class_teachers values('30000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000006');
set local role authenticated;
do $$declare p jsonb;begin
 p:='{"id":"00000000-0000-4000-8000-000000000006","mode":"edit","revision":1,"email":"new-person@example.test","full_name":"New Teacher","role":"teacher","enabled":true,"scopes":[{"branch_id":"10000000-0000-4000-8000-000000000002","class_id":null}]}';
 perform public.save_staff_account(p);
 assert exists(select 1 from public.staff_scopes where user_id=(p->>'id')::uuid and branch_id='10000000-0000-4000-8000-000000000002');
 assert not exists(select 1 from public.staff_scopes where user_id=(p->>'id')::uuid and branch_id='10000000-0000-4000-8000-000000000001');
 assert private.actor_scope((p->>'id')::uuid,'30000000-0000-4000-8000-000000000002');
 begin perform public.save_staff_account(p||'{"revision":2,"role":"cskh","scopes":[]}');raise exception 'active teacher reassigned without handoff';exception when invalid_parameter_value then null;end;
 begin perform public.save_staff_account(p||'{"id":"00000000-0000-4000-8000-000000000003"}');raise exception 'self edit accepted';exception when invalid_parameter_value then null;end;
 begin perform public.save_user_permissions('{"user_id":"00000000-0000-4000-8000-000000000004","revision":0,"grants":[{"code":"assignment.unlock","scope_type":"assigned","course_version_id":null}]}');raise exception 'CSKH grant override accepted';exception when invalid_parameter_value then null;end;
 assert not has_function_privilege('authenticated','public.commit_staff_account(uuid,uuid,jsonb)','EXECUTE');
 assert not has_function_privilege('authenticated','public.staff_account_lookup(uuid,text)','EXECUTE');
 assert not has_function_privilege('anon','public.save_role_permissions(jsonb)','EXECUTE');
end$$;
reset role;
update public.staff_accounts set enabled=false where user_id='00000000-0000-4000-8000-000000000004';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
do $$begin
 assert(public.account_context()->>'enabled')::boolean=false;
 assert(select count(*)=0 from public.profiles);
 assert(select count(*)=0 from public.student_care_records);
 begin perform public.record_student_care('30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001',gen_random_uuid(),array[3,3,3,3,3]::smallint[],'Blocked');raise exception 'locked user wrote';exception when insufficient_privilege then null;end;
end$$;
reset role;
-- Scoped content grants do not reveal another course, or turn into a global create grant.
update public.staff_accounts set enabled=true where user_id='00000000-0000-4000-8000-000000000004';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
select public.save_user_permissions('{"user_id":"00000000-0000-4000-8000-000000000001","revision":1,"grants":[{"code":"course.view","scope_type":"course","course_version_id":"20000000-0000-4000-8000-000000000001"}]}');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$begin
 assert private.actor_has(auth.uid(),'course.view',null,'20000000-0000-4000-8000-000000000001');
 assert not private.actor_has(auth.uid(),'course.view',null,'20000000-0000-4000-8000-000000000002');
 assert not private.actor_has(auth.uid(),'course.create');
 begin perform public.open_assignment('61000000-0000-4000-8000-000000000001');raise exception 'removed personal grant still allowed';exception when insufficient_privilege then null;end;
end$$;
reset role;
-- A later class handoff must revoke the former teacher even if a stale scope row exists.
insert into public.staff_scopes(user_id,class_id)values('00000000-0000-4000-8000-000000000006','30000000-0000-4000-8000-000000000002');
delete from public.class_teachers where teacher_id='00000000-0000-4000-8000-000000000006';
do $$begin assert not private.actor_scope('00000000-0000-4000-8000-000000000006','30000000-0000-4000-8000-000000000002');end$$;
rollback;
select 'Administration role permissions, CSKH scope, revocation, staff accounts and account lock passed' as result;
