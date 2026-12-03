begin;
do $$
declare actor uuid; teacher uuid; learner uuid; payload jsonb; result jsonb; version_id uuid; cid uuid; bid uuid; tid uuid; duplicate_name text; invalid jsonb; before_n bigint;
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
