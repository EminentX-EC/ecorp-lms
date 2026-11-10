-- All mutations are atomic, authorized RPCs. No browser receives an answer key.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;
create table public.branches(id uuid primary key default gen_random_uuid(), name text not null);
create table public.profiles(id uuid primary key references auth.users(id), full_name text not null);
create table public.grading_policies(id text primary key, experience boolean not null, version integer not null);
insert into public.grading_policies values ('standard-v1',false,1),('elementary-v1',true,1);
create table public.course_versions(id uuid primary key default gen_random_uuid(), title text not null, policy_id text not null references public.grading_policies);
create table public.curriculum_lessons(id uuid primary key default gen_random_uuid(), course_version_id uuid not null references public.course_versions, title text not null);
create table public.classes(id uuid primary key default gen_random_uuid(), branch_id uuid not null references public.branches, course_version_id uuid not null references public.course_versions, name text not null);
create table public.class_teachers(class_id uuid references public.classes, teacher_id uuid references public.profiles, primary key(class_id,teacher_id));
create index on public.class_teachers(teacher_id);
create table public.branch_managers(branch_id uuid references public.branches, manager_id uuid references public.profiles, primary key(branch_id,manager_id));
create index on public.branch_managers(manager_id);
create table public.enrollments(id uuid primary key default gen_random_uuid(), class_id uuid not null references public.classes, student_id uuid not null references public.profiles, unique(class_id,student_id), unique(id,class_id));
create index on public.enrollments(student_id);
create table public.class_sessions(id uuid primary key default gen_random_uuid(), class_id uuid not null references public.classes, curriculum_lesson_id uuid references public.curriculum_lessons, number integer not null check(number>0), title text not null, starts_at timestamptz not null, unique(class_id,number), unique(id,class_id));
create table public.class_assignments(id uuid primary key default gen_random_uuid(), class_id uuid not null, session_id uuid not null, title text not null, foreign key(session_id,class_id) references public.class_sessions(id,class_id), unique(id,class_id));
create index on public.class_assignments(session_id);
create table public.assignment_questions(id uuid primary key default gen_random_uuid(), assignment_id uuid not null references public.class_assignments, position integer not null, kind text not null check(kind in ('quiz','written')), prompt text not null, max_points numeric not null check(max_points>0 and max_points<=100), options jsonb, unique(assignment_id,position), check((kind='quiz' and jsonb_typeof(options)='array' and jsonb_array_length(options)>=2) or (kind='written' and options is null)));
create table private.answer_keys(question_id uuid primary key references public.assignment_questions, correct_option integer not null check(correct_option>=0));
alter table private.answer_keys enable row level security;
create table public.submissions(id uuid primary key default gen_random_uuid(), assignment_id uuid not null, class_id uuid not null, enrollment_id uuid not null, submitted_at timestamptz not null default now(), foreign key(assignment_id,class_id) references public.class_assignments(id,class_id), foreign key(enrollment_id,class_id) references public.enrollments(id,class_id), unique(assignment_id,enrollment_id));
create index on public.submissions(enrollment_id);
create table public.submission_answers(id uuid primary key default gen_random_uuid(), submission_id uuid not null references public.submissions, question_id uuid not null references public.assignment_questions, response text not null, earned_points numeric check(earned_points>=0), max_points numeric not null check(max_points>0), graded_by uuid references public.profiles, unique(submission_id,question_id), check(earned_points<=max_points));
create index on public.submission_answers(question_id);
create table public.lesson_results(enrollment_id uuid not null, session_id uuid not null, class_id uuid not null, earned_points numeric not null, max_points numeric not null check(max_points>0), score numeric generated always as (earned_points/max_points*10) stored, primary key(enrollment_id,session_id), foreign key(enrollment_id,class_id) references public.enrollments(id,class_id), foreign key(session_id,class_id) references public.class_sessions(id,class_id));
create index on public.lesson_results(session_id);
create table public.assessment_scores(enrollment_id uuid primary key references public.enrollments, mid numeric check(mid between 0 and 10), final numeric check(final between 0 and 10), exp1 numeric check(exp1 between 0 and 10), exp2 numeric check(exp2 between 0 and 10), exp3 numeric check(exp3 between 0 and 10), exp4 numeric check(exp4 between 0 and 10));
create table public.published_results(enrollment_id uuid primary key references public.enrollments, lesson_average numeric not null, overall numeric not null, mid numeric not null, final numeric not null, experience_average numeric, lesson_scores jsonb not null, published_at timestamptz not null default now(), published_by uuid not null references public.profiles);
create table public.audit_logs(id bigint generated always as identity primary key, actor_id uuid references public.profiles, event text not null, class_id uuid references public.classes, entity_id uuid, before_value jsonb, after_value jsonb, created_at timestamptz not null default now());
create index on public.audit_logs(class_id,created_at);

create function private.can_teach(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (exists(select 1 from public.class_teachers where class_id=cid and teacher_id=auth.uid()) or exists(select 1 from public.classes c join public.branch_managers m on m.branch_id=c.branch_id where c.id=cid and m.manager_id=auth.uid()));
$$;
create function private.can_access(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select private.can_teach(cid) or exists(select 1 from public.enrollments where class_id=cid and student_id=auth.uid());
$$;
create function private.owns_enrollment(eid uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.enrollments where id=eid and student_id=auth.uid());$$;
-- Default-deny every exposed table, then grant read-only scoped policies.
do $$ declare t text; begin foreach t in array array['branches','profiles','grading_policies','course_versions','curriculum_lessons','classes','class_teachers','branch_managers','enrollments','class_sessions','class_assignments','assignment_questions','submissions','submission_answers','lesson_results','assessment_scores','published_results','audit_logs'] loop execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from anon, authenticated',t); execute format('grant select on public.%I to authenticated',t); end loop; end $$;
create policy profiles_read on public.profiles for select to authenticated using(id=(select auth.uid()) or exists(select 1 from public.enrollments e where e.student_id=profiles.id and private.can_teach(e.class_id)));
create policy branches_read on public.branches for select to authenticated using(exists(select 1 from public.classes c where c.branch_id=branches.id and private.can_access(c.id)));
create policy policies_read on public.grading_policies for select to authenticated using((select auth.uid()) is not null);
create policy courses_read on public.course_versions for select to authenticated using(exists(select 1 from public.classes c where c.course_version_id=course_versions.id and private.can_access(c.id)));
create policy curriculum_read on public.curriculum_lessons for select to authenticated using(exists(select 1 from public.classes c where c.course_version_id=curriculum_lessons.course_version_id and private.can_access(c.id)));
create policy classes_read on public.classes for select to authenticated using(private.can_access(id));
create policy teachers_read on public.class_teachers for select to authenticated using(private.can_access(class_id));
create policy managers_read on public.branch_managers for select to authenticated using(manager_id=(select auth.uid()));
create policy enrollments_read on public.enrollments for select to authenticated using(student_id=(select auth.uid()) or private.can_teach(class_id));
create policy sessions_read on public.class_sessions for select to authenticated using(private.can_access(class_id));
create policy assignments_read on public.class_assignments for select to authenticated using(private.can_access(class_id));
create policy questions_read on public.assignment_questions for select to authenticated using(exists(select 1 from public.class_assignments a where a.id=assignment_id and private.can_access(a.class_id)));
create policy submissions_read on public.submissions for select to authenticated using(private.owns_enrollment(enrollment_id) or private.can_teach(class_id));
create policy answers_read on public.submission_answers for select to authenticated using(exists(select 1 from public.submissions s where s.id=submission_id and (private.owns_enrollment(s.enrollment_id) or private.can_teach(s.class_id))));
create policy lessons_read on public.lesson_results for select to authenticated using(private.can_teach(class_id));
create policy assessments_read on public.assessment_scores for select to authenticated using(exists(select 1 from public.enrollments e where e.id=enrollment_id and private.can_teach(e.class_id)));
create policy published_read on public.published_results for select to authenticated using(private.owns_enrollment(enrollment_id) or exists(select 1 from public.enrollments e where e.id=enrollment_id and private.can_teach(e.class_id)));
create policy audits_read on public.audit_logs for select to authenticated using(private.can_teach(class_id));

-- Internal only: called under an authenticated, authorized mutation transaction.
create function private.recalculate(eid uuid,sid uuid) returns void language plpgsql set search_path='' as $$
declare cid uuid; earned numeric; maximum numeric; old_value jsonb; new_value jsonb;
begin
 select class_id into cid from public.enrollments where id=eid;
 select to_jsonb(r) into old_value from public.lesson_results r where enrollment_id=eid and session_id=sid;
 delete from public.lesson_results where enrollment_id=eid and session_id=sid;
 if exists(select 1 from public.class_assignments a where a.session_id=sid and (not exists(select 1 from public.submissions s where s.assignment_id=a.id and s.enrollment_id=eid) or exists(select 1 from public.submissions s join public.submission_answers v on v.submission_id=s.id where s.assignment_id=a.id and s.enrollment_id=eid and v.earned_points is null))) then
   new_value:=null;
 else
   select sum(v.earned_points),sum(v.max_points) into earned,maximum from public.class_assignments a join public.submissions s on s.assignment_id=a.id join public.submission_answers v on v.submission_id=s.id where a.session_id=sid and s.enrollment_id=eid;
   if maximum>0 then insert into public.lesson_results(enrollment_id,session_id,class_id,earned_points,max_points) values(eid,sid,cid,earned,maximum) returning to_jsonb(lesson_results.*) into new_value; end if;
 end if;
 -- A changed source invalidates a publication until the teacher republishes.
 delete from public.published_results where enrollment_id=eid;
 insert into public.audit_logs(actor_id,event,class_id,entity_id,before_value,after_value) values(auth.uid(),'lesson_recalculated',cid,eid,old_value,new_value);
end $$;
create function private.submit_assignment(aid uuid, answers jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare a public.class_assignments; e public.enrollments; q public.assignment_questions; sid uuid; answer text; points numeric; key_index integer;
begin
 if auth.uid() is null then raise exception 'Bạn cần đăng nhập'; end if;
 select * into a from public.class_assignments where id=aid;
 select * into e from public.enrollments where class_id=a.class_id and student_id=auth.uid() for update;
 if e.id is null then raise exception 'Bạn không thuộc lớp học này'; end if;
 if jsonb_typeof(answers) is distinct from 'object' then raise exception 'Câu trả lời không hợp lệ'; end if;
 if not exists(select 1 from public.assignment_questions where assignment_id=aid) then raise exception 'Bài tập chưa có câu hỏi'; end if;
 if (select count(*) from jsonb_object_keys(answers))<>(select count(*) from public.assignment_questions where assignment_id=aid) then raise exception 'Vui lòng trả lời đủ câu hỏi'; end if;
 insert into public.submissions(assignment_id,class_id,enrollment_id) values(aid,a.class_id,e.id) returning id into sid;
 for q in select * from public.assignment_questions where assignment_id=aid order by position loop
  answer:=answers->>q.id::text; points:=null;
  if answer is null or length(btrim(answer))=0 or length(answer)>10000 then raise exception 'Câu trả lời trống hoặc quá dài'; end if;
  if q.kind='quiz' then
   if answer !~ '^[0-9]{1,3}$' or answer::integer>=jsonb_array_length(q.options) then raise exception 'Lựa chọn không hợp lệ'; end if;
   select correct_option into key_index from private.answer_keys where question_id=q.id;
   if key_index is null or key_index>=jsonb_array_length(q.options) then raise exception 'Bài tập chưa sẵn sàng'; end if;
   points:=case when answer::integer=key_index then q.max_points else 0 end;
  end if;
  insert into public.submission_answers(submission_id,question_id,response,earned_points,max_points) values(sid,q.id,answer,points,q.max_points);
 end loop;
 perform private.recalculate(e.id,a.session_id);
 insert into public.audit_logs(actor_id,event,class_id,entity_id) values(auth.uid(),'assignment_submitted',a.class_id,sid);
 return sid;
exception when unique_violation then raise exception 'Bài tập này đã được nộp. Bản đầu chỉ cho nộp một lần.';
end $$;
create function private.grade_written(answer_id uuid,points numeric) returns void language plpgsql security definer set search_path='' as $$
declare v public.submission_answers; s public.submissions; a public.class_assignments;
begin
 select * into v from public.submission_answers where id=answer_id;
 select * into s from public.submissions where id=v.submission_id;
 if auth.uid() is null or not private.can_teach(s.class_id) then raise exception 'Bạn không có quyền chấm bài này'; end if;
 -- All score mutations serialize per enrollment, including publication.
 perform 1 from public.enrollments where id=s.enrollment_id for update;
 select * into v from public.submission_answers where id=answer_id for update;
 if not exists(select 1 from public.assignment_questions where id=v.question_id and kind='written') then raise exception 'Chỉ chấm câu tự luận'; end if;
 if points is null or points<0 or points>v.max_points then raise exception 'Điểm nằm ngoài thang điểm câu hỏi'; end if;
 select * into a from public.class_assignments where id=s.assignment_id;
 update public.submission_answers set earned_points=points,graded_by=auth.uid() where id=answer_id;
 insert into public.audit_logs(actor_id,event,class_id,entity_id,before_value,after_value) values(auth.uid(),'written_graded',s.class_id,answer_id,jsonb_build_object('points',v.earned_points),jsonb_build_object('points',points));
 perform private.recalculate(s.enrollment_id,a.session_id);
end $$;
create function private.save_assessments(eid uuid,values_json jsonb) returns void language plpgsql security definer set search_path='' as $$
declare cid uuid; uses_exp boolean; k text; val numeric; old_value jsonb;
begin
 select e.class_id,p.experience into cid,uses_exp from public.enrollments e join public.classes c on c.id=e.class_id join public.course_versions cv on cv.id=c.course_version_id join public.grading_policies p on p.id=cv.policy_id where e.id=eid for update of e;
 if auth.uid() is null or not private.can_teach(cid) then raise exception 'Bạn không có quyền nhập điểm'; end if;
 if jsonb_typeof(values_json) is distinct from 'object' then raise exception 'Dữ liệu điểm không hợp lệ'; end if;
 for k in select jsonb_object_keys(values_json) loop
  if k not in ('mid','final','exp1','exp2','exp3','exp4') then raise exception 'Không được sửa điểm Lesson'; end if;
  if not uses_exp and k like 'exp%' and values_json->>k is not null then raise exception 'Khóa này không có điểm Experience'; end if;
  val:=(values_json->>k)::numeric;
  if val is not null and (val<0 or val>10 or val='NaN'::numeric) then raise exception 'Điểm phải từ 0 đến 10'; end if;
 end loop;
 select to_jsonb(g) into old_value from public.assessment_scores g where enrollment_id=eid;
 insert into public.assessment_scores(enrollment_id,mid,final,exp1,exp2,exp3,exp4) values(eid,(values_json->>'mid')::numeric,(values_json->>'final')::numeric,(values_json->>'exp1')::numeric,(values_json->>'exp2')::numeric,(values_json->>'exp3')::numeric,(values_json->>'exp4')::numeric) on conflict(enrollment_id) do update set mid=excluded.mid,final=excluded.final,exp1=excluded.exp1,exp2=excluded.exp2,exp3=excluded.exp3,exp4=excluded.exp4;
 delete from public.published_results where enrollment_id=eid;
 insert into public.audit_logs(actor_id,event,class_id,entity_id,before_value,after_value) values(auth.uid(),'assessments_saved',cid,eid,old_value,values_json);
end $$;
create function private.publish_scores(eid uuid) returns void language plpgsql security definer set search_path='' as $$
declare cid uuid; uses_exp boolean; g public.assessment_scores; average_l numeric; average_e numeric; result numeric; lessons jsonb;
begin
 select e.class_id,p.experience into cid,uses_exp from public.enrollments e join public.classes c on c.id=e.class_id join public.course_versions cv on cv.id=c.course_version_id join public.grading_policies p on p.id=cv.policy_id where e.id=eid for update of e;
 if auth.uid() is null or not private.can_teach(cid) then raise exception 'Bạn không có quyền công bố điểm'; end if;
 select * into g from public.assessment_scores where enrollment_id=eid;
 if g.mid is null or g.final is null or (uses_exp and (g.exp1 is null or g.exp2 is null or g.exp3 is null or g.exp4 is null)) then raise exception 'Chưa đủ điểm thành phần'; end if;
 if not exists(select 1 from public.class_assignments where class_id=cid) or exists(select 1 from public.class_sessions cs where cs.class_id=cid and exists(select 1 from public.class_assignments a where a.session_id=cs.id) and not exists(select 1 from public.lesson_results lr where lr.enrollment_id=eid and lr.session_id=cs.id)) then raise exception 'Còn Lesson chưa nộp hoặc chưa chấm đủ'; end if;
 select avg(lr.score),jsonb_agg(jsonb_build_object('number',cs.number,'score',lr.score) order by cs.number) into average_l,lessons from public.lesson_results lr join public.class_sessions cs on cs.id=lr.session_id where lr.enrollment_id=eid;
 if uses_exp then average_e:=(g.exp1+g.exp2+g.exp3+g.exp4)/4; result:=(average_l+average_e+g.mid+g.final)/4; else result:=(average_l+g.mid+g.final)/3; end if;
 insert into public.published_results(enrollment_id,lesson_average,overall,mid,final,experience_average,lesson_scores,published_by) values(eid,average_l,result,g.mid,g.final,average_e,lessons,auth.uid()) on conflict(enrollment_id) do update set lesson_average=excluded.lesson_average,overall=excluded.overall,mid=excluded.mid,final=excluded.final,experience_average=excluded.experience_average,lesson_scores=excluded.lesson_scores,published_at=now(),published_by=auth.uid();
 insert into public.audit_logs(actor_id,event,class_id,entity_id,after_value) values(auth.uid(),'scores_published',cid,eid,jsonb_build_object('overall',result));
end $$;
-- Immutable policy/course versions prevent retroactive formula changes.
create function private.immutable_version() returns trigger language plpgsql set search_path='' as $$begin raise exception 'Tạo phiên bản mới thay vì sửa phiên bản đã lưu'; end $$;
create trigger immutable_policy before update or delete on public.grading_policies for each row execute function private.immutable_version();
create trigger immutable_course before update or delete on public.course_versions for each row execute function private.immutable_version();
-- Only invoker wrappers are in the exposed schema. Definers have explicit auth checks.
create function public.submit_assignment(aid uuid,answers jsonb) returns uuid language sql security invoker set search_path='' as $$select private.submit_assignment(aid,answers);$$;
create function public.grade_written(answer_id uuid,points numeric) returns void language sql security invoker set search_path='' as $$select private.grade_written(answer_id,points);$$;
create function public.save_assessments(eid uuid,values_json jsonb) returns void language sql security invoker set search_path='' as $$select private.save_assessments(eid,values_json);$$;
create function public.publish_scores(eid uuid) returns void language sql security invoker set search_path='' as $$select private.publish_scores(eid);$$;
revoke all on all functions in schema private from public,anon,authenticated;
grant execute on function private.can_teach(uuid),private.can_access(uuid),private.owns_enrollment(uuid),private.submit_assignment(uuid,jsonb),private.grade_written(uuid,numeric),private.save_assessments(uuid,jsonb),private.publish_scores(uuid) to authenticated;
revoke all on function public.submit_assignment(uuid,jsonb),public.grade_written(uuid,numeric),public.save_assessments(uuid,jsonb),public.publish_scores(uuid) from public,anon;
grant execute on function public.submit_assignment(uuid,jsonb),public.grade_written(uuid,numeric),public.save_assessments(uuid,jsonb),public.publish_scores(uuid) to authenticated;
