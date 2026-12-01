-- Teacher demographics, class schedule, persisted attendance windows and scoped reads.
alter table public.profiles add column gender text check(gender in ('male','female','other')),
 add column birth_year integer check(birth_year between 1900 and 2100);
alter table public.course_versions add column vlog_lessons integer[] not null default '{}';
alter table public.classes add column schedule_days integer[] not null default '{}',
 add column start_time time, add column end_time time;
alter table public.class_sessions add column is_vlog boolean not null default false;
create function private.session_vlog_default() returns trigger language plpgsql set search_path='' as $$begin
 if exists(select 1 from public.classes c join public.course_versions v on v.id=c.course_version_id where c.id=new.class_id and new.number=any(v.vlog_lessons)) then new.is_vlog:=true;end if;
 return new;end$$;
revoke all on function private.session_vlog_default() from public,anon,authenticated;
create trigger session_vlog_default before insert on public.class_sessions for each row execute function private.session_vlog_default();

create table public.attendance_windows(
 id uuid primary key default gen_random_uuid(),class_id uuid not null references public.classes,
 session_id uuid not null,opened_at timestamptz not null default now(),closes_at timestamptz not null default now()+interval '3 hours',
 closed_at timestamptz,cancelled boolean not null default false,opened_by uuid not null references public.profiles,
 foreign key(session_id,class_id) references public.class_sessions(id,class_id),unique(id,class_id),
 check(closes_at=opened_at+interval '3 hours'),check(closed_at is null or closed_at>=opened_at)
);
create index attendance_windows_class on public.attendance_windows(class_id,session_id);
create table public.attendance_window_members(
 window_id uuid not null,class_id uuid not null,enrollment_id uuid not null,
 primary key(window_id,enrollment_id),
 foreign key(window_id,class_id) references public.attendance_windows(id,class_id),
 foreign key(enrollment_id,class_id) references public.enrollments(id,class_id)
);
create index attendance_members_enrollment on public.attendance_window_members(enrollment_id);
create table public.attendance_records(
 enrollment_id uuid not null,session_id uuid not null,class_id uuid not null,window_id uuid not null,
 checked_at timestamptz not null default now(),primary key(enrollment_id,session_id),
 foreign key(enrollment_id,class_id) references public.enrollments(id,class_id),
 foreign key(session_id,class_id) references public.class_sessions(id,class_id),
 foreign key(window_id,enrollment_id) references public.attendance_window_members(window_id,enrollment_id)
);
create index attendance_records_class on public.attendance_records(class_id,session_id);
do $$declare t text;begin foreach t in array array['attendance_windows','attendance_window_members','attendance_records'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
end loop;end$$;
create policy attendance_windows_read on public.attendance_windows for select to authenticated using(private.can_access(class_id));
create policy attendance_members_read on public.attendance_window_members for select to authenticated using(private.can_teach(class_id) or private.owns_enrollment(enrollment_id));
create policy attendance_records_read on public.attendance_records for select to authenticated using(private.can_teach(class_id) or private.owns_enrollment(enrollment_id));

create function private.open_attendance(cid uuid,sid uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare w public.attendance_windows;begin
 if auth.uid() is null or not private.can_teach(cid) then raise exception 'Not authorized' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(cid::text,0));
 if not exists(select 1 from public.class_sessions s join public.classes c on c.id=s.class_id where s.id=sid and s.class_id=cid and not s.is_vlog and c.archived_at is null) then raise exception 'Không thể điểm danh buổi này';end if;
 select * into w from public.attendance_windows where class_id=cid and closed_at is null and closes_at>now() and not cancelled order by opened_at desc limit 1;
 if found then
  if w.session_id=sid then return to_jsonb(w);end if;
  raise exception 'Lớp đang điểm danh buổi khác. Hãy đóng phiên hiện tại trước.';
 end if;
 if exists(select 1 from public.attendance_windows where session_id=sid and not cancelled and closes_at<=now()) then raise exception 'Buổi này đã kết thúc điểm danh';end if;
 insert into public.attendance_windows(class_id,session_id,opened_by) values(cid,sid,auth.uid()) returning * into w;
 insert into public.attendance_window_members(window_id,class_id,enrollment_id) select w.id,cid,id from public.enrollments where class_id=cid and status='active';
 insert into public.audit_logs(actor_id,event,class_id,entity_id,after_value) values(auth.uid(),'attendance_opened',cid,w.id,to_jsonb(w));
 return to_jsonb(w);
end$$;
create function private.close_attendance(wid uuid) returns void language plpgsql security definer set search_path='' as $$
declare w public.attendance_windows;begin
 select * into w from public.attendance_windows where id=wid;
 if not found or auth.uid() is null or not private.can_teach(w.class_id) then raise exception 'Not authorized' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(w.class_id::text,0));
 select * into w from public.attendance_windows where id=wid for update;
 if w.closed_at is not null then return;end if;
 -- Closing a mistaken window preserves checks but never creates absences.
 if w.closes_at<=now() then raise exception 'Phiên đã tự kết thúc';end if;
 update public.attendance_windows set closed_at=now(),cancelled=true where id=wid;
 insert into public.audit_logs(actor_id,event,class_id,entity_id,before_value) values(auth.uid(),'attendance_cancelled',w.class_id,w.id,to_jsonb(w));
end$$;
create function private.check_in(wid uuid) returns void language plpgsql security definer set search_path='' as $$
declare w public.attendance_windows;eid uuid;begin
 select * into w from public.attendance_windows where id=wid for share;
 if not found or auth.uid() is null or w.cancelled or w.closed_at is not null or now()<w.opened_at or now()>=w.closes_at then raise exception 'Ngoài thời gian điểm danh';end if;
 select e.id into eid from public.enrollments e join public.attendance_window_members m on m.enrollment_id=e.id and m.window_id=wid where e.class_id=w.class_id and e.student_id=auth.uid() and e.status='active' for share of e;
 if eid is null or exists(select 1 from public.class_sessions where id=w.session_id and is_vlog) then raise exception 'Not authorized' using errcode='42501';end if;
 insert into public.attendance_records(enrollment_id,session_id,class_id,window_id) values(eid,w.session_id,w.class_id,wid) on conflict do nothing;
 if found then insert into public.audit_logs(actor_id,event,class_id,entity_id) values(auth.uid(),'attendance_checked',w.class_id,eid);end if;
end$$;
create function public.open_attendance(cid uuid,sid uuid) returns jsonb language sql security invoker set search_path='' as $$select private.open_attendance(cid,sid);$$;
create function public.close_attendance(wid uuid) returns void language sql security invoker set search_path='' as $$select private.close_attendance(wid);$$;
create function public.check_in(wid uuid) returns void language sql security invoker set search_path='' as $$select private.check_in(wid);$$;
revoke all on function private.open_attendance(uuid,uuid),private.close_attendance(uuid),private.check_in(uuid),public.open_attendance(uuid,uuid),public.close_attendance(uuid),public.check_in(uuid) from public,anon;
grant execute on function private.open_attendance(uuid,uuid),private.close_attendance(uuid),private.check_in(uuid),public.open_attendance(uuid,uuid),public.close_attendance(uuid),public.check_in(uuid) to authenticated;

create function private.class_attendance(cid uuid)
returns table(enrollment_id uuid,session_id uuid,status text) language sql stable security definer set search_path='' as $$
 select e.id,s.id,case when s.is_vlog then 'vlog'
 when exists(select 1 from public.attendance_records r where r.enrollment_id=e.id and r.session_id=s.id) then 'present'
 when exists(select 1 from public.attendance_windows w join public.attendance_window_members m on m.window_id=w.id and m.enrollment_id=e.id where w.session_id=s.id and not w.cancelled and w.closes_at<=now()) then 'absent'
 else 'pending' end
 from public.enrollments e join public.class_sessions s on s.class_id=e.class_id where e.class_id=cid and private.can_teach(cid);
$$;
revoke all on function private.class_attendance(uuid) from public,anon,authenticated;
create function public.teacher_attendance_summary() returns table(class_id uuid,enrollment_id uuid,absence_count bigint)
language sql stable security definer set search_path='' as $$
 select c.id,a.enrollment_id,count(*) filter(where a.status='absent')
 from public.classes c cross join lateral private.class_attendance(c.id) a
 where auth.uid() is not null and private.can_teach(c.id) group by c.id,a.enrollment_id;
$$;
revoke all on function public.teacher_attendance_summary() from public,anon;
grant execute on function public.teacher_attendance_summary() to authenticated;

create function private.update_student_details(cid uuid,pid uuid,new_name text,new_phone text,new_gender text,new_birth_year integer,next_status text)
returns void language plpgsql security definer set search_path='' as $$
declare e public.enrollments;old_value jsonb;begin
 if auth.uid() is null or not private.can_teach(cid) then raise exception 'Not authorized' using errcode='42501';end if;
 select * into e from public.enrollments where class_id=cid and student_id=pid for update;
 if not found then raise exception 'Not authorized' using errcode='42501';end if;
 if length(trim(new_name)) not between 2 and 150 or length(coalesce(new_phone,''))>30 or (new_gender is not null and new_gender not in ('male','female','other')) or (new_birth_year is not null and (new_birth_year<1900 or new_birth_year>extract(year from now()))) then raise exception 'Thông tin không hợp lệ';end if;
 if next_status not in ('active','on_hold','withdrawn','completed') or (e.status='completed' and next_status<>'completed') or (e.status<>'completed' and next_status='completed') then raise exception 'Trạng thái không hợp lệ';end if;
 select jsonb_build_object('gender',gender,'birth_year',birth_year) into old_value from public.profiles where id=pid for update;
 perform private.update_profile(pid,new_name,new_phone);
 update public.profiles set gender=new_gender,birth_year=new_birth_year where id=pid;
 if e.status<>next_status then perform private.set_enrollment(cid,pid,next_status);end if;
 insert into public.audit_logs(actor_id,event,class_id,entity_id,before_value,after_value) values(auth.uid(),'student_details_updated',cid,pid,old_value,jsonb_build_object('gender',new_gender,'birth_year',new_birth_year));
end$$;
create function public.update_student_details(cid uuid,pid uuid,new_name text,new_phone text,new_gender text,new_birth_year integer,next_status text)
returns void language sql security invoker set search_path='' as $$select private.update_student_details(cid,pid,new_name,new_phone,new_gender,new_birth_year,next_status);$$;
revoke all on function private.update_student_details(uuid,uuid,text,text,text,integer,text),public.update_student_details(uuid,uuid,text,text,text,integer,text) from public,anon;
grant execute on function private.update_student_details(uuid,uuid,text,text,text,integer,text),public.update_student_details(uuid,uuid,text,text,text,integer,text) to authenticated;

-- Extend the existing fast snapshot, preserving the single RPC per tab.
alter function private.teacher_class_panel(uuid,text,uuid) rename to teacher_class_panel_base;
revoke execute on function private.teacher_class_panel_base(uuid,text,uuid) from authenticated;
create function private.teacher_class_panel(cid uuid,view_name text,target_enrollment uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;att jsonb;members jsonb;win jsonb;begin
 if auth.uid() is null or not private.can_teach(cid) then raise exception 'Not authorized' using errcode='42501';end if;
 if view_name not in ('grades','roster','attendance','tests','assignments','grading') then raise exception 'Invalid tab';end if;
 result:=private.teacher_class_panel_base(cid,case when view_name in ('attendance','tests') then 'roster' else view_name end,target_enrollment);
 select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'full_name',p.full_name,'phone',p.phone,'gender',p.gender,'birth_year',p.birth_year)),'[]') into members from public.profiles p where p.id in (select (e->>'student_id')::uuid from jsonb_array_elements(result->'enrollments') e);
 select coalesce(jsonb_agg(to_jsonb(a)),'[]') into att from private.class_attendance(cid) a where view_name in ('grades','attendance');
 select coalesce(jsonb_agg(to_jsonb(w) order by opened_at desc),'[]') into win from public.attendance_windows w where class_id=cid;
 return result||jsonb_build_object('students',members,'attendance',att,'attendanceWindows',win);
end$$;
revoke all on function private.teacher_class_panel(uuid,text,uuid) from public,anon;
grant execute on function private.teacher_class_panel(uuid,text,uuid) to authenticated;
create or replace function public.teacher_class_panel(cid uuid,view_name text,target_enrollment uuid default null)
returns jsonb language sql stable security invoker set search_path='' as $$select private.teacher_class_panel(cid,view_name,target_enrollment);$$;

-- Only the named synthetic cohort is configured; no submissions/grades are seeded.
update public.profiles set gender=case full_name when 'Demo GV Lan Anh' then 'female' else 'male' end where full_name in ('Demo GV Lan Anh','Demo GV Minh Khoa');
update public.branches set name='Cầu Giấy' where name='ECORP · DEMO Testing' and not exists(select 1 from public.branches where name='Cầu Giấy');
update public.classes c set schedule_days=case p.full_name when 'Demo GV Lan Anh' then array[1,3,5] else array[2,4] end,
 start_time=case p.full_name when 'Demo GV Lan Anh' then '17:30'::time else '19:30'::time end,
 end_time=case p.full_name when 'Demo GV Lan Anh' then '19:30'::time else '21:30'::time end
 from public.class_teachers t join public.profiles p on p.id=t.teacher_id
 where t.class_id=c.id and c.archived_at is null and p.full_name in ('Demo GV Lan Anh','Demo GV Minh Khoa');
-- Existing curriculum versions are immutable. Configure the already-approved
-- Vlog cadence on the named demo class sessions, without rewriting a version.
-- New course versions can declare vlog_lessons at creation time.
update public.class_sessions s set is_vlog=(s.number%3=0 and s.number<=24)
 from public.classes c where s.class_id=c.id and c.archived_at is null and c.schedule_days<>'{}';
-- Align existing synthetic session dates to the class timetable, without touching assignment deadlines.
with dates as (
 select c.id,c.start_time,d::date as lesson_date,row_number() over(partition by c.id order by d) as n
 from public.classes c cross join lateral (select min(starts_at at time zone 'Asia/Ho_Chi_Minh')::date as first_date from public.class_sessions where class_id=c.id) first
 cross join lateral generate_series(first.first_date,first.first_date+180,interval '1 day') d
 where c.archived_at is null and c.schedule_days<>'{}' and extract(isodow from d)=any(c.schedule_days)
)
update public.class_sessions s set starts_at=(dates.lesson_date+dates.start_time) at time zone 'Asia/Ho_Chi_Minh' from dates where s.class_id=dates.id and s.number=dates.n;
