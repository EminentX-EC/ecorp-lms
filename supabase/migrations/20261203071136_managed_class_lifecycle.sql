-- Guarded class metadata lifecycle. Deletion retains every historical record.
alter table public.classes add column deleted_at timestamptz;
alter table public.classes add column metadata_revision integer not null default 0;
-- Persist teacher identity independently of their last class assignment.
create table public.teaching_staff(user_id uuid primary key references public.profiles(id));
insert into public.teaching_staff(user_id)select distinct teacher_id from public.class_teachers t where not exists(select 1 from public.platform_admins a where a.user_id=t.teacher_id)and not exists(select 1 from public.branch_managers b where b.manager_id=t.teacher_id);
alter table public.teaching_staff enable row level security;
revoke all on public.teaching_staff from public,anon,authenticated;
grant select on public.teaching_staff to authenticated;
create policy teaching_staff_read on public.teaching_staff for select to authenticated using(user_id=(select auth.uid())or private.is_admin());
create or replace function private.can_teach(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
select auth.uid() is not null and exists(select 1 from public.classes c where c.id=cid and c.deleted_at is null and (private.is_admin() or exists(select 1 from public.class_teachers t where t.class_id=cid and t.teacher_id=auth.uid()) or private.manages_branch(c.branch_id)));$$;

create function private.class_management_options() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not(private.is_admin() or exists(select 1 from public.branch_managers where manager_id=auth.uid()))then raise exception 'Not authorized' using errcode='42501';end if;
 return jsonb_build_object(
 'branches',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'name',b.name)order by b.name)from public.branches b where private.manages_branch(b.id)),'[]'),
 'versions',coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'name',coalesce(co.name,v.title),'track',coalesce(p.name,'—'))order by p.name,co.name,v.id)from public.course_versions v left join public.course_version_catalog vc on vc.course_version_id=v.id left join public.courses co on co.id=vc.course_id left join public.learning_paths p on p.id=co.learning_path_id),'[]'),
 'teachers',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.full_name,'gender',p.gender)order by p.full_name,p.id)from public.profiles p where exists(select 1 from public.teaching_staff t where t.user_id=p.id)and not exists(select 1 from public.platform_admins a where a.user_id=p.id)and not exists(select 1 from public.branch_managers b where b.manager_id=p.id)),'[]'),
 'classes',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'branch_id',c.branch_id,'course_version_id',c.course_version_id,'name',c.name,'starts_on',c.starts_on,'start_time',c.start_time,'end_time',c.end_time,'schedule_days',c.schedule_days,'revision',c.metadata_revision,'locked_course',exists(select 1 from public.class_sessions s where s.class_id=c.id)or exists(select 1 from public.enrollments e where e.class_id=c.id),'teacher_id',(select t.teacher_id from public.class_teachers t where t.class_id=c.id order by t.teacher_id limit 1))order by c.name,c.id)from public.classes c where c.deleted_at is null and private.manages_branch(c.branch_id)),'[]'));
end$$;
create function public.class_management_options()returns jsonb language sql stable security invoker set search_path=''as $$select private.class_management_options();$$;

create function private.class_list_report()returns jsonb language plpgsql stable security definer set search_path=''as $$
begin
 if auth.uid() is null then raise exception 'Not authorized' using errcode='42501';end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'overview',private.teacher_class_overview(c.id)-'followUp','planned',(select count(*)from public.class_sessions s where s.class_id=c.id),'vlogs',(select count(*)from public.class_sessions s where s.class_id=c.id and s.is_vlog),'taught',(select count(distinct s.id)from public.class_sessions s join public.attendance_windows w on w.session_id=s.id where s.class_id=c.id and not s.is_vlog and not w.cancelled and w.closes_at<=now()))order by c.name,c.id)from public.classes c where c.deleted_at is null and private.can_teach(c.id)),'[]');
end$$;
create function public.class_list_report()returns jsonb language sql stable security invoker set search_path=''as $$select private.class_list_report();$$;

create function private.save_managed_class(payload jsonb)returns uuid language plpgsql security definer set search_path=''as $$
declare cid uuid:=(payload->>'id')::uuid;bid uuid:=(payload->>'branch_id')::uuid;vid uuid:=(payload->>'course_version_id')::uuid;tid uuid:=(payload->>'teacher_id')::uuid;
 old public.classes%rowtype;is_new boolean:=(payload->>'is_new')::boolean;days integer[];st time:=(payload->>'start_time')::time;et time:=(payload->>'end_time')::time;d date:=(payload->>'starts_on')::date;class_name text:=btrim(payload->>'name');r record;next_day date;existing_teacher uuid;aa record;qq record;aid uuid;qid uuid;
begin
 if auth.uid() is null or bid is null or not private.manages_branch(bid)then raise exception 'Not authorized' using errcode='42501';end if;
 if cid is null or is_new is null or vid is null or tid is null or class_name is null or length(class_name)not between 1 and 80 or d is null or d<date'2000-01-01'or d>date'2100-12-31' then raise exception 'Thông tin lớp không hợp lệ' using errcode='22023';end if;
 select array_agg(x::integer order by ord)into days from jsonb_array_elements_text(payload->'schedule_days')with ordinality a(x,ord);
 if days is null or not(days=array[1,3,5]or days=array[2,4])or st is null or et is null or not((st=time'14:00'and et=time'16:00')or(st=time'17:30'and et=time'19:30')or(st=time'19:30'and et=time'21:30'))then raise exception 'Ca học hoặc thứ học không hợp lệ'using errcode='22023';end if;
 if not exists(select 1 from public.course_versions where id=vid)or not exists(select 1 from public.teaching_staff where user_id=tid)or exists(select 1 from public.platform_admins where user_id=tid)or exists(select 1 from public.branch_managers where manager_id=tid)then raise exception 'Khóa học hoặc giáo viên không hợp lệ'using errcode='22023';end if;
 select * into old from public.classes where id=cid for update;
 if found then
  if not private.manages_branch(old.branch_id)or old.deleted_at is not null then raise exception 'Not authorized'using errcode='42501';end if;
  if is_new then
   if old.branch_id=bid and old.course_version_id=vid and old.name=class_name and old.starts_on=d and old.schedule_days=days and old.start_time=st and old.end_time=et and exists(select 1 from public.class_teachers where class_id=cid and teacher_id=tid)then return cid;end if;
   raise exception 'Yêu cầu tạo lớp bị trùng'using errcode='23505';
  end if;
  if old.metadata_revision is distinct from (payload->>'revision')::integer then raise exception 'Lớp vừa được cập nhật. Hãy tải lại thông tin.'using errcode='40001';end if;
  if old.archived_at is not null then raise exception 'Lớp đã kết thúc không thể thay đổi'using errcode='22023';end if;
  if vid<>old.course_version_id and(exists(select 1 from public.class_sessions where class_id=cid)or exists(select 1 from public.enrollments where class_id=cid))then raise exception 'Không thể đổi khóa học của lớp đã có dữ liệu'using errcode='22023';end if;
  if(select count(*)from public.class_teachers where class_id=cid)>1 then raise exception 'Lớp có nhiều giáo viên; cần giữ nguyên phân công hiện tại'using errcode='22023';end if;
 elsif not is_new then raise exception 'Không tìm thấy lớp'using errcode='22023';end if;
 -- Serialize conflict checks for the selected teacher.
 perform 1 from public.profiles where id=tid for update;
 if exists(select 1 from public.classes c join public.class_teachers t on t.class_id=c.id where t.teacher_id=tid and c.id<>cid and c.deleted_at is null and c.archived_at is null and c.schedule_days&&days and c.start_time<et and c.end_time>st)then raise exception 'Giáo viên đang có lớp trùng thứ và ca học.'using errcode='23514';end if;
 if is_new then
  insert into public.classes(id,branch_id,course_version_id,name,starts_on,schedule_days,start_time,end_time)values(cid,bid,vid,class_name,d,days,st,et);
  -- Copy only the agreed session structure for this immutable version. No student work or scores.
  if exists(select 1 from public.class_sessions s join public.classes c on c.id=s.class_id where c.course_version_id=vid group by s.number having count(distinct jsonb_build_array(s.title,s.curriculum_lesson_id,s.is_vlog))>1)then raise exception 'Cấu trúc khóa học chưa thống nhất. Vui lòng kiểm tra khóa học.'using errcode='22023';end if;
  next_day:=d;
  for r in select distinct s.number,s.title,s.curriculum_lesson_id,s.is_vlog from public.class_sessions s join public.classes c on c.id=s.class_id where c.course_version_id=vid order by s.number loop
   while not(extract(isodow from next_day)::integer=any(days))loop next_day:=next_day+1;end loop;
   insert into public.class_sessions(class_id,curriculum_lesson_id,number,title,starts_at,is_vlog)values(cid,r.curriculum_lesson_id,r.number,r.title,(next_day+st)at time zone'Asia/Ho_Chi_Minh',r.is_vlog);next_day:=next_day+1;
  end loop;
 -- Instantiate centrally prescribed template exercises, still locked; never copy attempts/grades.
  for aa in select distinct on(s.number,a.template_id)s.number,a.id as source_id,a.title,a.template_id from public.class_assignments a join public.classes c on c.id=a.class_id join public.class_sessions s on s.id=a.session_id where c.course_version_id=vid and a.class_id<>cid and a.template_id is not null order by s.number,a.template_id,a.id loop
   insert into public.class_assignments(class_id,session_id,title,template_id)select cid,s.id,aa.title,aa.template_id from public.class_sessions s where s.class_id=cid and s.number=aa.number returning id into aid;
   for qq in select * from public.assignment_questions where assignment_id=aa.source_id order by position loop
    insert into public.assignment_questions(assignment_id,position,kind,prompt,max_points,options,ui_key)values(aid,qq.position,qq.kind,qq.prompt,qq.max_points,qq.options,qq.ui_key)returning id into qid;
    insert into private.answer_keys(question_id,correct_option)select qid,k.correct_option from private.answer_keys k where k.question_id=qq.id;
   end loop;
  end loop;
 else
  update public.classes set branch_id=bid,course_version_id=vid,name=class_name,starts_on=d,schedule_days=days,start_time=st,end_time=et,metadata_revision=metadata_revision+1 where id=cid;
  if days is distinct from old.schedule_days or st is distinct from old.start_time or et is distinct from old.end_time or d is distinct from old.starts_on then
   next_day:=greatest(d,(now()at time zone'Asia/Ho_Chi_Minh')::date);
   for r in select s.* from public.class_sessions s where s.class_id=cid order by s.number loop
    if r.starts_at<=now()or exists(select 1 from public.attendance_windows w where w.session_id=r.id)or exists(select 1 from public.class_assignments a where a.session_id=r.id and a.opened_at is not null)then next_day:=greatest(next_day,(r.starts_at at time zone'Asia/Ho_Chi_Minh')::date+1);continue;end if;
    while not(extract(isodow from next_day)::integer=any(days))or(next_day+st)at time zone'Asia/Ho_Chi_Minh'<=now()loop next_day:=next_day+1;end loop;
    update public.class_sessions set starts_at=(next_day+st)at time zone'Asia/Ho_Chi_Minh'where id=r.id;next_day:=next_day+1;
   end loop;
  end if;
 end if;
 delete from public.class_teachers where class_id=cid;
 insert into public.class_teachers(class_id,teacher_id)values(cid,tid);
 insert into public.audit_logs(actor_id,event,class_id,entity_id,before_value,after_value)values(auth.uid(),case when is_new then 'class_created'else'class_metadata_changed'end,cid,cid,case when not is_new then to_jsonb(old)end,payload-'is_new');
 return cid;
end$$;
create function public.save_managed_class(payload jsonb)returns uuid language sql security invoker set search_path=''as $$select private.save_managed_class(payload);$$;
create function private.delete_managed_class(cid uuid,expected_revision integer)returns void language plpgsql security definer set search_path=''as $$declare old public.classes%rowtype;begin
 select * into old from public.classes where id=cid for update;
 if auth.uid()is null or not found or not private.manages_branch(old.branch_id)then raise exception 'Not authorized'using errcode='42501';end if;
 if old.deleted_at is not null then return;end if;
 if old.metadata_revision<>expected_revision then raise exception 'Lớp vừa được cập nhật. Hãy tải lại thông tin.'using errcode='40001';end if;
 update public.classes set deleted_at=now(),archived_at=coalesce(archived_at,now()),metadata_revision=metadata_revision+1 where id=cid;
 insert into public.audit_logs(actor_id,event,class_id,entity_id,before_value,after_value)values(auth.uid(),'class_deleted',cid,cid,to_jsonb(old),jsonb_build_object('deleted_at',now()));
end$$;
create function public.delete_managed_class(cid uuid,expected_revision integer)returns void language sql security invoker set search_path=''as $$select private.delete_managed_class(cid,expected_revision);$$;
revoke all on function private.class_management_options(),private.class_list_report(),private.save_managed_class(jsonb),private.delete_managed_class(uuid,integer),public.class_management_options(),public.class_list_report(),public.save_managed_class(jsonb),public.delete_managed_class(uuid,integer)from public,anon;
grant execute on function private.class_management_options(),private.class_list_report(),private.save_managed_class(jsonb),private.delete_managed_class(uuid,integer),public.class_management_options(),public.class_list_report(),public.save_managed_class(jsonb),public.delete_managed_class(uuid,integer)to authenticated;

-- Aggregate-only dashboard. Admin check lives in the private implementation as well as the app.
create or replace function private.admin_dashboard_report(report_month date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare period_end date;from_ts timestamptz;to_ts timestamptz;result jsonb;
begin
 if auth.uid() is null or not private.is_admin() then raise exception 'Not authorized' using errcode='42501';end if;
 if report_month is null or report_month<date '2000-01-01' or report_month>date '2100-12-01' or extract(day from report_month)<>1 then raise exception 'Invalid reporting month' using errcode='22023';end if;
 period_end:=(report_month+interval '1 month')::date;
 from_ts:=report_month::timestamp at time zone 'Asia/Ho_Chi_Minh';to_ts:=period_end::timestamp at time zone 'Asia/Ho_Chi_Minh';
 with scope as materialized(
  select c.* from public.classes c where c.deleted_at is null and (c.starts_on is null or c.starts_on<period_end) and (c.archived_at is null or c.archived_at>=from_ts)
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
