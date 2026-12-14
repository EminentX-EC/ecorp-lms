-- Student-only writes. Actor, submission time and request id are server assigned.
create function private.is_current_student() returns boolean language sql stable security definer set search_path='' as $$
  select private.account_active(auth.uid()) and private.staff_role(auth.uid())='student'
    and exists(select 1 from public.profiles where id=auth.uid())
$$;
revoke all on function private.is_current_student() from public,anon;
grant execute on function private.is_current_student() to authenticated;

create table public.student_support_requests(
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references public.profiles(id),
  category text not null check(category in ('lesson','account','other')),
  subject text not null check(char_length(btrim(subject)) between 1 and 160),
  message text not null check(char_length(btrim(message)) between 10 and 2000),
  created_at timestamptz not null default now()
);
create index student_support_owner on public.student_support_requests(student_id,created_at desc);
alter table public.student_support_requests enable row level security;
revoke all on public.student_support_requests from public,anon,authenticated;
grant select,insert(category,subject,message) on public.student_support_requests to authenticated;
create policy student_request_insert on public.student_support_requests for insert to authenticated
with check ((select private.is_current_student()) and student_id=(select auth.uid()));
create policy student_request_read on public.student_support_requests for select to authenticated
using ((select private.is_current_student()) and student_id=(select auth.uid()));

create table public.student_notice_reads(
  student_id uuid not null default auth.uid() references public.profiles(id),
  notice_key text not null check(length(notice_key) between 1 and 100),
  read_at timestamptz not null default now(),
  primary key(student_id,notice_key)
);
alter table public.student_notice_reads enable row level security;
revoke all on public.student_notice_reads from public,anon,authenticated;
grant select,insert(notice_key) on public.student_notice_reads to authenticated;
create policy student_read_status on public.student_notice_reads for select to authenticated
using ((select private.is_current_student()) and student_id=(select auth.uid()));
create policy student_mark_read on public.student_notice_reads for insert to authenticated
with check ((select private.is_current_student()) and student_id=(select auth.uid()) and
 (notice_key like 'system:%' or exists (select 1 from public.class_notices n join public.enrollments e on e.class_id=n.class_id
 where n.id::text=notice_key and e.student_id=(select auth.uid()))));

-- Only the signed-in learner's active classes. No names, individual peer scores or ratings.
create function private.student_dashboard_stats() returns jsonb language sql stable security definer set search_path='' as $$
with mine as (
 select e.class_id,e.id from public.enrollments e join public.classes c on c.id=e.class_id
 where e.student_id=auth.uid() and private.is_current_student() and e.status='active'
 and c.deleted_at is null and c.archived_at is null
), windows as (
 select distinct on(w.session_id) w.session_id,w.id,w.class_id
 from public.attendance_windows w join mine m using(class_id)
 join public.class_sessions s on s.id=w.session_id
 where not w.cancelled and w.closes_at<=now() and not s.is_vlog
 order by w.session_id,w.closes_at desc,w.id
), attendance as (
 select w.class_id,wm.enrollment_id,count(*) filter(where r.enrollment_id is null) missed
 from windows w join public.attendance_window_members wm on wm.window_id=w.id
 left join public.attendance_records r on r.session_id=w.session_id and r.enrollment_id=wm.enrollment_id
 group by w.class_id,wm.enrollment_id
), results as (
 select e.class_id,p.* from public.published_results p join public.enrollments e on e.id=p.enrollment_id
 join mine m on e.class_id=m.class_id
), lessons as (
 select class_id, l->>'number' number,avg((l->>'score')::numeric) score from results
 cross join lateral jsonb_array_elements(lesson_scores) l group by 1,2 having count(l->>'score')>=3
)
select coalesce(jsonb_agg(jsonb_build_object('classId',m.class_id,
 'missed',(select missed from attendance where enrollment_id=m.id),
 'averageMissed',(select avg(missed) from attendance where class_id=m.class_id having count(*)>=3),
 'lessons',(select jsonb_object_agg(number,score) from lessons where class_id=m.class_id),
 'averages',(select jsonb_build_array(avg(lesson_average),avg(mid),avg(final),avg(overall))
 from results where class_id=m.class_id having count(*)>=3)
)), '[]'::jsonb) from mine m
$$;
create function public.student_dashboard_stats() returns jsonb language sql stable security invoker set search_path='' as $$
 select private.student_dashboard_stats()
$$;
revoke all on function private.student_dashboard_stats(), public.student_dashboard_stats() from public,anon;
grant execute on function private.student_dashboard_stats(), public.student_dashboard_stats() to authenticated;
