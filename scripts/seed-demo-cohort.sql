-- Synthetic demo cohort only; run as trusted operator after provisioning the
-- eight fixed Auth accounts through the Admin API. No credentials in this file.
-- Existing records are preserved. The completion marker makes reruns no-ops.
begin;
create or replace function pg_temp.demo_id(label text) returns uuid language sql immutable as $$select md5('ecorp-demo-20261130:'||label)::uuid$$;
create or replace function pg_temp.demo_actor(uid uuid) returns void language plpgsql as $$begin
  perform set_config('request.jwt.claim.sub',uid::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',uid,'role','authenticated')::text,true);
end$$;
do $$
declare
  bid uuid := pg_temp.demo_id('branch');
  vid uuid; cid uuid; lid uuid; sid uuid; aid uuid; eid uuid; q1 uuid; q2 uuid; q3 uuid;
  sid_submit uuid; answer_id uuid; actor uuid; teacher uuid; learner uuid;
  i integer; j integer; h integer; k text; label text; vals jsonb; answers jsonb;
  titles text[] := array['Who are you?','Daily routines','Food and drink','My neighbourhood','Family and friends','Study and work','Travel plans','Health and lifestyle','Shopping','The environment','Technology','Culture','Education','Future goals','Review and next steps'];
begin
  perform pg_advisory_xact_lock(hashtext('ecorp-demo-20261130'));
  if exists(select 1 from public.audit_logs where event='demo_cohort_20261130_ready') then return;end if;
  if (select count(*) from auth.users where email in ('admin.ecorp.demo@example.com','qlcl.ecorp.demo@example.com','gv1.ecorp.demo@example.com','gv2.ecorp.demo@example.com','hv1.ecorp.demo@example.com','hv2.ecorp.demo@example.com','hv3.ecorp.demo@example.com','hv4.ecorp.demo@example.com') and raw_app_meta_data->>'ecorp_demo_cohort'='20261130' and email_confirmed_at is not null)<>8 then raise exception 'Provision and verify all eight demo identities first';end if;
  insert into public.branches(id,name) values(bid,'ECORP · DEMO Testing');
  for k,label in select * from (values
    ('admin','Demo Admin'),('qlcl','Demo QLCL'),('gv1','Demo GV Lan Anh'),('gv2','Demo GV Minh Khoa'),
    ('hv1','Demo Nguyễn Minh Đức'),('hv2','Demo Trần Thu Hà'),('hv3','Demo Lê Hoàng Nam'),('hv4','Demo Phạm Ngọc Mai')
  ) x(key,name) loop
    select id into actor from auth.users where email=k||'.ecorp.demo@example.com';
    insert into public.profiles(id,full_name) values(actor,label);
    if k='admin' then insert into public.platform_admins values(actor);end if;
    if k='qlcl' then insert into public.branch_managers values(bid,actor);end if;
    if k in ('qlcl','gv1','gv2') then insert into public.branch_staff values(bid,actor);end if;
    insert into public.audit_logs(actor_id,event,entity_id,after_value) values(null,'synthetic_demo_identity_linked',actor,jsonb_build_object('cohort','20261130','key',k));
  end loop;
  -- Immutable course versions, with Elementary's distinct confirmed policy.
  insert into public.course_versions(id,title,policy_id) values
    (pg_temp.demo_id('ielts'),'IELTS Foundation','standard-v1'),
    (pg_temp.demo_id('level0'),'Level 0: Starter','standard-v1'),
    (pg_temp.demo_id('level1'),'Level 1: Elementary','elementary-v1'),
    (pg_temp.demo_id('level2'),'Level 2: Pre-Intermediate','standard-v1');
  -- 2 active classes; 3 separate historical classes shared by the 4 learners.
  for i in 1..5 loop
    vid:=pg_temp.demo_id(case when i<=2 then 'ielts' else 'level'||(i-3) end);
    cid:=pg_temp.demo_id('class-'||i);
    label:=case when i<=2 then 'IELTS-DEMO-0'||i else 'HISTORY-DEMO-L'||(i-3) end;
    insert into public.classes(id,branch_id,course_version_id,name) values(cid,bid,vid,label);
    if i<=2 then
      select id into teacher from auth.users where email='gv'||i||'.ecorp.demo@example.com';
      insert into public.class_teachers values(cid,teacher);
    end if;
    for j in 1..15 loop
      lid:=pg_temp.demo_id('curriculum-'||vid||'-'||j);
      insert into public.curriculum_lessons(id,course_version_id,title) values(lid,vid,titles[j]) on conflict(id) do nothing;
      sid:=pg_temp.demo_id('session-'||i||'-'||j);
      insert into public.class_sessions(id,class_id,curriculum_lesson_id,number,title,starts_at)
      values(sid,cid,lid,j,titles[j],case when i<=2 then timestamptz '2026-11-30 18:30:00+07'+(j-1)*interval '2 days' else timestamptz '2026-02-01 18:30:00+07'+(i-3)*interval '3 months'+(j-1)*interval '2 days' end);
      if i<=2 and j>4 then continue;end if;
      aid:=pg_temp.demo_id('assignment-'||i||'-'||j);
      insert into public.class_assignments(id,class_id,session_id,title) values(aid,cid,sid,'Lesson '||j||' · Vocabulary & Writing · DEMO');
      q1:=pg_temp.demo_id('question-'||i||'-'||j||'-1');q2:=pg_temp.demo_id('question-'||i||'-'||j||'-2');q3:=pg_temp.demo_id('question-'||i||'-'||j||'-3');
      insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points,options) values
        (q1,aid,1,'quiz','Choose the correct greeting for the morning.',2,'["Good morning!","Good night!","Goodbye!"]'),
        (q2,aid,2,'quiz','Complete the sentence: She ___ a teacher.',3,'["am","is","are"]'),
        (q3,aid,3,'written','Write 3–5 sentences to introduce yourself and describe how you practise English.',5,null);
      insert into private.answer_keys values(q1,0),(q2,1);
    end loop;
    for h in 1..4 loop
      if i<=2 and ((h<=2 and i=2) or (h>=3 and i=1)) then continue;end if;
      select id into learner from auth.users where email='hv'||h||'.ecorp.demo@example.com';
      eid:=pg_temp.demo_id('enrollment-'||i||'-'||h);
      insert into public.enrollments(id,class_id,student_id) values(eid,cid,learner);
    end loop;
  end loop;
  -- Historical grades are produced by the same submit/grade/publish RPCs as
  -- real work, never by inserting a computed Lesson or final score directly.
  select id into actor from auth.users where email='qlcl.ecorp.demo@example.com';
  for i in 3..5 loop
    cid:=pg_temp.demo_id('class-'||i);
    for j in 1..15 loop
      aid:=pg_temp.demo_id('assignment-'||i||'-'||j);
      perform pg_temp.demo_actor(actor);
      perform public.open_assignment(aid);
      for h in 1..4 loop
        select id into learner from auth.users where email='hv'||h||'.ecorp.demo@example.com';
        perform pg_temp.demo_actor(learner);
        answers:=jsonb_build_object(pg_temp.demo_id('question-'||i||'-'||j||'-1')::text,'0',pg_temp.demo_id('question-'||i||'-'||j||'-2')::text,'1',pg_temp.demo_id('question-'||i||'-'||j||'-3')::text,'My name is Demo Student '||h||'. I study English at ECORP. I practise reading and listening every day.');
        sid_submit:=public.submit_assignment(aid,answers);
        select id into answer_id from public.submission_answers where submission_id=sid_submit and question_id=pg_temp.demo_id('question-'||i||'-'||j||'-3');
        perform pg_temp.demo_actor(actor);
        perform public.grade_written(answer_id,3+mod(i+j+h,3));
      end loop;
      -- Give synthetic history a coherent past submission/window timeline.
      update public.class_assignments a set opened_at=s.starts_at,due_at=s.starts_at+interval '72 hours' from public.class_sessions s where a.id=aid and s.id=a.session_id;
      update public.submissions set submitted_at=(select opened_at+interval '1 hour' from public.class_assignments where id=aid) where assignment_id=aid;
    end loop;
    for h in 1..4 loop
      eid:=pg_temp.demo_id('enrollment-'||i||'-'||h);
      vals:=jsonb_build_object('mid',7+h*0.3,'final',7.5+h*0.2);
      if i=4 then vals:=vals||jsonb_build_object('exp1',7,'exp2',8,'exp3',7.5,'exp4',8.5);end if;
      perform pg_temp.demo_actor(actor);
      perform public.save_assessments(eid,vals);
      perform public.publish_scores(eid);
      update public.enrollments set status='completed',status_changed_at=clock_timestamp() where id=eid;
    end loop;
    update public.classes set archived_at=clock_timestamp() where id=cid;
  end loop;
  -- Current class fixtures: L1 submitted (two awaiting grading, one completed,
  -- one below 50%); L2 unopened; L3 expired; L4 open for hands-on testing.
  for i in 1..2 loop
    select id into teacher from auth.users where email='gv'||i||'.ecorp.demo@example.com';
    perform pg_temp.demo_actor(teacher);
    perform public.open_assignment(pg_temp.demo_id('assignment-'||i||'-1'));
    perform public.open_assignment(pg_temp.demo_id('assignment-'||i||'-3'));
    perform public.open_assignment(pg_temp.demo_id('assignment-'||i||'-4'));
    -- One stable timestamp preserves the exact 72-hour CHECK constraint.
    update public.class_assignments set opened_at=now()-interval '96 hours',due_at=now()-interval '24 hours' where id=pg_temp.demo_id('assignment-'||i||'-3');
    for h in (i*2-1)..(i*2) loop
      select id into learner from auth.users where email='hv'||h||'.ecorp.demo@example.com';
      perform pg_temp.demo_actor(learner);
      aid:=pg_temp.demo_id('assignment-'||i||'-1');
      answers:=jsonb_build_object(pg_temp.demo_id('question-'||i||'-1-1')::text,case when h=4 then '2' else '0' end,pg_temp.demo_id('question-'||i||'-1-2')::text,case when h=4 then '0' else '1' end,pg_temp.demo_id('question-'||i||'-1-3')::text,'I am a demo learner. I want to improve my English. I practise every evening.');
      sid_submit:=public.submit_assignment(aid,answers);
      if h in(1,4) then
        select id into answer_id from public.submission_answers where submission_id=sid_submit and question_id=pg_temp.demo_id('question-'||i||'-1-3');
        perform pg_temp.demo_actor(teacher);
        perform public.grade_written(answer_id,case when h=1 then 4 else 2 end);
      end if;
    end loop;
  end loop;
  select id into actor from auth.users where email='admin.ecorp.demo@example.com';
  insert into public.audit_logs(actor_id,event,entity_id,after_value) values(actor,'demo_cohort_20261130_ready',bid,jsonb_build_object('accounts',8,'active_classes',2,'students',4,'completed_courses_per_student',3));
end$$;
commit;
