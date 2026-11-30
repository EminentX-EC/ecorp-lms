-- Integration verification against the dedicated demo cohort after restoration.
-- All openings/submissions/grading roll back; no learner work is kept.
begin;
do $$declare aid uuid;other_aid uuid;student uuid;teacher uuid;other_student uuid;eid uuid;answers jsonb;sid uuid;progress jsonb;r record;begin
 select a.id into aid from public.class_assignments a join public.classes c on c.id=a.class_id where c.id=md5('ecorp-demo-20261130:class-1')::uuid and a.template_id is not null;
 select a.id into other_aid from public.class_assignments a where a.class_id=md5('ecorp-demo-20261130:class-2')::uuid;
 if aid is null or other_aid is null then raise exception 'Restore the dedicated cohort first';end if;
 if aid::text !~ '^[0-9a-f-]{14}4[0-9a-f-]{4}[89ab]' or other_aid::text !~ '^[0-9a-f-]{14}4[0-9a-f-]{4}[89ab]' then raise exception 'Assignment IDs must pass the web UUID validator';end if;
 select id into student from auth.users where email='hv1.ecorp.demo@example.com';
 select id into other_student from auth.users where email='hv3.ecorp.demo@example.com';
 select teacher_id into teacher from public.class_teachers where class_id=md5('ecorp-demo-20261130:class-1')::uuid;
 select id into eid from public.enrollments where student_id=student and class_id=md5('ecorp-demo-20261130:class-1')::uuid;
 select jsonb_object_agg(q.id::text,case when q.kind='quiz' then k.correct_option::text when q.ui_key='writing' then '{"intro":"Introduction","overview":"Overview","body1":"Body one","body2":"Body two"}' else 'sample' end) into answers from public.assignment_questions q left join private.answer_keys k on k.question_id=q.id where q.assignment_id=aid;
 perform set_config('request.jwt.claim.sub',teacher::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',teacher)::text,true);
 perform public.open_assignment(aid);
 if (select opened_at from public.class_assignments where id=other_aid) is not null then raise exception 'Opening leaked across classes';end if;
 perform set_config('request.jwt.claim.sub',student::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',student)::text,true);
 -- A malformed one-paragraph Writing response must fail atomically.
 begin
  perform public.submit_assignment(aid,answers||jsonb_build_object((select id::text from public.assignment_questions where assignment_id=aid and ui_key='writing'),'not structured writing'));
  raise exception 'FAIL malformed writing accepted';
 exception when check_violation then null;end;
 if exists(select 1 from public.submissions where assignment_id=aid and enrollment_id=eid) then raise exception 'FAIL partial submission left behind';end if;
 sid:=public.submit_assignment(aid,answers);
 progress:=public.assignment_progress(aid,eid);
 if (progress->>'score') is not null or (progress->>'correct_questions')::int<>20 or (progress->>'total_questions')::int<>31 then raise exception 'FAIL partial grading or question count';end if;
 if (select sum(earned_points) from public.submission_answers where submission_id=sid)<>20 then raise exception 'FAIL auto Reading score';end if;
 perform set_config('request.jwt.claim.sub',teacher::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',teacher)::text,true);
 for r in select a.id,a.max_points from public.submission_answers a join public.assignment_questions q on q.id=a.question_id where a.submission_id=sid and q.kind='written' loop perform public.grade_written(r.id,r.max_points);end loop;
 progress:=public.assignment_progress(aid,eid);
 if (progress->>'score')::numeric<>10 or (progress->>'correct_questions')::int<>31 then raise exception 'FAIL complete scoring';end if;
 perform set_config('request.jwt.claim.sub',other_student::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',other_student)::text,true);
 begin perform public.submit_assignment(aid,answers);raise exception 'FAIL cross-class submission';exception when raise_exception then if sqlerrm='FAIL cross-class submission' then raise;end if;end;
end$$;
rollback;
select 'lesson-one: 31 questions, atomic guided writing, partial grading, class windows and full computed score passed' as result;
