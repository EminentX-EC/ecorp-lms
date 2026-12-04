-- Transactional integration tests; synthetic identities and all records roll back.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into public.profiles(id,full_name) values ('00000000-0000-4000-8000-000000000001','Test teacher'),('00000000-0000-4000-8000-000000000002','Test student'),('00000000-0000-4000-8000-000000000003','Other student');
insert into public.branches(id,name) values ('10000000-0000-4000-8000-000000000001','Test branch');
insert into public.course_versions(id,title,policy_id) values ('20000000-0000-4000-8000-000000000001','Standard test','standard-v1'),('20000000-0000-4000-8000-000000000002','Elementary test','elementary-v1');
insert into public.classes(id,branch_id,course_version_id,name) values ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Test class'),('30000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002','Other class');
insert into public.class_teachers values ('30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001');
insert into public.enrollments(id,class_id,student_id) values ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'),('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003');
insert into public.class_sessions(id,class_id,number,title,starts_at) values ('50000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001',1,'L1',now());
insert into public.class_assignments(id,class_id,session_id,title) values ('60000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','Mixed'),('60000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','Quiz');
insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points,options) values ('70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001',1,'quiz','Quiz',7,'["Correct","Wrong"]'),('70000000-0000-4000-8000-000000000002','60000000-0000-4000-8000-000000000001',2,'written','Written',3,null),('70000000-0000-4000-8000-000000000003','60000000-0000-4000-8000-000000000002',1,'quiz','Quiz 2',20,'["Correct","Wrong"]');
insert into private.answer_keys values ('70000000-0000-4000-8000-000000000001',0),('70000000-0000-4000-8000-000000000003',0);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select public.open_assignment('60000000-0000-4000-8000-000000000001');
select public.open_assignment('60000000-0000-4000-8000-000000000002');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$begin
 if (select count(*) from public.classes)<>1 then raise exception 'FAIL: class isolation'; end if;
 if (select count(*) from public.enrollments)<>1 then raise exception 'FAIL: enrollment isolation'; end if;
 begin perform * from private.answer_keys; raise exception 'FAIL: answer key leaked'; exception when insufficient_privilege then null; end;
 begin insert into public.lesson_results(enrollment_id,session_id,class_id,earned_points,max_points) values('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001',10,10); raise exception 'FAIL: direct lesson edit'; exception when insufficient_privilege then null; end;
end $$;
select public.submit_assignment('60000000-0000-4000-8000-000000000001','{"70000000-0000-4000-8000-000000000001":"0","70000000-0000-4000-8000-000000000002":"Synthetic written answer"}');
select public.submit_assignment('60000000-0000-4000-8000-000000000002','{"70000000-0000-4000-8000-000000000003":"1"}');
do $$begin
 begin perform public.submit_assignment('60000000-0000-4000-8000-000000000002','{"70000000-0000-4000-8000-000000000003":"0"}'); raise exception 'FAIL: repeated submission accepted'; exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin perform public.save_assessments('40000000-0000-4000-8000-000000000001','{"mid":10}'); raise exception 'FAIL: student may save score'; exception when raise_exception or insufficient_privilege then if sqlerrm like 'FAIL:%' then raise; end if; end;
end $$;
reset role;
do $$begin
 if exists(select 1 from public.lesson_results where enrollment_id='40000000-0000-4000-8000-000000000001') then raise exception 'FAIL: pending written became lesson score'; end if;
 if (select earned_points from public.submission_answers where question_id='70000000-0000-4000-8000-000000000001') is distinct from 7 then raise exception 'FAIL: automatic grading'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$begin
 begin perform public.save_assessments('40000000-0000-4000-8000-000000000002','{"mid":10}'); raise exception 'FAIL: teacher crossed class'; exception when raise_exception or insufficient_privilege then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin perform public.publish_scores('40000000-0000-4000-8000-000000000001'); raise exception 'FAIL: missing inputs published'; exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin perform public.save_assessments('40000000-0000-4000-8000-000000000001','{"lesson":10}'); raise exception 'FAIL: lesson override'; exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
end $$;
do $$begin
 begin update public.lesson_results set earned_points=10; raise exception 'FAIL: teacher direct edit'; exception when insufficient_privilege then null; end;
 begin perform public.grade_written((select id from public.submission_answers where question_id='70000000-0000-4000-8000-000000000001'),2); raise exception 'FAIL: quiz grade changed'; exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
 begin perform public.grade_written((select id from public.submission_answers where question_id='70000000-0000-4000-8000-000000000002'),4); raise exception 'FAIL: written exceeds max'; exception when raise_exception then if sqlerrm like 'FAIL:%' then raise; end if; end;
end $$;
select public.grade_written((select id from public.submission_answers where question_id='70000000-0000-4000-8000-000000000002'),2);
do $$begin
 if (select score from public.lesson_results where enrollment_id='40000000-0000-4000-8000-000000000001') is distinct from 3 then raise exception 'FAIL: expected (7+2+0)/(10+20)*10 = 3'; end if;
end $$;
select public.save_assessments('40000000-0000-4000-8000-000000000001','{"mid":6,"final":9}');
select public.publish_scores('40000000-0000-4000-8000-000000000001');
do $$begin
 if (select overall from public.published_results where enrollment_id='40000000-0000-4000-8000-000000000001') is distinct from 6 then raise exception 'FAIL: standard formula'; end if;
end $$;
select public.grade_written((select id from public.submission_answers where question_id='70000000-0000-4000-8000-000000000002'),1);
do $$begin
 if exists(select 1 from public.published_results where enrollment_id='40000000-0000-4000-8000-000000000001') then raise exception 'FAIL: stale publication'; end if;
 if not exists(select 1 from public.audit_logs where event='written_graded') then raise exception 'FAIL: missing audit'; end if;
end $$;
reset role;
-- Manager has teacher capabilities across assigned branch, including Elementary.
insert into public.branch_managers values ('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001');
insert into public.class_sessions(id,class_id,number,title,starts_at) values ('50000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002',1,'L1',now());
insert into public.class_assignments(id,class_id,session_id,title) values ('60000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000002','50000000-0000-4000-8000-000000000002','Elementary quiz');
insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points,options) values ('70000000-0000-4000-8000-000000000004','60000000-0000-4000-8000-000000000003',1,'quiz','Quiz',5,'["Correct","Wrong"]');
insert into private.answer_keys values ('70000000-0000-4000-8000-000000000004',0);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select public.open_assignment('60000000-0000-4000-8000-000000000003');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
select public.submit_assignment('60000000-0000-4000-8000-000000000003','{"70000000-0000-4000-8000-000000000004":"0"}');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select public.save_assessments('40000000-0000-4000-8000-000000000002','{"mid":6,"final":8,"exp1":4,"exp2":6,"exp3":8,"exp4":10}');
select public.publish_scores('40000000-0000-4000-8000-000000000002');
do $$begin
 if (select overall from public.published_results where enrollment_id='40000000-0000-4000-8000-000000000002') is distinct from 7.75 then raise exception 'FAIL: Elementary formula'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$begin
 if exists(select 1 from public.published_results) then raise exception 'FAIL: student sees other students publication'; end if;
end $$;
reset role;
set local role anon;
do $$begin
 begin perform public.publish_scores('40000000-0000-4000-8000-000000000001'); raise exception 'FAIL: anonymous publication'; exception when insufficient_privilege then null; end;
 begin perform * from public.submissions; raise exception 'FAIL: anonymous data read'; exception when insufficient_privilege then null; end;
end $$;
rollback;
select 'PASS: auth boundaries, mixed grading, pending/null handling, point-weighted Lesson, standard/Elementary formulas, duplicate prevention, publication invalidation, audits' as result;
