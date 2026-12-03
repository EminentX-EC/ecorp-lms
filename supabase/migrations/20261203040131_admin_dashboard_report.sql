-- Aggregate-only dashboard. Admin check lives in the private implementation as well as the app.
create function private.admin_dashboard_report(report_month date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare period_end date;from_ts timestamptz;to_ts timestamptz;result jsonb;
begin
 if auth.uid() is null or not private.is_admin() then raise exception 'Not authorized' using errcode='42501';end if;
 if report_month is null or report_month<date '2000-01-01' or report_month>date '2100-12-01' or extract(day from report_month)<>1 then raise exception 'Invalid reporting month' using errcode='22023';end if;
 period_end:=(report_month+interval '1 month')::date;
 from_ts:=report_month::timestamp at time zone 'Asia/Ho_Chi_Minh';to_ts:=period_end::timestamp at time zone 'Asia/Ho_Chi_Minh';
 with scope as materialized(
  select c.* from public.classes c where (c.starts_on is null or c.starts_on<period_end) and (c.archived_at is null or c.archived_at>=from_ts)
 ), members as materialized(select e.* from public.enrollments e join scope c on c.id=e.class_id),
 sessions as materialized(select s.* from public.class_sessions s join scope c on c.id=s.class_id where s.starts_at>=from_ts and s.starts_at<to_ts),
 taught as materialized(
  select distinct s.class_id,s.id from sessions s join public.attendance_windows w on w.session_id=s.id where not s.is_vlog and not w.cancelled and w.closes_at<=now()
 ), attendance as materialized(
  select distinct s.class_id,s.id as session_id,m.enrollment_id,
   not exists(select 1 from public.attendance_records r where r.enrollment_id=m.enrollment_id and r.session_id=s.id) as absent
  from sessions s join public.attendance_windows w on w.session_id=s.id join public.attendance_window_members m on m.window_id=w.id
  where not s.is_vlog and not w.cancelled and w.closes_at<=now()
 ), work as materialized(
  select e.class_id,e.id as enrollment_id,a.id as assignment_id,o.status
  from members e join public.class_assignments a on a.class_id=e.class_id join sessions s on s.id=a.session_id
  cross join lateral private.assignment_outcome(a.id,e.id)o where e.status='active'
 ), abs_by_member as(select enrollment_id,count(*) filter(where absent) as absences from attendance group by enrollment_id),
 work_by_member as(select enrollment_id,count(*) filter(where status='not_completed') as missing from work group by enrollment_id),
 member_counts as(
  select e.class_id,count(*) as enrolled,count(*) filter(where e.status='active') as active,
   count(*) filter(where e.status='on_hold') as on_hold,count(*) filter(where e.status='withdrawn') as withdrawn,
   count(*) filter(where e.status='active' and (coalesce(a.absences,0)>=2 or coalesce(w.missing,0)>0)) as attention
  from members e left join abs_by_member a on a.enrollment_id=e.id left join work_by_member w on w.enrollment_id=e.id group by e.class_id
 ), teaching_counts as(select class_id,count(*) as taught from taught group by class_id),
 absence_counts as(select class_id,count(*) filter(where absent) as absences from attendance group by class_id),
 work_counts as(select class_id,count(*) filter(where status='not_completed') as missing from work group by class_id),
 care_counts as(select r.class_id,count(*) as visits from public.student_care_records r join scope c on c.id=r.class_id where r.created_at>=from_ts and r.created_at<to_ts group by r.class_id),
 feedback_counts as(
  select f.class_id,count(*) filter(where f.teacher_rating=1) as teacher_flags,count(*) filter(where f.ecorp_rating=1) as ecorp_flags
  from public.attendance_feedback f join public.attendance_records r on r.enrollment_id=f.enrollment_id and r.session_id=f.session_id join scope c on c.id=f.class_id
  where r.checked_at>=from_ts and r.checked_at<to_ts group by f.class_id
 ), class_metrics as materialized(
  select c.id,c.branch_id,c.name as code,c.archived_at is not null as ended,
   (c.starts_on>=report_month and c.starts_on<period_end) as new_class,
   coalesce(m.enrolled,0) as enrolled,coalesce(m.active,0) as active,coalesce(m.on_hold,0) as on_hold,coalesce(m.withdrawn,0) as withdrawn,coalesce(m.attention,0) as attention,
   coalesce(t.taught,0) as taught,coalesce(a.absences,0) as absences,coalesce(w.missing,0) as missing,
   case when m.active>0 and t.taught>0 then coalesce(a.absences,0)::numeric/(m.active*t.taught)*100 end as absence_percent,
   case when m.active>0 and t.taught>0 then coalesce(w.missing,0)::numeric/(m.active*t.taught)*100 end as missing_percent,
   coalesce(r.visits,0) as care_visits,coalesce(f.teacher_flags,0) as feedback_teacher,coalesce(f.ecorp_flags,0) as feedback_ecorp
  from scope c left join member_counts m on m.class_id=c.id left join teaching_counts t on t.class_id=c.id left join absence_counts a on a.class_id=c.id left join work_counts w on w.class_id=c.id left join care_counts r on r.class_id=c.id left join feedback_counts f on f.class_id=c.id
 ), branch_metrics as(
  select b.id,b.name,count(c.id) as classes,count(c.id) filter(where c.new_class) as new_classes,
   coalesce(sum(c.enrolled),0) as enrolled,coalesce(sum(c.active),0) as active,coalesce(sum(c.on_hold),0) as on_hold,coalesce(sum(c.withdrawn),0) as withdrawn,
   coalesce(sum(c.attention),0) as attention,coalesce(sum(c.taught),0) as taught,coalesce(sum(c.absences),0) as absences,coalesce(sum(c.missing),0) as missing,
   avg(c.absence_percent) as absence_percent,avg(c.missing_percent) as missing_percent,
   coalesce(sum(c.care_visits),0) as care_visits,coalesce(sum(c.feedback_teacher),0) as feedback_teacher,coalesce(sum(c.feedback_ecorp),0) as feedback_ecorp,
   coalesce(jsonb_agg(to_jsonb(c)-'branch_id'-'new_class' order by c.code,c.id) filter(where c.id is not null),'[]'::jsonb) as class_details,
   null::bigint as care_under_four,null::bigint as care_qlcl,null::bigint as care_cshv,null::bigint as care_tg,null::bigint as feedback_resolved,null::bigint as feedback_noted
  from public.branches b left join class_metrics c on c.branch_id=b.id group by b.id,b.name
 )
 select jsonb_build_object('month',to_char(report_month,'YYYY-MM'),'branches',coalesce(jsonb_agg(to_jsonb(b) order by b.name,b.id),'[]'::jsonb)) into result from branch_metrics b;
 return result;
end;$$;
revoke all on function private.admin_dashboard_report(date) from public,anon;
grant execute on function private.admin_dashboard_report(date) to authenticated;
create function public.admin_dashboard_report(report_month date) returns jsonb language sql stable security invoker set search_path='' as $$select private.admin_dashboard_report(report_month);$$;
revoke all on function public.admin_dashboard_report(date) from public,anon;
grant execute on function public.admin_dashboard_report(date) to authenticated;
