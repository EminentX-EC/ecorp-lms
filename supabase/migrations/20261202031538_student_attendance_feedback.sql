create table public.attendance_feedback(
 enrollment_id uuid not null, session_id uuid not null,class_id uuid not null,
 teacher_rating smallint not null check(teacher_rating between 1 and 3),ecorp_rating smallint not null check(ecorp_rating between 1 and 3),
 primary key(enrollment_id,session_id),
 foreign key(enrollment_id,session_id) references public.attendance_records(enrollment_id,session_id),
 foreign key(enrollment_id,class_id) references public.enrollments(id,class_id),
 foreign key(session_id,class_id) references public.class_sessions(id,class_id)
);
create index attendance_feedback_class on public.attendance_feedback(class_id);
alter table public.attendance_feedback enable row level security;
revoke all on public.attendance_feedback from public,anon,authenticated;
grant select on public.attendance_feedback to authenticated;
create policy attendance_feedback_read on public.attendance_feedback for select to authenticated
 using(private.can_teach(class_id) or private.owns_enrollment(enrollment_id));
create function private.protect_attendance_feedback() returns trigger language plpgsql set search_path='' as $$begin
 raise exception 'Phản hồi điểm danh chỉ được ghi một lần' using errcode='42501';end$$;
revoke all on function private.protect_attendance_feedback() from public,anon,authenticated;
create trigger attendance_feedback_immutable before update or delete or truncate on public.attendance_feedback for each statement execute function private.protect_attendance_feedback();
alter table public.attendance_feedback enable always trigger attendance_feedback_immutable;

create function private.check_in_with_feedback(wid uuid,teacher_rating smallint,ecorp_rating smallint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare w public.attendance_windows;e public.enrollments;r public.attendance_records;f public.attendance_feedback;begin
 if auth.uid() is null then raise exception 'Not authorized' using errcode='42501';end if;
 select * into w from public.attendance_windows where id=wid for share;
 select * into e from public.enrollments where class_id=w.class_id and student_id=auth.uid() for update;
 if e.id is null then raise exception 'Not authorized' using errcode='42501';end if;
 select * into r from public.attendance_records where enrollment_id=e.id and session_id=w.session_id;
 if found then
  select * into f from public.attendance_feedback where enrollment_id=e.id and session_id=w.session_id;
  return jsonb_build_object('checked_at',r.checked_at,'teacher_rating',f.teacher_rating,'ecorp_rating',f.ecorp_rating);
 end if;
 if teacher_rating is null or ecorp_rating is null or teacher_rating not between 1 and 3 or ecorp_rating not between 1 and 3 then raise exception 'Trả lời đủ hai câu hỏi' using errcode='22023';end if;
 if w.id is null or w.cancelled or w.closed_at is not null or clock_timestamp()<w.opened_at or clock_timestamp()>=w.closes_at then raise exception 'Ngoài thời gian điểm danh';end if;
 if e.status<>'active' or not exists(select 1 from public.attendance_window_members where window_id=wid and enrollment_id=e.id)
 or exists(select 1 from public.class_sessions where id=w.session_id and is_vlog)
 or exists(select 1 from public.classes where id=w.class_id and archived_at is not null) then raise exception 'Not authorized' using errcode='42501';end if;
 insert into public.attendance_records(enrollment_id,session_id,class_id,window_id) values(e.id,w.session_id,w.class_id,wid) returning * into r;
 insert into public.attendance_feedback values(e.id,w.session_id,w.class_id,teacher_rating,ecorp_rating);
 insert into public.audit_logs(actor_id,event,class_id,entity_id) values(auth.uid(),'attendance_checked',w.class_id,e.id);
 return jsonb_build_object('checked_at',r.checked_at,'teacher_rating',teacher_rating,'ecorp_rating',ecorp_rating);
end$$;
create function public.check_in_with_feedback(wid uuid,teacher_rating smallint,ecorp_rating smallint) returns jsonb
language sql security invoker set search_path='' as $$select private.check_in_with_feedback(wid,teacher_rating,ecorp_rating);$$;
revoke all on function private.check_in_with_feedback(uuid,smallint,smallint),public.check_in_with_feedback(uuid,smallint,smallint) from public,anon;
grant execute on function private.check_in_with_feedback(uuid,smallint,smallint),public.check_in_with_feedback(uuid,smallint,smallint) to authenticated;
-- Preserve legacy idempotent reads, but never allow a new check-in without feedback.
create or replace function private.check_in(wid uuid) returns void language plpgsql security definer set search_path='' as $$begin
 if auth.uid() is null or not exists(select 1 from public.attendance_records r join public.enrollments e on e.id=r.enrollment_id where r.window_id=wid and e.student_id=auth.uid()) then
 raise exception 'Điểm danh cần đủ hai phản hồi';end if;
end$$;

create function private.student_attendance_options() returns jsonb language plpgsql stable security definer set search_path='' as $$begin
 if auth.uid() is null then raise exception 'Not authorized' using errcode='42501';end if;
 return coalesce((select jsonb_agg(to_jsonb(x) order by x.is_open desc,(x.checked_at is not null) desc,abs(extract(epoch from x.starts_at-now()))) from (
 select e.id as enrollment_id,c.id as class_id,c.name as class_name,s.id as session_id,s.number,s.title,s.starts_at,
 w.id as window_id,w.opened_at,w.closes_at,
 (e.status='active' and c.archived_at is null and w.id is not null and not w.cancelled and w.closed_at is null and now()>=w.opened_at and now()<w.closes_at) as is_open,
 r.checked_at,f.teacher_rating,f.ecorp_rating
 from public.enrollments e join public.classes c on c.id=e.class_id join public.class_sessions s on s.class_id=c.id
 left join lateral(select * from public.attendance_windows where session_id=s.id order by opened_at desc limit 1)w on true
 left join public.attendance_records r on r.enrollment_id=e.id and r.session_id=s.id
 left join public.attendance_feedback f on f.enrollment_id=e.id and f.session_id=s.id
 where e.student_id=auth.uid() and not s.is_vlog and ((e.status='active' and c.archived_at is null) or r.checked_at is not null)
 )x),'[]'::jsonb);
end$$;
create function public.student_attendance_options() returns jsonb language sql stable security invoker set search_path='' as $$select private.student_attendance_options();$$;
revoke all on function private.student_attendance_options(),public.student_attendance_options() from public,anon;
grant execute on function private.student_attendance_options(),public.student_attendance_options() to authenticated;

alter function private.teacher_class_panel(uuid,text,uuid) rename to teacher_class_panel_without_feedback;
revoke execute on function private.teacher_class_panel_without_feedback(uuid,text,uuid) from authenticated;
create function private.teacher_class_panel(cid uuid,view_name text,target_enrollment uuid default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$declare result jsonb;begin
 if auth.uid() is null or not private.can_teach(cid) then raise exception 'Not authorized' using errcode='42501';end if;
 result:=private.teacher_class_panel_without_feedback(cid,view_name,target_enrollment);
 if view_name='attendance' then
 result:=result||jsonb_build_object('attendanceFeedback',coalesce((select jsonb_agg(to_jsonb(f)) from public.attendance_feedback f where class_id=cid),'[]'::jsonb));
 end if;
 return result;
end$$;
revoke all on function private.teacher_class_panel(uuid,text,uuid) from public,anon;
grant execute on function private.teacher_class_panel(uuid,text,uuid) to authenticated;
