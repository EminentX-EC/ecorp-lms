create or replace function private.reset_homework(eid uuid,sid uuid,nonce uuid) returns integer language plpgsql security definer set search_path='' as $$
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
  perform 1 from public.submission_answers where submission_id=r.id order by id for update;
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

create or replace function private.teacher_class_panel(cid uuid,view_name text,target_enrollment uuid default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$declare result jsonb;begin
 if auth.uid() is null or not private.can_teach(cid) then raise exception 'Not authorized' using errcode='42501';end if;
 result:=private.teacher_class_panel_without_feedback(cid,view_name,target_enrollment);
 if view_name='attendance' then
 result:=result||jsonb_build_object('attendanceFeedback',coalesce((select jsonb_agg(to_jsonb(f)) from public.attendance_feedback f where class_id=cid),'[]'::jsonb));
 elsif view_name='grades' then
 result:=result||jsonb_build_object('lessonCompletions',coalesce((
 select jsonb_agg(jsonb_build_object('enrollment_id',e->>'id','session_id',s->>'id','value',case when o.ready then case when o.completed then 1 else 0 end else null end))
 from jsonb_array_elements(result->'enrollments')e cross join jsonb_array_elements(result->'sessions')s
 cross join lateral(select bool_and(v.status in ('completed','not_completed')) as ready,bool_and(v.status='completed') as completed
  from public.class_assignments a cross join lateral private.assignment_outcome(a.id,(e->>'id')::uuid)v
  where a.session_id=(s->>'id')::uuid and a.class_id=cid)o
 where exists(select 1 from public.class_assignments where session_id=(s->>'id')::uuid and class_id=cid)
 ),'[]'::jsonb));
 end if;
 return result;
end$$;
