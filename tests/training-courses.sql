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

do $$
declare actor uuid; teacher uuid; learner uuid; payload jsonb; result jsonb; version_id uuid; cid uuid; bid uuid; tid uuid; duplicate_name text; invalid jsonb; before_n bigint; sid uuid;
begin
 select user_id into actor from public.platform_admins limit 1;
 select user_id into teacher from public.teaching_staff limit 1;
 select student_id into learner from public.enrollments limit 1;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 assert public.training_access();
 payload:=jsonb_build_object('id',gen_random_uuid(),'path',(select id from public.learning_paths order by id limit 1),'courses',jsonb_build_array(jsonb_build_object('name','QA course '||gen_random_uuid(),'total',25,'interval',3,'maximum',4,'policy','standard-v1'),jsonb_build_object('name','QA no vlog '||gen_random_uuid(),'total',10,'interval',0,'maximum',0,'policy','standard-v1')));
 result:=public.create_training_courses(payload);
 assert jsonb_array_length(result)=2;
 assert public.create_training_courses(payload)=result,'retry must preserve identities';
 version_id:=(result->0->>'version_id')::uuid;
 assert (select count(*)=25 from public.course_session_plans where course_version_id=version_id);
 assert (select vlog_lessons=array[3,6,9,12] from public.course_versions where id=version_id);
 assert (select count(*)=4 from public.course_session_plans where course_version_id=version_id and is_vlog);
 assert (select count(*)=0 from public.course_session_plans where course_version_id=(result->1->>'version_id')::uuid and is_vlog);
 assert exists(select 1 from jsonb_array_elements(public.training_catalog()->'courses')c where c->>'version'=version_id::text);
 -- Atomic batches: a later duplicate rolls back its earlier row.
 before_n:=(select count(*)from public.courses);
 invalid:=jsonb_set(payload,'{id}',to_jsonb(gen_random_uuid()));
 invalid:=jsonb_set(invalid,'{courses,0,name}',to_jsonb('QA atomic '||gen_random_uuid()));
 invalid:=jsonb_set(invalid,'{courses,1,name}',payload#>'{courses,0,name}');
 begin perform public.create_training_courses(invalid);raise exception 'duplicate accepted';exception when unique_violation then null;end;
 assert (select count(*)=before_n from public.courses);
 invalid:=jsonb_set(jsonb_set(payload,'{id}',to_jsonb(gen_random_uuid())),'{courses,0,maximum}','10');
 begin perform public.create_training_courses(invalid);raise exception 'invalid vlog accepted';exception when invalid_parameter_value then null;end;
 -- A new class uses the central plan without any preceding class for that version.
 select id into bid from public.branches limit 1;
 select user_id into tid from public.teaching_staff where not exists(select 1 from public.class_teachers t join public.classes c on c.id=t.class_id where t.teacher_id=teaching_staff.user_id and c.deleted_at is null and c.archived_at is null and c.schedule_days&&array[1,3,5] and c.start_time<'16:00'::time and c.end_time>'14:00'::time)limit 1;
 assert tid is not null,'fixture requires free 14:00 teacher';
 cid:=public.save_managed_class(jsonb_build_object('id',gen_random_uuid(),'is_new',true,'revision',0,'branch_id',bid,'course_version_id',version_id,'teacher_id',tid,'name','QA planned class '||gen_random_uuid(),'starts_on','2026-12-07','schedule_days',jsonb_build_array(1,3,5),'start_time','14:00','end_time','16:00'));
 assert (select count(*)=25 from public.class_sessions where class_id=cid);
 assert (select count(*)=4 from public.class_sessions where class_id=cid and is_vlog);
 -- Content is shared by version and lesson, while reading is scoped by enrollment.
 select id into sid from public.class_sessions where class_id=cid and number=1;
 assert public.training_lesson_document(version_id,1)->>'title'='Lesson 1';
 assert public.save_training_lesson_document(version_id,1,'<p>Shared lesson</p>',0)=1;
 assert public.training_lesson_document(version_id,1)->>'html'='<p>Shared lesson</p>';
 begin
   perform public.save_training_lesson_document(version_id,1,'outdated',0);
   raise exception 'stale content save accepted';
 exception when serialization_failure then null; end;
 insert into public.enrollments(class_id,student_id,status) values(cid,learner,'active');
 perform set_config('request.jwt.claim.sub',learner::text,true);
 assert public.student_lesson_document(cid,sid)='<p>Shared lesson</p>';
 assert public.student_lesson_document('30000000-0000-4000-8000-000000000001',sid) is null;
 perform set_config('request.jwt.claim.sub',teacher::text,true);
 begin
   perform public.save_training_lesson_document(version_id,1,'unauthorized',1);
   raise exception 'teacher without lesson permission wrote content';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 -- Role membership alone never grants authoring.
 delete from public.authoring_grants where user_id=teacher;
 perform set_config('request.jwt.claim.sub',teacher::text,true);
 assert not public.training_access();
 begin perform public.create_training_courses(payload);raise exception 'teacher without grant accepted';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 insert into public.authoring_grants(user_id,granted_by)values(teacher,actor);
 perform set_config('request.jwt.claim.sub',teacher::text,true);
 assert public.training_access();
 assert jsonb_array_length(public.training_catalog()->'courses')>0;
 invalid:=jsonb_set(jsonb_set(payload,'{id}',to_jsonb(gen_random_uuid())),'{courses}',jsonb_build_array(jsonb_build_object('name','QA delegated '||gen_random_uuid(),'total',6,'interval',3,'maximum',2,'policy','standard-v1')));
 assert jsonb_array_length(public.create_training_courses(invalid))=1;
 perform set_config('request.jwt.claim.sub',learner::text,true);
 assert not public.training_access();
 begin perform public.training_catalog();raise exception 'student catalog access accepted';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub','',true);
 assert not public.training_access();
 assert not has_function_privilege('anon','public.create_training_courses(jsonb)','EXECUTE');
 assert not has_table_privilege('authenticated','public.course_session_plans','INSERT');
end$$;
rollback;
