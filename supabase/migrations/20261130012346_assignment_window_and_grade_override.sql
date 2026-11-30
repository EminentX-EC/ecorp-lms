-- Three-day assignment window is class-wide. Repeated opening never extends it.
alter table public.class_assignments add column opened_at timestamptz;
alter table public.class_assignments add column due_at timestamptz;
alter table public.class_assignments add constraint assignment_window_valid check((opened_at is null and due_at is null) or (opened_at is not null and due_at is not null and due_at=opened_at+interval '72 hours'));
create function private.open_assignment(aid uuid) returns timestamptz language plpgsql security definer set search_path='' as $$
declare a public.class_assignments; stamp timestamptz;begin
 select * into a from public.class_assignments where id=aid for update;
 if auth.uid() is null or not private.can_teach(a.class_id) then raise exception 'Not authorized' using errcode='42501';end if;
 if a.opened_at is not null then return a.due_at;end if;
 if not exists(select 1 from public.assignment_questions where assignment_id=aid) then raise exception 'Assignment has no questions';end if;
 stamp:=clock_timestamp();update public.class_assignments set opened_at=stamp,due_at=stamp+interval '72 hours' where id=aid;
 insert into public.audit_logs(actor_id,event,class_id,entity_id,after_value) values(auth.uid(),'assignment_opened',a.class_id,aid,jsonb_build_object('opened_at',stamp,'due_at',stamp+interval '72 hours'));
 return stamp+interval '72 hours';end$$;
create function private.check_assignment_window() returns trigger language plpgsql security definer set search_path='' as $$
declare a public.class_assignments;begin
 select * into a from public.class_assignments where id=new.assignment_id for share;
 if a.opened_at is null or clock_timestamp()>=a.due_at then raise exception 'Assignment is not open or its deadline has passed' using errcode='42501';end if;
 return new;end$$;
create trigger assignment_window_before_submit before insert on public.submissions for each row execute function private.check_assignment_window();
create function private.override_answer_score(answer_id uuid,points numeric,reason text) returns void language plpgsql security definer set search_path='' as $$
declare v public.submission_answers; s public.submissions; a public.class_assignments;begin
 select * into v from public.submission_answers where id=answer_id;
 select * into s from public.submissions where id=v.submission_id;
 if auth.uid() is null or not private.can_teach(s.class_id) then raise exception 'Not authorized' using errcode='42501';end if;
 if reason is null or length(btrim(reason))<3 or length(reason)>2000 then raise exception 'A reason (3–2000 characters) is required';end if;
 perform 1 from public.enrollments where id=s.enrollment_id for update;
 select * into v from public.submission_answers where id=answer_id for update;
 if points is null or points<0 or points>v.max_points then raise exception 'Score is outside the question scale';end if;
 select * into a from public.class_assignments where id=s.assignment_id;
 update public.submission_answers set earned_points=points,graded_by=auth.uid() where id=answer_id;
 insert into public.audit_logs(actor_id,event,class_id,entity_id,before_value,after_value) values(auth.uid(),'answer_score_overridden',s.class_id,answer_id,jsonb_build_object('earned_points',v.earned_points),jsonb_build_object('earned_points',points,'reason',btrim(reason)));
 perform private.recalculate(s.enrollment_id,a.session_id);
 end$$;
create function public.open_assignment(aid uuid) returns timestamptz language sql security invoker set search_path='' as $$select private.open_assignment(aid);$$;
create function public.override_answer_score(answer_id uuid,points numeric,reason text) returns void language sql security invoker set search_path='' as $$select private.override_answer_score(answer_id,points,reason);$$;
revoke all on function private.open_assignment(uuid),private.check_assignment_window(),private.override_answer_score(uuid,numeric,text) from public,anon,authenticated;
grant execute on function private.open_assignment(uuid),private.override_answer_score(uuid,numeric,text) to authenticated;
revoke all on function public.open_assignment(uuid),public.override_answer_score(uuid,numeric,text) from public,anon;
grant execute on function public.open_assignment(uuid),public.override_answer_score(uuid,numeric,text) to authenticated;

-- Internal only: correctness is full points per Question, not weighted points.
create function private.assignment_outcome(aid uuid,eid uuid)
returns table(status text,earned numeric,maximum numeric,correct_questions bigint,total_questions bigint)
language plpgsql stable security definer set search_path='' as $$
declare a public.class_assignments; sub_id uuid; answer_count bigint; pending bigint; raw_points numeric;begin
 select * into a from public.class_assignments where id=aid;
 select count(*),coalesce(sum(max_points),0) into total_questions,maximum from public.assignment_questions where assignment_id=aid;
 correct_questions:=0;earned:=null;
 if a.opened_at is null then status:='locked';return next;return;end if;
 select id into sub_id from public.submissions where assignment_id=aid and enrollment_id=eid;
 if sub_id is null then status:=case when now()>=a.due_at then 'not_completed' else 'open' end;earned:=case when status='not_completed' then 0 else null end;return next;return;end if;
 select count(*),count(*) filter(where earned_points is null),count(*) filter(where earned_points=max_points),sum(earned_points)
 into answer_count,pending,correct_questions,raw_points from public.submission_answers where submission_id=sub_id;
 if pending>0 or answer_count<>total_questions or total_questions=0 then status:='pending_grading';return next;return;end if;
 if correct_questions*2>=total_questions then status:='completed';earned:=raw_points;else status:='not_completed';earned:=0;end if;
 return next;end$$;
revoke all on function private.assignment_outcome(uuid,uuid) from public,anon,authenticated;
create or replace function private.recalculate(eid uuid,sid uuid) returns void language plpgsql set search_path='' as $$
declare cid uuid; earned numeric; maximum numeric; old_value jsonb;new_value jsonb;ready boolean;begin
 select class_id into cid from public.enrollments where id=eid;
 select to_jsonb(r) into old_value from public.lesson_results r where enrollment_id=eid and session_id=sid;
 select bool_and(o.status in ('completed','not_completed')),sum(o.earned),sum(o.maximum) into ready,earned,maximum
 from public.class_assignments a cross join lateral private.assignment_outcome(a.id,eid) o where a.session_id=sid and a.class_id=cid;
 if ready and maximum>0 then
 insert into public.lesson_results(enrollment_id,session_id,class_id,earned_points,max_points) values(eid,sid,cid,earned,maximum)
 on conflict(enrollment_id,session_id) do update set earned_points=excluded.earned_points,max_points=excluded.max_points returning to_jsonb(lesson_results.*) into new_value;
 else delete from public.lesson_results where enrollment_id=eid and session_id=sid;new_value:=null;end if;
 if old_value is distinct from new_value then
 delete from public.published_results where enrollment_id=eid;
 insert into public.audit_logs(actor_id,event,class_id,entity_id,before_value,after_value) values(auth.uid(),'lesson_recalculated',cid,eid,old_value,new_value);end if;end$$;
create function private.assignment_progress(aid uuid,eid uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare a public.class_assignments;result jsonb;begin
 select * into a from public.class_assignments where id=aid;
 if auth.uid() is null or not exists(select 1 from public.enrollments where id=eid and class_id=a.class_id and (student_id=auth.uid() or private.can_teach(class_id))) then raise exception 'Not authorized' using errcode='42501';end if;
 perform 1 from public.enrollments where id=eid for update;
 perform private.recalculate(eid,a.session_id);
 select to_jsonb(o)||jsonb_build_object('opened_at',a.opened_at,'due_at',a.due_at,'score',case when o.maximum>0 and o.earned is not null then o.earned/o.maximum*10 else null end) into result from private.assignment_outcome(aid,eid) o;
 return result;end$$;
create function public.assignment_progress(aid uuid,eid uuid) returns jsonb language sql security invoker set search_path='' as $$select private.assignment_progress(aid,eid);$$;
revoke all on function private.assignment_progress(uuid,uuid),public.assignment_progress(uuid,uuid) from public,anon;
grant execute on function private.assignment_progress(uuid,uuid),public.assignment_progress(uuid,uuid) to authenticated;

create or replace function private.publish_scores(eid uuid) returns void language plpgsql security definer set search_path='' as $$
declare cid uuid; uses_exp boolean; g public.assessment_scores; average_l numeric; average_e numeric; result numeric; lessons jsonb;
begin
 select e.class_id,p.experience into cid,uses_exp from public.enrollments e join public.classes c on c.id=e.class_id join public.course_versions cv on cv.id=c.course_version_id join public.grading_policies p on p.id=cv.policy_id where e.id=eid for update of e;
 if auth.uid() is null or not private.can_teach(cid) then raise exception 'Bạn không có quyền công bố điểm'; end if;
 perform private.recalculate(eid,cs.id) from public.class_sessions cs where cs.class_id=cid;
 select * into g from public.assessment_scores where enrollment_id=eid;
 if g.mid is null or g.final is null or (uses_exp and (g.exp1 is null or g.exp2 is null or g.exp3 is null or g.exp4 is null)) then raise exception 'Chưa đủ điểm thành phần'; end if;
 if not exists(select 1 from public.class_assignments where class_id=cid) or exists(select 1 from public.class_sessions cs where cs.class_id=cid and exists(select 1 from public.class_assignments a where a.session_id=cs.id) and not exists(select 1 from public.lesson_results lr where lr.enrollment_id=eid and lr.session_id=cs.id)) then raise exception 'Còn Lesson chưa nộp hoặc chưa chấm đủ'; end if;
 select avg(lr.score),jsonb_agg(jsonb_build_object('number',cs.number,'score',lr.score) order by cs.number) into average_l,lessons from public.lesson_results lr join public.class_sessions cs on cs.id=lr.session_id where lr.enrollment_id=eid;
 if uses_exp then average_e:=(g.exp1+g.exp2+g.exp3+g.exp4)/4; result:=(average_l+average_e+g.mid+g.final)/4; else result:=(average_l+g.mid+g.final)/3; end if;
 insert into public.published_results(enrollment_id,lesson_average,overall,mid,final,experience_average,lesson_scores,published_by) values(eid,average_l,result,g.mid,g.final,average_e,lessons,auth.uid()) on conflict(enrollment_id) do update set lesson_average=excluded.lesson_average,overall=excluded.overall,mid=excluded.mid,final=excluded.final,experience_average=excluded.experience_average,lesson_scores=excluded.lesson_scores,published_at=now(),published_by=auth.uid();
 insert into public.audit_logs(actor_id,event,class_id,entity_id,after_value) values(auth.uid(),'scores_published',cid,eid,jsonb_build_object('overall',result));
end $$;

-- Source changes withdraw publication even when the threshold keeps Lesson at zero.
create function private.withdraw_changed_answer() returns trigger language plpgsql security definer set search_path='' as $$begin
 delete from public.published_results where enrollment_id=(select enrollment_id from public.submissions where id=new.submission_id);return new;end$$;
revoke all on function private.withdraw_changed_answer() from public,anon,authenticated;
create trigger answer_grade_withdrawal after update of earned_points on public.submission_answers for each row when(old.earned_points is distinct from new.earned_points) execute function private.withdraw_changed_answer();
drop policy questions_read on public.assignment_questions;
create policy questions_read on public.assignment_questions for select to authenticated using(exists(select 1 from public.class_assignments a where a.id=assignment_id and (private.can_teach(a.class_id) or (a.opened_at is not null and private.can_access(a.class_id)))));
