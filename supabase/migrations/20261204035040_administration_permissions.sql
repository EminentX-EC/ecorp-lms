-- Action permissions are enforced in RPCs and RLS; CSKH never inherits teaching access.
create table public.staff_accounts(user_id uuid primary key references public.profiles(id),role text not null check(role in('admin','qlcl','teacher','cskh','student')),enabled boolean not null default true,revision integer not null default 0);
insert into public.staff_accounts(user_id,role)select p.id,case when exists(select 1 from public.platform_admins a where a.user_id=p.id)then 'admin' when exists(select 1 from public.branch_managers m where m.manager_id=p.id)then 'qlcl' when exists(select 1 from public.teaching_staff t where t.user_id=p.id)or exists(select 1 from public.class_teachers t where t.teacher_id=p.id)or exists(select 1 from public.branch_staff bs where bs.user_id=p.id)then 'teacher' else 'student'end from public.profiles p;
create table public.staff_scopes(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id),branch_id uuid references public.branches(id),class_id uuid references public.classes(id),check(num_nonnulls(branch_id,class_id)=1),unique(user_id,branch_id),unique(user_id,class_id));
create table public.permission_catalog(code text primary key,label text not null,area text not null,available boolean not null default true);
insert into public.permission_catalog(code,label,area,available)values
('class.view','Xem lớp','classes',true),('class.create','Tạo lớp','classes',true),('class.edit','Sửa lớp','classes',true),('class.delete','Xóa lớp','classes',true),
('roster.view','Xem danh sách học viên','classes',true),('roster.manage','Thêm / sửa học viên và ghi danh','classes',true),
('attendance.view','Xem chuyên cần','classes',true),('attendance.manage','Mở / đóng điểm danh','classes',true),
('assignment.view','Xem / Preview bài tập lớp','classes',true),('assignment.unlock','Unlock bài tập','classes',true),('assignment.reset','Reset Homework','classes',true),
('grades.view','Xem bảng điểm','classes',true),('grades.manage','Chấm bài / nhập điểm thi','classes',true),('grades.publish','Công bố điểm','classes',true),
('feedback.view','Xem phản hồi điểm danh','care',true),('care.view','Xem phiếu CSHV','care',true),('care.create','Tạo phiếu CSHV','care',true),
('course.view','Truy cập Đào tạo','content',true),('course.create','Tạo khóa học','content',true),('course.delete','Xóa Lesson','content',true),('course.edit','Sửa khóa học','content',false),('lesson.write','Biên soạn Bài học','content',false),('exercise.write','Biên soạn Bài tập','content',false),('content.publish','Xuất bản nội dung','content',false),
('notice.create','Gửi thông báo lớp','content',true),('notice.broadcast','Gửi thông báo diện rộng','content',false),('report.view','Xem thống kê lớp','classes',true);
create table public.role_permissions(role text not null check(role in('qlcl','teacher','cskh','student')),code text not null references public.permission_catalog(code),allowed boolean not null,primary key(role,code));
insert into public.role_permissions select r,code,case when r='cskh'then code in('roster.view','care.view','care.create')when r='student'then false when r='qlcl'then area in('classes','care')or code='notice.create'else (area in('classes','care')and code not in('class.create','class.edit','class.delete'))or code='notice.create'end from public.permission_catalog cross join unnest(array['qlcl','teacher','cskh','student'])r;
create table public.user_permission_grants(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id),code text not null references public.permission_catalog(code),scope_type text not null check(scope_type in('assigned','course')),course_version_id uuid references public.course_versions(id),check((scope_type='assigned'and course_version_id is null)or(scope_type='course'and course_version_id is not null)),unique nulls not distinct(user_id,code,scope_type,course_version_id));
insert into public.user_permission_grants(user_id,code,scope_type)select g.user_id,c,'assigned'from public.authoring_grants g cross join unnest(array['course.view','course.create','course.delete'])c;
create table private.administration_revision(id boolean primary key default true check(id),revision integer not null default 0);
insert into private.administration_revision values(true,0);
alter table private.administration_revision enable row level security;
revoke all on private.administration_revision from public,anon,authenticated;
create policy administration_revision_deny on private.administration_revision to authenticated using(false);
create function private.account_active(pid uuid)returns boolean language sql stable security definer set search_path=''as $$select pid is not null and coalesce((select enabled from public.staff_accounts where user_id=pid),true)$$;
create function private.staff_role(pid uuid)returns text language sql stable security definer set search_path=''as $$select coalesce((select role from public.staff_accounts where user_id=pid),case when exists(select 1 from public.platform_admins where user_id=pid)then 'admin' when exists(select 1 from public.branch_managers where manager_id=pid)then 'qlcl' when exists(select 1 from public.teaching_staff where user_id=pid)or exists(select 1 from public.class_teachers where teacher_id=pid)or exists(select 1 from public.branch_staff where user_id=pid)then 'teacher'else 'student'end)$$;
create or replace function private.is_admin()returns boolean language sql stable security definer set search_path=''as $$select private.account_active(auth.uid())and private.staff_role(auth.uid())='admin'$$;
create function private.actor_scope(pid uuid,cid uuid)returns boolean language sql stable security definer set search_path=''as $$select exists(select 1 from public.classes c where c.id=cid and c.deleted_at is null and(private.staff_role(pid)='admin'or(private.staff_role(pid)='teacher'and exists(select 1 from public.class_teachers t where t.class_id=c.id and t.teacher_id=pid))or(private.staff_role(pid)='qlcl'and exists(select 1 from public.branch_managers m where m.branch_id=c.branch_id and m.manager_id=pid))or(private.staff_role(pid)='cskh'and exists(select 1 from public.staff_scopes s where s.user_id=pid and(s.class_id=c.id or s.branch_id=c.branch_id)))))$$;
create function private.actor_has(pid uuid,cap text,cid uuid default null,vid uuid default null)returns boolean language sql stable security definer set search_path=''as $$select private.account_active(pid)and(private.staff_role(pid)='admin'or(private.staff_role(pid)<>'student'and(private.staff_role(pid)<>'cskh'or cap in('roster.view','care.view','care.create'))and(cid is null or private.actor_scope(pid,cid))and(exists(select 1 from public.role_permissions r where r.role=private.staff_role(pid)and r.code=cap and r.allowed)or exists(select 1 from public.user_permission_grants g where g.user_id=pid and g.code=cap and(g.scope_type='assigned'or(g.scope_type='course'and g.course_version_id=vid))))))$$;
create function private.require_cap(cap text,cid uuid default null,vid uuid default null)returns void language plpgsql stable security definer set search_path=''as $$begin if not private.actor_has(auth.uid(),cap,cid,vid)then raise exception 'Không có quyền thực hiện thao tác này.'using errcode='42501';end if;end$$;
create or replace function private.can_teach(cid uuid)returns boolean language sql stable security definer set search_path=''as $$select private.staff_role(auth.uid())<>'cskh'and private.actor_has(auth.uid(),'class.view',cid)$$;
create or replace function private.can_access(cid uuid)returns boolean language sql stable security definer set search_path=''as $$select private.account_active(auth.uid())and(private.can_teach(cid)or exists(select 1 from public.enrollments where class_id=cid and student_id=auth.uid()))$$;
create or replace function private.owns_enrollment(eid uuid)returns boolean language sql stable security definer set search_path=''as $$select private.account_active(auth.uid())and exists(select 1 from public.enrollments where id=eid and student_id=auth.uid())$$;
create or replace function private.can_author()returns boolean language sql stable security definer set search_path=''as $$select private.actor_has(auth.uid(),'course.view')or exists(select 1 from public.user_permission_grants g where g.user_id=auth.uid()and g.code='course.view'and private.account_active(auth.uid())and private.staff_role(auth.uid())in('qlcl','teacher'))$$;
create or replace function private.manages_branch(bid uuid)returns boolean language sql stable security definer set search_path=''as $$select private.account_active(auth.uid())and(private.is_admin()or exists(select 1 from public.branch_managers where branch_id=bid and manager_id=auth.uid()))$$;
create or replace function private.is_staff_account(pid uuid)returns boolean language sql stable security definer set search_path=''as $$select private.staff_role(pid)<>'student'$$;
create or replace function private.can_enroll_student(actor uuid,cid uuid)returns boolean language sql stable security definer set search_path=''as $$select private.actor_has(actor,'roster.manage',cid)and exists(select 1 from public.classes where id=cid and archived_at is null and deleted_at is null)$$;
create function private.account_context()returns jsonb language plpgsql stable security definer set search_path=''as $$begin
 if auth.uid()is null then raise exception 'Not authorized'using errcode='42501';end if;
 return jsonb_build_object('role',private.staff_role(auth.uid()),'enabled',private.account_active(auth.uid()),'permissions',coalesce((select jsonb_agg(code)from public.permission_catalog p where private.actor_has(auth.uid(),p.code)or exists(select 1 from public.user_permission_grants g where g.user_id=auth.uid()and g.code=p.code and private.staff_role(auth.uid())in('qlcl','teacher')and private.account_active(auth.uid()))),'[]'),'classIds',coalesce((select jsonb_agg(c.id)from public.classes c where private.actor_has(auth.uid(),'class.view',c.id)or(private.staff_role(auth.uid())='cskh'and private.actor_has(auth.uid(),'roster.view',c.id))),'[]'));
end$$;

do $$declare t text;begin foreach t in array array['staff_accounts','staff_scopes','permission_catalog','role_permissions','user_permission_grants']loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from public,anon,authenticated',t);execute format('grant select on public.%I to authenticated',t);end loop;end$$;
create policy staff_account_read on public.staff_accounts for select to authenticated using(user_id=auth.uid()or private.is_admin());
create policy staff_scope_read on public.staff_scopes for select to authenticated using(user_id=auth.uid()or private.is_admin());
create policy permission_catalog_read on public.permission_catalog for select to authenticated using(private.account_active(auth.uid()));
create policy role_permissions_read on public.role_permissions for select to authenticated using(private.account_active(auth.uid()));
create policy user_grants_read on public.user_permission_grants for select to authenticated using(user_id=auth.uid()or private.is_admin());
-- Restrictive guards intersect legacy policies, including direct REST reads.
do $$declare t text;begin for t in select tablename from pg_tables where schemaname='public'loop execute format('create policy account_enabled_guard on public.%I as restrictive for all to authenticated using(private.account_active(auth.uid()))with check(private.account_active(auth.uid()))',t);end loop;end$$;
create policy account_enabled_guard on storage.objects as restrictive for all to authenticated using(private.account_active(auth.uid()))with check(private.account_active(auth.uid()));
create policy care_classes_read on public.classes for select to authenticated using(private.actor_has(auth.uid(),'roster.view',id)or private.actor_has(auth.uid(),'care.view',id));
create policy care_enrollments_read on public.enrollments for select to authenticated using(private.actor_has(auth.uid(),'roster.view',class_id)or private.actor_has(auth.uid(),'care.view',class_id));
create policy care_profiles_read on public.profiles for select to authenticated using(exists(select 1 from public.enrollments e where e.student_id=profiles.id and(private.actor_has(auth.uid(),'roster.view',e.class_id)or private.actor_has(auth.uid(),'care.view',e.class_id))));
create policy care_records_scoped_read on public.student_care_records for select to authenticated using(private.actor_has(auth.uid(),'care.view',class_id));
create policy care_records_permission on public.student_care_records as restrictive for select to authenticated using(private.actor_has(auth.uid(),'care.view',class_id));
create policy notices_permission on public.class_notices as restrictive for insert to authenticated with check(private.actor_has(auth.uid(),'notice.create',class_id));

create or replace function private.record_student_care(cid uuid,eid uuid,nonce uuid,answers smallint[],comment_text text default '') returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); person text; previous public.student_care_records; result uuid; visit integer; clean_notes text:=btrim(coalesce(comment_text,''));
begin
  if actor is null or not private.actor_has(auth.uid(),'care.create',cid) then raise exception 'Không có quyền chăm sóc lớp này' using errcode='42501'; end if;
  if nonce is null or answers is null or array_ndims(answers)<>1 or cardinality(answers)<>5 or array_position(answers,null) is not null or not (answers <@ array[1,2,3]::smallint[]) or char_length(clean_notes)>4000 then
    raise exception 'Kiểm tra lại năm câu trả lời và nội dung góp ý' using errcode='22023';
  end if;
  -- Serialize visits per enrollment; retries cannot create duplicate records.
  perform 1 from public.enrollments where id=eid and class_id=cid for update;
  if not found then raise exception 'Học viên không thuộc lớp này' using errcode='22023'; end if;
  select * into previous from public.student_care_records where actor_id=actor and request_id=nonce;
  if found then
    if previous.class_id<>cid or previous.enrollment_id<>eid or previous.ratings<>answers or previous.notes<>clean_notes then
      raise exception 'Mã phiếu đã được sử dụng' using errcode='22023';
    end if;
    return previous.id;
  end if;
  select full_name into person from public.profiles where id=actor;
  select coalesce(max(visit_number),0)+1 into visit from public.student_care_records where enrollment_id=eid;
  insert into public.student_care_records(class_id,enrollment_id,actor_id,actor_name,request_id,visit_number,ratings,notes)
    values(cid,eid,actor,coalesce(person,'Nhân viên ECORP'),nonce,visit,answers,clean_notes) returning id into result;
  insert into public.audit_logs(actor_id,event,class_id,entity_id,after_value)
    values(actor,'student_care_recorded',cid,result,jsonb_build_object('enrollment_id',eid,'visit_number',visit,'form_version',1));
  return result;
end;$$;
revoke all on function private.record_student_care(uuid,uuid,uuid,smallint[],text) from public,anon,authenticated;
grant execute on function private.record_student_care(uuid,uuid,uuid,smallint[],text) to authenticated;

create policy action_read_guard on public.class_assignments as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or (private.actor_has(auth.uid(),'assignment.view',class_id)or private.actor_has(auth.uid(),'grades.view',class_id)));

create policy action_read_guard on public.assignment_questions as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or (exists(select 1 from public.class_assignments a where a.id=assignment_id and(private.actor_has(auth.uid(),'assignment.view',a.class_id)or private.actor_has(auth.uid(),'grades.view',a.class_id)))));

create policy action_read_guard on public.submissions as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or (private.actor_has(auth.uid(),'assignment.view',class_id)or private.actor_has(auth.uid(),'grades.view',class_id)));

create policy action_read_guard on public.submission_answers as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or (exists(select 1 from public.submissions s where s.id=submission_id and private.actor_has(auth.uid(),'grades.view',s.class_id))));

create policy action_read_guard on public.lesson_results as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or (private.actor_has(auth.uid(),'grades.view',class_id)));

create policy action_read_guard on public.assessment_scores as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or (exists(select 1 from public.enrollments e where e.id=enrollment_id and private.actor_has(auth.uid(),'grades.view',e.class_id))));

create policy action_read_guard on public.published_results as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or (exists(select 1 from public.enrollments e where e.id=enrollment_id and private.actor_has(auth.uid(),'grades.view',e.class_id))));

create policy action_read_guard on public.attendance_records as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or (private.actor_has(auth.uid(),'attendance.view',class_id)));

create policy action_read_guard on public.attendance_windows as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or (private.actor_has(auth.uid(),'attendance.view',class_id)or private.actor_has(auth.uid(),'attendance.manage',class_id)));

create policy action_read_guard on public.attendance_window_members as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or (private.actor_has(auth.uid(),'attendance.view',class_id)or private.actor_has(auth.uid(),'attendance.manage',class_id)));

create policy action_read_guard on public.attendance_feedback as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or (private.actor_has(auth.uid(),'feedback.view',class_id)));

alter function private.open_assignment(uuid)rename to open_assignment_before_permissions;
revoke all on function private.open_assignment_before_permissions(uuid)from public,anon,authenticated;
create function private.open_assignment(aid uuid)returns timestamptz language plpgsql security definer set search_path=''as $$begin perform private.require_cap('assignment.unlock',(select class_id from public.class_assignments where id=aid),null);return private.open_assignment_before_permissions(aid);end$$;
revoke all on function private.open_assignment(uuid)from public,anon;grant execute on function private.open_assignment(uuid)to authenticated;

alter function private.open_attendance(uuid,uuid)rename to open_attendance_before_permissions;
revoke all on function private.open_attendance_before_permissions(uuid,uuid)from public,anon,authenticated;
create function private.open_attendance(cid uuid,sid uuid)returns jsonb language plpgsql security definer set search_path=''as $$begin perform private.require_cap('attendance.manage',cid,null);return private.open_attendance_before_permissions(cid,sid);end$$;
revoke all on function private.open_attendance(uuid,uuid)from public,anon;grant execute on function private.open_attendance(uuid,uuid)to authenticated;

alter function private.close_attendance(uuid)rename to close_attendance_before_permissions;
revoke all on function private.close_attendance_before_permissions(uuid)from public,anon,authenticated;
create function private.close_attendance(wid uuid)returns void language plpgsql security definer set search_path=''as $$begin perform private.require_cap('attendance.manage',(select class_id from public.attendance_windows where id=wid),null);perform private.close_attendance_before_permissions(wid);return;end$$;
revoke all on function private.close_attendance(uuid)from public,anon;grant execute on function private.close_attendance(uuid)to authenticated;

alter function private.reset_homework(uuid,uuid,uuid)rename to reset_homework_before_permissions;
revoke all on function private.reset_homework_before_permissions(uuid,uuid,uuid)from public,anon,authenticated;
create function private.reset_homework(eid uuid,sid uuid,nonce uuid)returns integer language plpgsql security definer set search_path=''as $$begin perform private.require_cap('assignment.reset',(select class_id from public.enrollments where id=eid),null);return private.reset_homework_before_permissions(eid,sid,nonce);end$$;
revoke all on function private.reset_homework(uuid,uuid,uuid)from public,anon;grant execute on function private.reset_homework(uuid,uuid,uuid)to authenticated;

alter function private.update_student_details(uuid,uuid,text,text,text,integer,text)rename to update_student_details_before_permissions;
revoke all on function private.update_student_details_before_permissions(uuid,uuid,text,text,text,integer,text)from public,anon,authenticated;
create function private.update_student_details(cid uuid,pid uuid,new_name text,new_phone text,new_gender text,new_birth_year integer,next_status text)returns void language plpgsql security definer set search_path=''as $$begin perform private.require_cap('roster.manage',cid,null);perform private.update_student_details_before_permissions(cid,pid,new_name,new_phone,new_gender,new_birth_year,next_status);return;end$$;
revoke all on function private.update_student_details(uuid,uuid,text,text,text,integer,text)from public,anon;grant execute on function private.update_student_details(uuid,uuid,text,text,text,integer,text)to authenticated;

alter function private.set_enrollment(uuid,uuid,text)rename to set_enrollment_before_permissions;
revoke all on function private.set_enrollment_before_permissions(uuid,uuid,text)from public,anon,authenticated;
create function private.set_enrollment(cid uuid,pid uuid,next_status text)returns uuid language plpgsql security definer set search_path=''as $$begin perform private.require_cap('roster.manage',cid,null);return private.set_enrollment_before_permissions(cid,pid,next_status);end$$;
revoke all on function private.set_enrollment(uuid,uuid,text)from public,anon;grant execute on function private.set_enrollment(uuid,uuid,text)to authenticated;

alter function private.grade_written(uuid,numeric)rename to grade_written_before_permissions;
revoke all on function private.grade_written_before_permissions(uuid,numeric)from public,anon,authenticated;
create function private.grade_written(answer_id uuid,points numeric)returns void language plpgsql security definer set search_path=''as $$begin perform private.require_cap('grades.manage',(select s.class_id from public.submission_answers v join public.submissions s on s.id=v.submission_id where v.id=answer_id),null);perform private.grade_written_before_permissions(answer_id,points);return;end$$;
revoke all on function private.grade_written(uuid,numeric)from public,anon;grant execute on function private.grade_written(uuid,numeric)to authenticated;

alter function private.override_answer_score(uuid,numeric,text)rename to override_answer_score_before_permissions;
revoke all on function private.override_answer_score_before_permissions(uuid,numeric,text)from public,anon,authenticated;
create function private.override_answer_score(answer_id uuid,points numeric,reason text)returns void language plpgsql security definer set search_path=''as $$begin perform private.require_cap('grades.manage',(select s.class_id from public.submission_answers v join public.submissions s on s.id=v.submission_id where v.id=answer_id),null);perform private.override_answer_score_before_permissions(answer_id,points,reason);return;end$$;
revoke all on function private.override_answer_score(uuid,numeric,text)from public,anon;grant execute on function private.override_answer_score(uuid,numeric,text)to authenticated;

alter function private.save_assessments(uuid,jsonb)rename to save_assessments_before_permissions;
revoke all on function private.save_assessments_before_permissions(uuid,jsonb)from public,anon,authenticated;
create function private.save_assessments(eid uuid,values_json jsonb)returns void language plpgsql security definer set search_path=''as $$begin perform private.require_cap('grades.manage',(select class_id from public.enrollments where id=eid),null);perform private.save_assessments_before_permissions(eid,values_json);return;end$$;
revoke all on function private.save_assessments(uuid,jsonb)from public,anon;grant execute on function private.save_assessments(uuid,jsonb)to authenticated;

alter function private.publish_scores(uuid)rename to publish_scores_before_permissions;
revoke all on function private.publish_scores_before_permissions(uuid)from public,anon,authenticated;
create function private.publish_scores(eid uuid)returns void language plpgsql security definer set search_path=''as $$begin perform private.require_cap('grades.publish',(select class_id from public.enrollments where id=eid),null);perform private.publish_scores_before_permissions(eid);return;end$$;
revoke all on function private.publish_scores(uuid)from public,anon;grant execute on function private.publish_scores(uuid)to authenticated;

alter function private.delete_managed_class(uuid,integer)rename to delete_managed_class_before_permissions;
revoke all on function private.delete_managed_class_before_permissions(uuid,integer)from public,anon,authenticated;
create function private.delete_managed_class(cid uuid,expected_revision integer)returns void language plpgsql security definer set search_path=''as $$begin perform private.require_cap('class.delete',cid,null);perform private.delete_managed_class_before_permissions(cid,expected_revision);return;end$$;
revoke all on function private.delete_managed_class(uuid,integer)from public,anon;grant execute on function private.delete_managed_class(uuid,integer)to authenticated;

alter function private.create_training_courses(jsonb)rename to create_training_courses_before_permissions;
revoke all on function private.create_training_courses_before_permissions(jsonb)from public,anon,authenticated;
create function private.create_training_courses(payload jsonb)returns jsonb language plpgsql security definer set search_path=''as $$begin perform private.require_cap('course.create',null,null);return private.create_training_courses_before_permissions(payload);end$$;
revoke all on function private.create_training_courses(jsonb)from public,anon;grant execute on function private.create_training_courses(jsonb)to authenticated;

alter function private.delete_training_lessons(uuid,integer[])rename to delete_training_lessons_before_permissions;
revoke all on function private.delete_training_lessons_before_permissions(uuid,integer[])from public,anon,authenticated;
create function private.delete_training_lessons(vid uuid,numbers integer[])returns integer language plpgsql security definer set search_path=''as $$begin perform private.require_cap('course.delete',null,vid);return private.delete_training_lessons_before_permissions(vid,numbers);end$$;
revoke all on function private.delete_training_lessons(uuid,integer[])from public,anon;grant execute on function private.delete_training_lessons(uuid,integer[])to authenticated;

alter function private.check_teacher_preview(uuid,jsonb)rename to check_teacher_preview_before_permissions;
revoke all on function private.check_teacher_preview_before_permissions(uuid,jsonb)from public,anon,authenticated;
create function private.check_teacher_preview(aid uuid,answers jsonb)returns jsonb language plpgsql security definer set search_path=''as $$begin perform private.require_cap('assignment.view',(select class_id from public.class_assignments where id=aid),null);return private.check_teacher_preview_before_permissions(aid,answers);end$$;
revoke all on function private.check_teacher_preview(uuid,jsonb)from public,anon;grant execute on function private.check_teacher_preview(uuid,jsonb)to authenticated;

alter function private.teacher_class_panel(uuid,text,uuid)rename to teacher_class_panel_before_permissions;
revoke all on function private.teacher_class_panel_before_permissions(uuid,text,uuid)from public,anon,authenticated;
create function private.teacher_class_panel(cid uuid,view_name text,target_enrollment uuid default null)returns jsonb language plpgsql stable security definer set search_path=''as $$declare result jsonb;cap text;begin
 cap:=case view_name when 'roster'then 'roster.view'when 'care'then 'care.view'when 'attendance'then 'attendance.view'when 'grades'then 'grades.view'when 'grading'then 'grades.view'when 'assignments'then 'assignment.view'else 'report.view'end;
 perform private.require_cap(cap,cid);
 result:=private.teacher_class_panel_before_permissions(cid,case when view_name='care'then 'roster'else view_name end,target_enrollment);
 if not private.actor_has(auth.uid(),'care.view',cid)then result:=jsonb_set(result,'{care}','[]');end if;
 if not private.actor_has(auth.uid(),'feedback.view',cid)then result:=jsonb_set(result,'{attendanceFeedback}','[]');end if;
 if not private.actor_has(auth.uid(),'roster.view',cid)and view_name='overview'then result:=jsonb_set(result,'{overview,followUp}','[]');end if;
 if view_name='assignments'then result:=jsonb_set(result,'{submissions}',coalesce((select jsonb_agg(value-'submission_answers')from jsonb_array_elements(result->'submissions')),'[]'));end if;
 return result;
end$$;
revoke all on function private.teacher_class_panel(uuid,text,uuid)from public,anon;
grant execute on function private.teacher_class_panel(uuid,text,uuid)to authenticated;
create or replace function private.teacher_attendance_summary()returns table(class_id uuid,enrollment_id uuid,absence_count bigint)language sql stable security definer set search_path=''as $$
select c.id,a.enrollment_id,count(*)filter(where a.status='absent')from public.classes c cross join lateral private.class_attendance(c.id)a where private.actor_has(auth.uid(),'attendance.view',c.id)group by c.id,a.enrollment_id;$$;

alter function private.save_managed_class(jsonb)rename to save_managed_class_before_permissions;
revoke all on function private.save_managed_class_before_permissions(jsonb)from public,anon,authenticated;
create function private.save_managed_class(payload jsonb)returns uuid language plpgsql security definer set search_path=''as $$begin
 if(payload->>'is_new')::boolean then
  if not private.actor_has(auth.uid(),'class.create')or not private.manages_branch((payload->>'branch_id')::uuid)then raise exception 'Không có quyền tạo lớp.'using errcode='42501';end if;
 else perform private.require_cap('class.edit',(payload->>'id')::uuid);end if;
 return private.save_managed_class_before_permissions(payload);
end$$;
revoke all on function private.save_managed_class(jsonb)from public,anon;
grant execute on function private.save_managed_class(jsonb)to authenticated;

alter function private.update_profile(uuid,text,text)rename to update_profile_before_permissions;
revoke all on function private.update_profile_before_permissions(uuid,text,text)from public,anon,authenticated;
create function private.update_profile(pid uuid,new_name text,new_phone text)returns void language plpgsql security definer set search_path=''as $$begin
 if not exists(select 1 from public.enrollments e where e.student_id=pid and private.actor_has(auth.uid(),'roster.manage',e.class_id))and not private.is_admin()then raise exception 'Not authorized'using errcode='42501';end if;
 perform private.update_profile_before_permissions(pid,new_name,new_phone);
end$$;
revoke all on function private.update_profile(uuid,text,text)from public,anon;grant execute on function private.update_profile(uuid,text,text)to authenticated;

revoke all on function private.account_active(uuid),private.staff_role(uuid),private.actor_scope(uuid,uuid),private.actor_has(uuid,text,uuid,uuid),private.require_cap(text,uuid,uuid)from public,anon;
grant execute on function private.account_active(uuid),private.staff_role(uuid),private.actor_scope(uuid,uuid),private.actor_has(uuid,text,uuid,uuid),private.require_cap(text,uuid,uuid)to authenticated;
-- CSKH receives a deliberately narrow shared class/roster contract.
create function private.care_class_list()returns jsonb language plpgsql stable security definer set search_path=''as $$begin
 if private.staff_role(auth.uid())<>'cskh'or not private.account_active(auth.uid())then raise exception 'Not authorized'using errcode='42501';end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'course',v.title,'branch',b.name,'students',(select count(*)from public.enrollments e where e.class_id=c.id)))from public.classes c join public.course_versions v on v.id=c.course_version_id join public.branches b on b.id=c.branch_id where private.actor_has(auth.uid(),'roster.view',c.id)),'[]');end$$;
create function private.care_class_panel(cid uuid)returns jsonb language plpgsql stable security definer set search_path=''as $$declare result jsonb;begin
 if private.staff_role(auth.uid())<>'cskh'then raise exception 'Not authorized'using errcode='42501';end if;
 perform private.require_cap('roster.view',cid);
 with c as(select c.*,to_jsonb(v)course_versions,v.title course,b.name room from public.classes c join public.course_versions v on v.id=c.course_version_id join public.branches b on b.id=c.branch_id where c.id=cid),e as(select * from public.enrollments where class_id=cid)
 select jsonb_build_object('classes',(select jsonb_agg(to_jsonb(c)-'course'-'room')from c),'summaries',(select jsonb_agg(jsonb_build_object('id',id,'code',name,'course',course,'room',room,'track','—','students',(select count(*)from e),'ended',archived_at is not null,'days','—','time','—','teacherName','—','attention',false,'attentionCount',0))from c),'enrollments',coalesce((select jsonb_agg(to_jsonb(e))from e),'[]'),'students',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'full_name',p.full_name,'phone',p.phone,'gender',p.gender,'birth_year',p.birth_year,'email',u.email))from public.profiles p join auth.users u on u.id=p.id where exists(select 1 from e where student_id=p.id)),'[]'),'sessions','[]'::jsonb,'assignments','[]'::jsonb,'lessons','[]'::jsonb,'assessments','[]'::jsonb,'published','[]'::jsonb,'policies','[]'::jsonb,'questions','[]'::jsonb,'submissions','[]'::jsonb,'care','[]'::jsonb,'attendance','[]'::jsonb,'attendanceWindows','[]'::jsonb,'permissions',jsonb_build_array('roster.view','care.view','care.create'))into result;return result;
end$$;

create function private.admin_accounts(q text default '',page integer default 0)returns jsonb language plpgsql stable security definer set search_path=''as $$begin
 if not private.is_admin()then raise exception 'Not authorized'using errcode='42501';end if;
 if page not between 0 and 10000 or length(q)>150 then raise exception 'Invalid filter'using errcode='22023';end if;
 return jsonb_build_object('total',(select count(*)from public.profiles p join auth.users u on u.id=p.id where p.full_name ilike '%'||q||'%'or u.email ilike '%'||q||'%'),'items',coalesce((select jsonb_agg(to_jsonb(x))from(select p.id,p.full_name,p.phone,p.gender,p.birth_year,u.email,private.staff_role(p.id)role,private.account_active(p.id)enabled,coalesce(a.revision,0)revision,coalesce((select jsonb_agg(to_jsonb(s)-'id'-'user_id')from public.staff_scopes s where s.user_id=p.id),'[]')scopes,coalesce((select jsonb_agg(jsonb_build_object('branch_id',branch_id,'class_id',null))from public.branch_managers where manager_id=p.id),'[]')"legacyBranches",coalesce((select jsonb_agg(jsonb_build_object('branch_id',null,'class_id',class_id))from public.class_teachers where teacher_id=p.id),'[]')"legacyClasses",coalesce((select jsonb_agg(to_jsonb(g)-'id'-'user_id')from public.user_permission_grants g where g.user_id=p.id),'[]')grants from public.profiles p join auth.users u on u.id=p.id left join public.staff_accounts a on a.user_id=p.id where p.full_name ilike '%'||q||'%'or u.email ilike '%'||q||'%'order by p.full_name,p.id limit 30 offset page*30)x),'[]'));
end$$;
create function public.admin_accounts(q text default '',page integer default 0)returns jsonb language sql stable security invoker set search_path=''as $$select private.admin_accounts(q,page)$$;
create function private.administration_snapshot()returns jsonb language plpgsql stable security definer set search_path=''as $$begin
 if not private.is_admin()then raise exception 'Not authorized'using errcode='42501';end if;
 return jsonb_build_object('revision',(select revision from private.administration_revision),'catalog',(select jsonb_agg(to_jsonb(p)order by area,code)from public.permission_catalog p),'roles',(select jsonb_agg(to_jsonb(r))from public.role_permissions r),'branches',(select coalesce(jsonb_agg(to_jsonb(b)order by name),'[]')from public.branches b),'classes',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'branch_id',branch_id)order by name),'[]')from public.classes where deleted_at is null),'courses',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',title)order by title),'[]')from public.course_versions),'accounts',private.admin_accounts(),'history',coalesce((select jsonb_agg(to_jsonb(x))from(select a.id,a.event,a.created_at,p.full_name actor,a.entity_id from public.audit_logs a left join public.profiles p on p.id=a.actor_id where a.event in('role_permissions_changed','staff_account_saved','user_permissions_changed')order by a.created_at desc limit 50)x),'[]'));
end$$;
create function public.administration_snapshot()returns jsonb language sql stable security invoker set search_path=''as $$select private.administration_snapshot()$$;
create function private.save_role_permissions(payload jsonb)returns void language plpgsql security definer set search_path=''as $$declare r text:=payload->>'role';rev integer;before_state jsonb;begin
 perform pg_advisory_xact_lock(40212026);
 perform 1 from public.staff_accounts where user_id=auth.uid()and role='admin'and enabled for update;
 if not found then raise exception 'Not authorized'using errcode='42501';end if;
 if coalesce(payload->>'revision','')!~'^[0-9]+$'then raise exception 'Thiếu phiên bản cập nhật.'using errcode='22023';end if;
 if not private.is_admin()then raise exception 'Not authorized'using errcode='42501';end if;
 if r is null or r not in('qlcl','teacher')or jsonb_typeof(payload->'allowed')is distinct from 'array'then raise exception 'Vai trò này có bộ quyền cố định.'using errcode='22023';end if;
 select revision into rev from private.administration_revision for update;
 if rev<>(payload->>'revision')::integer then raise exception 'Quyền đã thay đổi. Vui lòng tải lại.'using errcode='40001';end if;
 if exists(select 1 from jsonb_array_elements_text(payload->'allowed')c where not exists(select 1 from public.permission_catalog p where p.code=c and p.available))then raise exception 'Quyền chưa khả dụng.'using errcode='22023';end if;
 select jsonb_agg(to_jsonb(x))into before_state from public.role_permissions x where role=r;
 update public.role_permissions x set allowed=exists(select 1 from jsonb_array_elements_text(payload->'allowed')c where c=x.code)where role=r and exists(select 1 from public.permission_catalog p where p.code=x.code and p.available);
 update private.administration_revision set revision=revision+1;
 insert into public.audit_logs(actor_id,event,before_value,after_value)values(auth.uid(),'role_permissions_changed',before_state,payload-'revision');
end$$;
create function public.save_role_permissions(payload jsonb)returns void language sql security invoker set search_path=''as $$select private.save_role_permissions(payload)$$;
create function private.save_user_permissions(payload jsonb)returns void language plpgsql security definer set search_path=''as $$declare pid uuid:=(payload->>'user_id')::uuid;rev integer;g jsonb;begin
 perform pg_advisory_xact_lock(40212026);
 perform 1 from public.staff_accounts where user_id=auth.uid()and role='admin'and enabled for update;
 if not found then raise exception 'Not authorized'using errcode='42501';end if;
 if coalesce(payload->>'revision','')!~'^[0-9]+$'then raise exception 'Thiếu phiên bản cập nhật.'using errcode='22023';end if;
 if not private.is_admin()then raise exception 'Not authorized'using errcode='42501';end if;
 if pid=auth.uid()or private.staff_role(pid)not in('teacher','qlcl')or jsonb_typeof(payload->'grants')is distinct from 'array'then raise exception 'Không thể cấp quyền bổ sung cho tài khoản này.'using errcode='22023';end if;
 select revision into rev from public.staff_accounts where user_id=pid for update;
 if rev is null or rev<>(payload->>'revision')::integer then raise exception 'Tài khoản đã thay đổi. Vui lòng tải lại.'using errcode='40001';end if;
 if jsonb_array_length(payload->'grants')>80 then raise exception 'Quá nhiều quyền.'using errcode='22023';end if;
 delete from public.authoring_grants where user_id=pid;
 delete from public.user_permission_grants where user_id=pid;
 for g in select value from jsonb_array_elements(payload->'grants')loop
  if not exists(select 1 from public.permission_catalog where code=g->>'code'and available)or g->>'scope_type'not in('assigned','course')or(g->>'scope_type'='course'and g->>'code'not like 'course.%')then raise exception 'Quyền hoặc phạm vi không hợp lệ.'using errcode='22023';end if;
  insert into public.user_permission_grants(user_id,code,scope_type,course_version_id)values(pid,g->>'code',g->>'scope_type',nullif(g->>'course_version_id','')::uuid)on conflict do nothing;
 end loop;
 update public.staff_accounts set revision=revision+1 where user_id=pid;
 insert into public.audit_logs(actor_id,event,entity_id,after_value)values(auth.uid(),'user_permissions_changed',pid,payload-'revision');
end$$;
create function public.save_user_permissions(payload jsonb)returns void language sql security invoker set search_path=''as $$select private.save_user_permissions(payload)$$;
create function private.commit_staff_account(actor uuid,pid uuid,payload jsonb)returns uuid language plpgsql security definer set search_path=''as $$
declare next_role text:=payload->>'role';old public.staff_accounts%rowtype;scope jsonb;bid uuid;cid uuid;before_state jsonb;begin
 if not private.account_active(actor)or private.staff_role(actor)<>'admin'then raise exception 'Not authorized'using errcode='42501';end if;
 if coalesce(payload->>'revision','')!~'^[0-9]+$'then raise exception 'Thiếu phiên bản cập nhật.'using errcode='22023';end if;
 if pid=actor then raise exception 'Dùng Hồ sơ cá nhân để sửa thông tin của bạn; không tự thay đổi quyền hoặc khóa tài khoản.'using errcode='22023';end if;
 if next_role is null or next_role not in('admin','qlcl','teacher','cskh','student')or jsonb_typeof(payload->'scopes')is distinct from 'array'or length(btrim(payload->>'full_name'))not between 2 and 150 or length(coalesce(payload->>'phone',''))>30 or coalesce(payload->>'gender','')not in('','male','female','other')or (nullif(payload->>'birth_year','')is not null and(nullif(payload->>'birth_year','')::integer not between 1900 and extract(year from now())::integer))then raise exception 'Thông tin nhân sự không hợp lệ.'using errcode='22023';end if;
 if not exists(select 1 from auth.users where id=pid and lower(email)=lower(btrim(payload->>'email')))then raise exception 'Tài khoản không khớp email.'using errcode='22023';end if;
 perform pg_advisory_xact_lock(40212026);
 perform 1 from public.staff_accounts where user_id=actor and role='admin'and enabled for update;
 if not found then raise exception 'Not authorized'using errcode='42501';end if;
 select * into old from public.staff_accounts where user_id=pid for update;
 if old.user_id is not null and old.revision<>(payload->>'revision')::integer then raise exception 'Tài khoản đã thay đổi. Vui lòng tải lại.'using errcode='40001';end if;
 if old.user_id is not null and payload->>'mode'='create'and coalesce((payload->>'reuse_existing')::boolean,false)=false then raise exception 'Email đã có tài khoản. Vui lòng xác nhận sử dụng tài khoản này.'using errcode='22023';end if;
 if old.role='teacher'and next_role<>'teacher'and exists(select 1 from public.class_teachers t join public.classes c on c.id=t.class_id where t.teacher_id=pid and c.archived_at is null and c.deleted_at is null)then raise exception 'Cần phân công lại các lớp đang dạy trước khi đổi chức danh.'using errcode='22023';end if;
 if next_role='qlcl'and jsonb_array_length(payload->'scopes')=0 then raise exception 'Chọn cơ sở phụ trách.'using errcode='22023';end if;
 if payload->>'mode'='create'and old.role=next_role and next_role in('qlcl','teacher','cskh')then
  payload:=jsonb_set(payload,'{scopes}',(payload->'scopes')||coalesce((select jsonb_agg(jsonb_build_object('branch_id',branch_id,'class_id',class_id))from public.staff_scopes where user_id=pid),'[]')||case when next_role='teacher'then coalesce((select jsonb_agg(jsonb_build_object('branch_id',null,'class_id',class_id))from public.class_teachers where teacher_id=pid),'[]')when next_role='qlcl'then coalesce((select jsonb_agg(jsonb_build_object('branch_id',branch_id,'class_id',null))from public.branch_managers where manager_id=pid),'[]')else '[]'::jsonb end);
 end if;
 before_state:=jsonb_build_object('account',to_jsonb(old),'scopes',(select jsonb_agg(to_jsonb(s))from public.staff_scopes s where user_id=pid));
 insert into public.profiles(id,full_name,phone,gender,birth_year)values(pid,btrim(payload->>'full_name'),nullif(payload->>'phone',''),nullif(payload->>'gender',''),nullif(payload->>'birth_year','')::integer)on conflict(id)do update set full_name=excluded.full_name,phone=excluded.phone,gender=excluded.gender,birth_year=excluded.birth_year;
 insert into public.staff_accounts(user_id,role,enabled)values(pid,next_role,(payload->>'enabled')::boolean)on conflict(user_id)do update set role=excluded.role,enabled=excluded.enabled,revision=staff_accounts.revision+1;
 delete from public.staff_scopes where user_id=pid;
 delete from public.branch_managers where manager_id=pid;
 delete from public.class_teachers t using public.classes c where t.class_id=c.id and t.teacher_id=pid and c.archived_at is null;
 if next_role='admin'then insert into public.platform_admins values(pid)on conflict do nothing;else delete from public.platform_admins where user_id=pid;end if;
 if next_role='teacher'then insert into public.teaching_staff values(pid)on conflict do nothing;else delete from public.teaching_staff where user_id=pid;end if;
 if next_role in('cskh','student','admin')then delete from public.user_permission_grants where user_id=pid;delete from public.authoring_grants where user_id=pid;end if;
 for scope in select value from jsonb_array_elements(payload->'scopes')loop
  bid:=nullif(scope->>'branch_id','')::uuid;cid:=nullif(scope->>'class_id','')::uuid;
  if num_nonnulls(bid,cid)<>1 or(next_role='teacher'and bid is not null)or(next_role='qlcl'and cid is not null)or next_role in('admin','student')then raise exception 'Phạm vi không phù hợp chức danh.'using errcode='22023';end if;
  if cid is not null and not exists(select 1 from public.classes where id=cid and deleted_at is null)then raise exception 'Lớp không khả dụng.'using errcode='22023';end if;
  if next_role='cskh'then insert into public.staff_scopes(user_id,branch_id,class_id)values(pid,bid,cid)on conflict do nothing;end if;
  if next_role='qlcl'then insert into public.branch_managers values(bid,pid)on conflict do nothing;end if;
  if next_role='teacher'then
   if exists(select 1 from public.class_teachers where class_id=cid and teacher_id<>pid)then raise exception 'Lớp đã có giáo viên. Đổi phân công tại thông tin lớp học.'using errcode='22023';end if;
   insert into public.class_teachers values(cid,pid)on conflict do nothing;
  end if;
 end loop;
 insert into public.audit_logs(actor_id,event,entity_id,before_value,after_value)values(actor,'staff_account_saved',pid,before_state,payload-'password');return pid;
end$$;
create function public.save_staff_account(payload jsonb)returns uuid language sql security invoker set search_path=''as $$select private.commit_staff_account(auth.uid(),(payload->>'id')::uuid,payload)$$;
create function private.staff_account_lookup(actor uuid,email_address text)returns jsonb language plpgsql stable security definer set search_path=''as $$begin
 if not private.account_active(actor)or private.staff_role(actor)<>'admin'then raise exception 'Not authorized'using errcode='42501';end if;
 return(select jsonb_build_object('id',u.id,'role',private.staff_role(u.id),'full_name',p.full_name,'phone',p.phone,'gender',p.gender,'birth_year',p.birth_year,'revision',coalesce(a.revision,0))from auth.users u left join public.profiles p on p.id=u.id left join public.staff_accounts a on a.user_id=u.id where lower(u.email)=lower(btrim(email_address)));
end$$;
create function public.staff_account_lookup(actor uuid,email_address text)returns jsonb language sql stable security invoker set search_path=''as $$select private.staff_account_lookup(actor,email_address)$$;
create function public.commit_staff_account(actor uuid,pid uuid,payload jsonb)returns uuid language sql security invoker set search_path=''as $$select private.commit_staff_account(actor,pid,payload)$$;
revoke all on function private.commit_staff_account(uuid,uuid,jsonb),public.commit_staff_account(uuid,uuid,jsonb),private.staff_account_lookup(uuid,text),public.staff_account_lookup(uuid,text)from public,anon,authenticated;
grant execute on function private.commit_staff_account(uuid,uuid,jsonb)to authenticated,service_role;
grant execute on function public.commit_staff_account(uuid,uuid,jsonb),private.staff_account_lookup(uuid,text),public.staff_account_lookup(uuid,text)to service_role;
revoke execute on function private.commit_staff_account(uuid,uuid,jsonb)from authenticated;
-- Authenticated save wrapper is a guarded definer to keep actor impersonation inaccessible.
create or replace function public.save_staff_account(payload jsonb)returns uuid language plpgsql security definer set search_path=''as $$begin
 if not private.is_admin()then raise exception 'Not authorized'using errcode='42501';end if;
 return private.commit_staff_account(auth.uid(),(payload->>'id')::uuid,payload);
end$$;
revoke all on function public.save_staff_account(jsonb)from public,anon;grant execute on function public.save_staff_account(jsonb)to authenticated;
-- Re-scope legacy identities by their actual current role.
create or replace function private.actor_scope(pid uuid,cid uuid)returns boolean language sql stable security definer set search_path=''as $$select exists(select 1 from public.classes c where c.id=cid and c.deleted_at is null and(private.staff_role(pid)='admin'or(private.staff_role(pid)='teacher'and exists(select 1 from public.class_teachers t where t.class_id=c.id and t.teacher_id=pid))or(private.staff_role(pid)='qlcl'and exists(select 1 from public.branch_managers m where m.branch_id=c.branch_id and m.manager_id=pid))or(private.staff_role(pid)='cskh'and exists(select 1 from public.staff_scopes s where s.user_id=pid and(s.class_id=c.id or s.branch_id=c.branch_id)))))$$;
create policy class_scope_guard on public.classes as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or private.actor_has(auth.uid(),'class.view',id)or private.actor_has(auth.uid(),'roster.view',id)or private.actor_has(auth.uid(),'care.view',id));
revoke all on function private.admin_accounts(text,integer),public.admin_accounts(text,integer),private.administration_snapshot(),public.administration_snapshot(),private.save_role_permissions(jsonb),public.save_role_permissions(jsonb),private.save_user_permissions(jsonb),public.save_user_permissions(jsonb)from public,anon;
grant execute on function private.admin_accounts(text,integer),public.admin_accounts(text,integer),private.administration_snapshot(),public.administration_snapshot(),private.save_role_permissions(jsonb),public.save_role_permissions(jsonb),private.save_user_permissions(jsonb),public.save_user_permissions(jsonb)to authenticated;
create function private.save_staff_self(payload jsonb)returns uuid language plpgsql security definer set search_path=''as $$begin
 if not private.is_admin()then raise exception 'Not authorized'using errcode='42501';end if;
 return private.commit_staff_account(auth.uid(),(payload->>'id')::uuid,payload);end$$;
create or replace function public.save_staff_account(payload jsonb)returns uuid language sql security invoker set search_path=''as $$select private.save_staff_self(payload)$$;
revoke all on function private.save_staff_self(jsonb)from public,anon;grant execute on function private.save_staff_self(jsonb)to authenticated;
-- Compatibility with the earlier authoring grant RPC, without an authorization bypass.
create function private.sync_authoring_permission()returns trigger language plpgsql security definer set search_path=''as $$begin
 if tg_op='DELETE'then delete from public.user_permission_grants where user_id=old.user_id and code in('course.view','course.create','course.delete')and scope_type='assigned';return old;end if;
 insert into public.user_permission_grants(user_id,code,scope_type)select new.user_id,c,'assigned'from unnest(array['course.view','course.create','course.delete'])c on conflict do nothing;return new;end$$;
revoke all on function private.sync_authoring_permission()from public,anon,authenticated;
create trigger sync_authoring_permission after insert or delete on public.authoring_grants for each row execute function private.sync_authoring_permission();
-- Permission-bearing tab snapshots also drive UI visibility; enforcement remains on the server.
create or replace function private.teacher_class_panel(cid uuid,view_name text,target_enrollment uuid default null)returns jsonb language plpgsql stable security definer set search_path=''as $$declare result jsonb;cap text;begin
 cap:=case view_name when 'roster'then 'roster.view'when 'care'then 'care.view'when 'attendance'then 'attendance.view'when 'grades'then 'grades.view'when 'grading'then 'grades.view'when 'assignments'then 'assignment.view'else 'report.view'end;
 perform private.require_cap(cap,cid);
 result:=private.teacher_class_panel_before_permissions(cid,case when view_name='care'then 'roster'else view_name end,target_enrollment);
 result:=jsonb_set(result,'{permissions}',coalesce((select jsonb_agg(code)from public.permission_catalog p where private.actor_has(auth.uid(),p.code,cid)),'[]'));
 if not private.actor_has(auth.uid(),'care.view',cid)then result:=jsonb_set(result,'{care}','[]');end if;
 if not private.actor_has(auth.uid(),'feedback.view',cid)then result:=jsonb_set(result,'{attendanceFeedback}','[]');end if;
 if not private.actor_has(auth.uid(),'roster.view',cid)and view_name='overview'then result:=jsonb_set(result,'{overview,followUp}','[]');end if;
 if view_name='assignments'then result:=jsonb_set(result,'{submissions}',coalesce((select jsonb_agg(value-'submission_answers')from jsonb_array_elements(result->'submissions')),'[]'));end if;
 return result;end$$;
create or replace function private.can_access(cid uuid)returns boolean language sql stable security definer set search_path=''as $$select private.account_active(auth.uid())and private.staff_role(auth.uid())<>'cskh'and(private.can_teach(cid)or exists(select 1 from public.enrollments where class_id=cid and student_id=auth.uid()))$$;
create or replace function private.owns_enrollment(eid uuid)returns boolean language sql stable security definer set search_path=''as $$select private.account_active(auth.uid())and private.staff_role(auth.uid())<>'cskh'and exists(select 1 from public.enrollments where id=eid and student_id=auth.uid())$$;
create policy enrollment_scope_guard on public.enrollments as restrictive for select to authenticated using(private.staff_role(auth.uid())='student'or private.actor_has(auth.uid(),'roster.view',class_id)or private.actor_has(auth.uid(),'care.view',class_id)or private.actor_has(auth.uid(),'grades.view',class_id)or private.actor_has(auth.uid(),'assignment.view',class_id));

alter function private.submit_assignment(uuid,jsonb)rename to submit_assignment_before_permissions;revoke all on function private.submit_assignment_before_permissions(uuid,jsonb)from public,anon,authenticated;
create function private.submit_assignment(aid uuid,answers jsonb)returns uuid language plpgsql security definer set search_path=''as $$begin if not private.account_active(auth.uid())or private.staff_role(auth.uid())='cskh'then raise exception 'Not authorized'using errcode='42501';end if;return private.submit_assignment_before_permissions(aid,answers);end$$;revoke all on function private.submit_assignment(uuid,jsonb)from public,anon;grant execute on function private.submit_assignment(uuid,jsonb)to authenticated;

alter function private.check_in_with_feedback(uuid,smallint,smallint)rename to check_in_with_feedback_before_permissions;revoke all on function private.check_in_with_feedback_before_permissions(uuid,smallint,smallint)from public,anon,authenticated;
create function private.check_in_with_feedback(wid uuid,teacher_rating smallint,ecorp_rating smallint)returns jsonb language plpgsql security definer set search_path=''as $$begin if not private.account_active(auth.uid())or private.staff_role(auth.uid())='cskh'then raise exception 'Not authorized'using errcode='42501';end if;return private.check_in_with_feedback_before_permissions(wid,teacher_rating,ecorp_rating);end$$;revoke all on function private.check_in_with_feedback(uuid,smallint,smallint)from public,anon;grant execute on function private.check_in_with_feedback(uuid,smallint,smallint)to authenticated;

alter function private.check_in(uuid)rename to check_in_before_permissions;revoke all on function private.check_in_before_permissions(uuid)from public,anon,authenticated;
create function private.check_in(wid uuid)returns void language plpgsql security definer set search_path=''as $$begin if not private.account_active(auth.uid())or private.staff_role(auth.uid())='cskh'then raise exception 'Not authorized'using errcode='42501';end if;perform private.check_in_before_permissions(wid);return;end$$;revoke all on function private.check_in(uuid)from public,anon;grant execute on function private.check_in(uuid)to authenticated;

alter function private.assignment_progress(uuid,uuid)rename to assignment_progress_before_permissions;revoke all on function private.assignment_progress_before_permissions(uuid,uuid)from public,anon,authenticated;
create function private.assignment_progress(aid uuid,eid uuid)returns jsonb language plpgsql security definer set search_path=''as $$begin if not private.account_active(auth.uid())or private.staff_role(auth.uid())='cskh'then raise exception 'Not authorized'using errcode='42501';end if;if not private.owns_enrollment(eid)then perform private.require_cap('grades.view',(select class_id from public.enrollments where id=eid));end if;return private.assignment_progress_before_permissions(aid,eid);end$$;revoke all on function private.assignment_progress(uuid,uuid)from public,anon;grant execute on function private.assignment_progress(uuid,uuid)to authenticated;

alter function private.training_catalog()rename to training_catalog_before_permissions;
revoke all on function private.training_catalog_before_permissions()from public,anon,authenticated;
create function private.training_catalog()returns jsonb language plpgsql stable security definer set search_path=''as $$declare result jsonb;begin
 if not private.can_author()then raise exception 'Not authorized'using errcode='42501';end if;
 result:=private.training_catalog_before_permissions();
 return jsonb_set(result,'{courses}',coalesce((select jsonb_agg(c)from jsonb_array_elements(result->'courses')c where private.actor_has(auth.uid(),'course.view',null,(c->>'version')::uuid)),'[]'));
end$$;
revoke all on function private.training_catalog()from public,anon;grant execute on function private.training_catalog()to authenticated;

alter function private.create_class(uuid,uuid,text)rename to create_class_before_permissions;
revoke all on function private.create_class_before_permissions(uuid,uuid,text)from public,anon,authenticated;
create function private.create_class(bid uuid,vid uuid,class_name text)returns uuid language plpgsql security definer set search_path=''as $$begin perform private.require_cap('class.create');return private.create_class_before_permissions(bid,vid,class_name);end$$;
revoke all on function private.create_class(uuid,uuid,text)from public,anon;grant execute on function private.create_class(uuid,uuid,text)to authenticated;

create or replace function private.class_management_options() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not(private.actor_has(auth.uid(),'class.create')or private.actor_has(auth.uid(),'class.edit')or private.actor_has(auth.uid(),'class.delete'))then raise exception 'Not authorized' using errcode='42501';end if;
 return jsonb_build_object(
 'branches',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'name',b.name)order by b.name)from public.branches b where private.manages_branch(b.id)),'[]'),
 'versions',coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'name',coalesce(co.name,v.title),'track',coalesce(p.name,'—'))order by p.name,co.name,v.id)from public.course_versions v left join public.course_version_catalog vc on vc.course_version_id=v.id left join public.courses co on co.id=vc.course_id left join public.learning_paths p on p.id=co.learning_path_id),'[]'),
 'teachers',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.full_name,'gender',p.gender)order by p.full_name,p.id)from public.profiles p where exists(select 1 from public.teaching_staff t where t.user_id=p.id)and not exists(select 1 from public.platform_admins a where a.user_id=p.id)and not exists(select 1 from public.branch_managers b where b.manager_id=p.id)),'[]'),
 'classes',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'branch_id',c.branch_id,'course_version_id',c.course_version_id,'name',c.name,'starts_on',c.starts_on,'start_time',c.start_time,'end_time',c.end_time,'schedule_days',c.schedule_days,'revision',c.metadata_revision,'locked_course',exists(select 1 from public.class_sessions s where s.class_id=c.id)or exists(select 1 from public.enrollments e where e.class_id=c.id),'teacher_id',(select t.teacher_id from public.class_teachers t where t.class_id=c.id order by t.teacher_id limit 1))order by c.name,c.id)from public.classes c where c.deleted_at is null and private.actor_scope(auth.uid(),c.id)),'[]'));
end$$;
alter function private.student_attendance_options()rename to student_attendance_options_before_permissions;
revoke all on function private.student_attendance_options_before_permissions()from public,anon,authenticated;
create function private.student_attendance_options()returns jsonb language plpgsql stable security definer set search_path=''as $$begin
 if not private.account_active(auth.uid())or private.staff_role(auth.uid())='cskh'then raise exception 'Not authorized'using errcode='42501';end if;return private.student_attendance_options_before_permissions();end$$;
revoke all on function private.student_attendance_options()from public,anon;grant execute on function private.student_attendance_options()to authenticated;
alter function private.lesson_homework_state(uuid,uuid)rename to lesson_homework_state_before_permissions;
revoke all on function private.lesson_homework_state_before_permissions(uuid,uuid)from public,anon,authenticated;
create function private.lesson_homework_state(eid uuid,sid uuid)returns jsonb language plpgsql stable security definer set search_path=''as $$declare cid uuid;begin
 select class_id into cid from public.enrollments where id=eid;
 if not private.actor_has(auth.uid(),'grades.view',cid)and not private.actor_has(auth.uid(),'assignment.reset',cid)then raise exception 'Not authorized'using errcode='42501';end if;
 return private.lesson_homework_state_before_permissions(eid,sid);end$$;
revoke all on function private.lesson_homework_state(uuid,uuid)from public,anon;grant execute on function private.lesson_homework_state(uuid,uuid)to authenticated;
create or replace function private.manages_branch(bid uuid)returns boolean language sql stable security definer set search_path=''as $$select private.account_active(auth.uid())and(private.is_admin()or(private.staff_role(auth.uid())='qlcl'and exists(select 1 from public.branch_managers where branch_id=bid and manager_id=auth.uid()))or(private.staff_role(auth.uid())='teacher'and(private.actor_has(auth.uid(),'class.create')or private.actor_has(auth.uid(),'class.edit')or private.actor_has(auth.uid(),'class.delete'))and exists(select 1 from public.classes c where c.branch_id=bid and private.actor_scope(auth.uid(),c.id))))$$;

create or replace function private.class_list_report()returns jsonb language plpgsql stable security definer set search_path=''as $$
begin
 if auth.uid() is null then raise exception 'Not authorized' using errcode='42501';end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'overview',private.teacher_class_overview(c.id)-'followUp','planned',(select count(*)from public.class_sessions s where s.class_id=c.id),'vlogs',(select count(*)from public.class_sessions s where s.class_id=c.id and s.is_vlog),'taught',(select count(distinct s.id)from public.class_sessions s join public.attendance_windows w on w.session_id=s.id where s.class_id=c.id and not s.is_vlog and not w.cancelled and w.closes_at<=now()))order by c.name,c.id)from public.classes c where c.deleted_at is null and private.actor_has(auth.uid(),'report.view',c.id)),'[]');
end$$;
create policy course_version_scope on public.course_versions as restrictive for select to authenticated using(private.actor_has(auth.uid(),'course.view',null,id)or exists(select 1 from public.classes c where c.course_version_id=course_versions.id and private.can_access(c.id)));
create policy course_catalog_scope on public.course_version_catalog as restrictive for select to authenticated using(private.actor_has(auth.uid(),'course.view',null,course_version_id)or exists(select 1 from public.classes c where c.course_version_id=course_version_catalog.course_version_id and private.can_access(c.id)));
create policy course_scope on public.courses as restrictive for select to authenticated using(exists(select 1 from public.course_version_catalog v where v.course_id=courses.id));
create policy curriculum_scope on public.curriculum_lessons as restrictive for select to authenticated using(private.actor_has(auth.uid(),'course.view',null,course_version_id)or exists(select 1 from public.classes c where c.course_version_id=curriculum_lessons.course_version_id and private.can_access(c.id)));
create policy template_author_scope on public.lesson_templates as restrictive for select to authenticated using(private.actor_has(auth.uid(),'course.view',null,course_version_id)or exists(select 1 from public.class_assignments a where a.template_id=lesson_templates.id and(private.actor_has(auth.uid(),'assignment.view',a.class_id)or(a.opened_at is not null and private.can_access(a.class_id)))));
create or replace function private.training_catalog()returns jsonb language plpgsql stable security definer set search_path=''as $$declare result jsonb;begin
 if not private.can_author()then raise exception 'Not authorized'using errcode='42501';end if;
 result:=private.training_catalog_before_permissions();
 result:=jsonb_set(result,'{courses}',coalesce((select jsonb_agg(c||jsonb_build_object('canDelete',private.actor_has(auth.uid(),'course.delete',null,(c->>'version')::uuid)))from jsonb_array_elements(result->'courses')c where private.actor_has(auth.uid(),'course.view',null,(c->>'version')::uuid)),'[]'));
 return result||jsonb_build_object('canCreate',private.actor_has(auth.uid(),'course.create'));
end$$;

insert into public.teaching_staff(user_id)select user_id from public.staff_accounts where role='teacher'on conflict do nothing;

create function public.account_context()returns jsonb language sql security invoker set search_path=''as $$select private.account_context()$$;
revoke all on function private.account_context(),public.account_context()from public,anon;grant execute on function private.account_context(),public.account_context()to authenticated;

create function public.care_class_list()returns jsonb language sql security invoker set search_path=''as $$select private.care_class_list()$$;
revoke all on function private.care_class_list(),public.care_class_list()from public,anon;grant execute on function private.care_class_list(),public.care_class_list()to authenticated;

create function public.care_class_panel(cid uuid)returns jsonb language sql security invoker set search_path=''as $$select private.care_class_panel(cid)$$;
revoke all on function private.care_class_panel(uuid),public.care_class_panel(uuid)from public,anon;grant execute on function private.care_class_panel(uuid),public.care_class_panel(uuid)to authenticated;
