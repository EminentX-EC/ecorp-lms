-- 72h is an overdue marker, never a submission lock after opening.
create or replace function private.check_assignment_window() returns trigger language plpgsql security definer set search_path='' as $$
declare a public.class_assignments;begin
 select * into a from public.class_assignments where id=new.assignment_id for share;
 if a.opened_at is null or exists(select 1 from public.classes where id=a.class_id and archived_at is not null) then raise exception 'Assignment is not open' using errcode='42501';end if;
 return new;end$$;

create table public.homework_reset_history(
 id uuid primary key default gen_random_uuid(),request_id uuid not null,
 enrollment_id uuid not null,session_id uuid not null,class_id uuid not null,
 assignment_id uuid not null references public.class_assignments,original_submission_id uuid not null unique,
 reset_by uuid not null references public.profiles,reset_at timestamptz not null default now(),
 submission_snapshot jsonb not null,answers_snapshot jsonb not null check(jsonb_typeof(answers_snapshot)='array'),
 foreign key(enrollment_id,class_id) references public.enrollments(id,class_id),
 foreign key(session_id,class_id) references public.class_sessions(id,class_id)
);
create index homework_reset_scope on public.homework_reset_history(class_id,enrollment_id,session_id);
create index homework_reset_request on public.homework_reset_history(request_id);
alter table public.homework_reset_history enable row level security;
revoke all on public.homework_reset_history from public,anon,authenticated;
grant select on public.homework_reset_history to authenticated;
create policy homework_history_read on public.homework_reset_history for select to authenticated using(private.can_teach(class_id) or private.owns_enrollment(enrollment_id));
create trigger homework_history_immutable before update or delete or truncate on public.homework_reset_history for each statement execute function private.protect_attendance_feedback();
alter table public.homework_reset_history enable always trigger homework_history_immutable;

create function private.lesson_homework_state(eid uuid,sid uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare cid uuid;statuses text[];begin
 select class_id into cid from public.enrollments where id=eid;
 if auth.uid() is null or cid is null or not private.can_teach(cid) or not exists(select 1 from public.class_sessions where id=sid and class_id=cid) then raise exception 'Not authorized' using errcode='42501';end if;
 select array_agg(o.status) into statuses from public.class_assignments a cross join lateral private.assignment_outcome(a.id,eid)o where a.session_id=sid and a.class_id=cid;
 return jsonb_build_object('has_submission',exists(select 1 from public.submissions s join public.class_assignments a on a.id=s.assignment_id where s.enrollment_id=eid and a.session_id=sid),
 'status',case when statuses is null then 'unavailable' when 'pending_grading'=any(statuses) then 'pending_grading' when statuses<@array['completed'] then 'completed' when 'not_completed'=any(statuses) then 'not_completed' when 'open'=any(statuses) then 'open' else 'locked' end);
end$$;
create function public.lesson_homework_state(eid uuid,sid uuid) returns jsonb language sql stable security invoker set search_path='' as $$select private.lesson_homework_state(eid,sid);$$;
revoke all on function private.lesson_homework_state(uuid,uuid),public.lesson_homework_state(uuid,uuid) from public,anon;
grant execute on function private.lesson_homework_state(uuid,uuid),public.lesson_homework_state(uuid,uuid) to authenticated;

create function private.reset_homework(eid uuid,sid uuid,nonce uuid) returns integer language plpgsql security definer set search_path='' as $$
declare e public.enrollments;r public.submissions;n integer:=0;begin
 if auth.uid() is null or nonce is null then raise exception 'Not authorized' using errcode='42501';end if;
 select * into e from public.enrollments where id=eid for update;
 if e.id is null or not private.can_teach(e.class_id) or not exists(select 1 from public.class_sessions where id=sid and class_id=e.class_id) then raise exception 'Not authorized' using errcode='42501';end if;
 if exists(select 1 from public.homework_reset_history where request_id=nonce) then
  if exists(select 1 from public.homework_reset_history where request_id=nonce and (enrollment_id<>eid or session_id<>sid or reset_by<>auth.uid())) then raise exception 'Invalid request';end if;
  return 0;
 end if;
 if e.status<>'active' or exists(select 1 from public.classes where id=e.class_id and archived_at is not null) then raise exception 'Lớp hoặc học viên đã kết thúc';end if;
 for r in select s.* from public.submissions s join public.class_assignments a on a.id=s.assignment_id where s.enrollment_id=eid and a.session_id=sid order by s.id for update of s loop
  insert into public.homework_reset_history(request_id,enrollment_id,session_id,class_id,assignment_id,original_submission_id,reset_by,submission_snapshot,answers_snapshot)
  values(nonce,eid,sid,e.class_id,r.assignment_id,r.id,auth.uid(),to_jsonb(r),coalesce((select jsonb_agg(to_jsonb(v) order by v.id) from public.submission_answers v where submission_id=r.id),'[]'::jsonb));
  delete from public.submission_answers where submission_id=r.id;
  delete from public.submissions where id=r.id;
  n:=n+1;
 end loop;
 if n=0 then raise exception 'Chưa có bài nộp để reset';end if;
 delete from public.published_results where enrollment_id=eid;
 perform private.recalculate(eid,sid);
 insert into public.audit_logs(actor_id,event,class_id,entity_id,after_value) values(auth.uid(),'homework_reset',e.class_id,eid,jsonb_build_object('session_id',sid,'request_id',nonce,'submissions',n));
 return n;
end$$;
create function public.reset_homework(eid uuid,sid uuid,nonce uuid) returns integer language sql security invoker set search_path='' as $$select private.reset_homework(eid,sid,nonce);$$;
revoke all on function private.reset_homework(uuid,uuid,uuid),public.reset_homework(uuid,uuid,uuid) from public,anon;
grant execute on function private.reset_homework(uuid,uuid,uuid),public.reset_homework(uuid,uuid,uuid) to authenticated;
