begin;
insert into auth.users(id,email) values
 ('fa000000-0000-4000-8000-000000000001','exercise-admin@example.test'),
 ('fa000000-0000-4000-8000-000000000002','exercise-teacher@example.test'),
 ('fa000000-0000-4000-8000-000000000003','exercise-student@example.test');
insert into public.profiles(id,full_name) values
 ('fa000000-0000-4000-8000-000000000001','Exercise Admin'),
 ('fa000000-0000-4000-8000-000000000002','Exercise Teacher'),
 ('fa000000-0000-4000-8000-000000000003','Exercise Student');
insert into public.platform_admins(user_id)values('fa000000-0000-4000-8000-000000000001');
insert into public.teaching_staff(user_id)values('fa000000-0000-4000-8000-000000000002');

do $$
declare
  admin constant uuid := 'fa000000-0000-4000-8000-000000000001';
  teacher constant uuid := 'fa000000-0000-4000-8000-000000000002';
  student constant uuid := 'fa000000-0000-4000-8000-000000000003';
  vid uuid;
  other uuid;
  audio text;
  draft constant jsonb := '{"parts":[{"id":"draft"}]}'::jsonb;
  version_numbers jsonb;
begin
  perform set_config('request.jwt.claim.sub',admin::text,true);
  version_numbers := public.create_training_courses(jsonb_build_object(
    'id',gen_random_uuid(),'path',(select id from public.learning_paths order by id limit 1),
    'courses',jsonb_build_array(
      jsonb_build_object('name','Exercise draft QA','total',2,'interval',0,'maximum',0,'policy','standard-v1'),
      jsonb_build_object('name','Exercise scope QA','total',2,'interval',0,'maximum',0,'policy','standard-v1')
    )));
  vid := (version_numbers->0->>'version_id')::uuid;
  other := (version_numbers->1->>'version_id')::uuid;
  audio := vid::text || '/1/' || gen_random_uuid()::text || '.mp3';

  assert public.training_exercise_document(vid,1)->>'revision' = '0';
  assert private.can_access_exercise_audio(audio);
  assert not private.can_access_exercise_audio(replace(audio, '/1/', '/9/'));
  assert not private.can_access_exercise_audio('------------------------------------/1/' || gen_random_uuid() || '.mp3');
  assert public.save_training_exercise_document(vid,1,draft,0)=1;
  assert public.training_exercise_document(vid,1)->'document'=draft;
  begin
    perform public.save_training_exercise_document(vid,1,'{"parts":[]}',0);
    raise exception 'duplicate draft replaced current work';
  exception when serialization_failure then null; end;
  begin
    perform public.save_training_exercise_document(vid,9,draft,0);
    raise exception 'missing lesson accepted';
  exception when invalid_parameter_value then null; end;

  perform set_config('request.jwt.claim.sub',teacher::text,true);
  begin
    perform public.training_exercise_document(vid,1);
    raise exception 'teacher without authoring rights could read keys';
  exception when insufficient_privilege then null; end;
  assert not private.can_access_exercise_audio(audio);

  insert into public.user_permission_grants(user_id,code,scope_type,course_version_id)
  values (teacher,'course.view','course',vid), (teacher,'exercise.write','course',vid);
  assert public.training_exercise_document(vid,1)->'document'=draft;
  assert public.save_training_exercise_document(vid,1,'{"parts":[]}',1)=2;
  assert private.can_access_exercise_audio(audio);
  begin
    perform public.save_training_exercise_document(other,1,draft,0);
    raise exception 'delegated teacher could save in another course';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claim.sub',student::text,true);
  begin
    perform public.training_exercise_document(vid,1);
    raise exception 'student could read author drafts';
  exception when insufficient_privilege then null; end;
  assert not private.can_access_exercise_audio(audio);
  assert not has_table_privilege('authenticated','private.training_exercise_drafts','SELECT');
  assert not has_function_privilege('anon','public.training_exercise_document(uuid,integer)','EXECUTE');
  assert (select not public from storage.buckets where id='exercise-audio');
end$$;
rollback;
