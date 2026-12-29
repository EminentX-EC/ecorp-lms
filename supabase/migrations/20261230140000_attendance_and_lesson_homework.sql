-- Existing windows retain their original deadline. New windows end at the next Vietnamese midnight.
alter table public.attendance_windows drop constraint attendance_windows_check,
  alter column closes_at set default (((now() at time zone 'Asia/Ho_Chi_Minh')::date + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh'),
  add constraint attendance_window_positive check (closes_at > opened_at);

create or replace function private.open_attendance(cid uuid,sid uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare win jsonb; aid uuid;
begin
  perform private.require_cap('attendance.manage',cid,null);
  win := private.open_attendance_before_permissions(cid,sid);
  for aid in select a.id from public.class_assignments a
    where a.class_id=cid and a.session_id=sid and a.opened_at is null
      and exists(select from public.assignment_questions q where q.assignment_id=a.id)
    order by a.id
  loop
    perform private.open_assignment(aid);
  end loop;
  return win;
end $$;

-- Count elapsed Vlogs without manufacturing teacher windows or learner feedback.
create or replace function private.class_attendance(cid uuid)
returns table(enrollment_id uuid,session_id uuid,status text)
language sql stable security definer set search_path='' as $$
 select e.id,s.id,case
 when s.is_vlog then case when s.starts_at <= now() then 'present' else 'vlog' end
 when exists(select from public.attendance_records r where r.enrollment_id=e.id and r.session_id=s.id) then 'present'
 when exists(select from public.attendance_windows w join public.attendance_window_members m on m.window_id=w.id and m.enrollment_id=e.id where w.session_id=s.id and not w.cancelled and w.closes_at<=now()) then 'absent'
 else 'pending' end
 from public.enrollments e join public.class_sessions s on s.class_id=e.class_id where e.class_id=cid and private.can_teach(cid);
$$;

-- Keep closed-window denominators for absence, feedback and bonuses.
do $migration$
declare fn regprocedure; body text; old_text text; new_text text;
begin
  foreach fn in array array['private.teacher_course_report(boolean,uuid[])'::regprocedure,
    'private.teacher_dashboard_report_unfiltered()'::regprocedure,
    'private.class_list_report()'::regprocedure,
    'private.admin_dashboard_report(date)'::regprocedure,
    'private.record_teacher_session_care(uuid,uuid,uuid,uuid,smallint[],text)'::regprocedure,
    'private.student_dashboard_stats()'::regprocedure]
  loop
    body:=pg_get_functiondef(fn);
    if fn='private.student_dashboard_stats()'::regprocedure then
      old_text:=$str$'missed',(select missed from attendance where enrollment_id=m.id)$str$;
      new_text:=$str$'missed',coalesce((select missed from attendance where enrollment_id=m.id),0),
        'vlogs',(select count(*) from public.class_sessions s where s.class_id=m.class_id and s.is_vlog and s.starts_at<=now())$str$;
    elsif fn in ('private.teacher_course_report(boolean,uuid[])'::regprocedure,'private.teacher_dashboard_report_unfiltered()'::regprocedure) then
      old_text:=$str$'taught', s.closed_window is not null$str$;
      new_text:=$str$'taught', exists(select from public.attendance_windows aw where aw.session_id=s.id and not aw.cancelled and aw.opened_at<=now())$str$;
      body:=replace(body,'where s.class_id = r.class_id and s.closed_window is not null',
        'where s.class_id = r.class_id and exists(select from public.attendance_windows aw where aw.session_id=s.id and not aw.cancelled and aw.opened_at<=now())');
    elsif fn='private.admin_dashboard_report(date)'::regprocedure then
      old_text:='join public.attendance_windows w on w.session_id=s.id where not s.is_vlog and not w.cancelled and w.closes_at<=now()';
      new_text:=replace(old_text,'w.closes_at','w.opened_at');
    elsif fn='private.class_list_report()'::regprocedure then
      old_text:='w.closes_at<=now()';
      new_text:='w.opened_at<=now()';
    else
      old_text:='w.closes_at <= now()';
      new_text:='w.opened_at <= now()';
    end if;
    if strpos(body,old_text)=0 then raise exception 'Unexpected definition: %',fn; end if;
    execute replace(body,old_text,new_text);
  end loop;
end $migration$;
