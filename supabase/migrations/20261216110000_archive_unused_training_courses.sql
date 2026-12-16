-- Keep immutable versions, content and drafts. Only remove unused catalog entries.
create table private.archived_training_courses (
  version_id uuid primary key references public.course_versions(id),
  course_record jsonb not null,
  archived_by uuid not null references public.profiles(id),
  archived_at timestamptz not null default now()
);
alter table private.archived_training_courses enable row level security;
revoke all on private.archived_training_courses from public,anon,authenticated;

create function private.archive_training_course(vid uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare item public.courses%rowtype;
begin
  if private.is_admin() is not true then raise insufficient_privilege; end if;
  perform private.require_cap('course.view',null,vid);
  perform private.require_cap('course.delete',null,vid);
  select c.* into item from public.courses c join public.course_version_catalog vc
    on vc.course_id=c.id where vc.course_version_id=vid;
  if not found then raise exception 'Khóa học không còn trong danh sách.' using errcode='22023'; end if;
  perform 1 from public.learning_paths where id=item.learning_path_id for update;
  perform 1 from public.course_versions where id=vid for update;
  perform 1 from public.courses where id=item.id for update;
  if not found or not exists(select from public.course_version_catalog where course_id=item.id and course_version_id=vid)
    then raise exception 'Khóa học đã thay đổi. Vui lòng tải lại.' using errcode='22023'; end if;
  if exists(select from public.course_version_catalog where course_id=item.id and course_version_id<>vid)
    then raise exception 'Khóa học có nhiều phiên bản nên chưa thể xóa.' using errcode='22023'; end if;
  if exists(select from public.classes where course_version_id=vid)
    then raise exception 'Khóa học đã được dùng cho lớp học nên không thể xóa.' using errcode='22023'; end if;
  insert into private.archived_training_courses(version_id,course_record,archived_by)
    values(vid,to_jsonb(item),auth.uid());
  update private.training_course_order set versions=array_remove(versions,vid)
    where path_id=item.learning_path_id;
  delete from public.course_version_catalog where course_version_id=vid;
  delete from public.courses where id=item.id;
  insert into public.audit_logs(actor_id,event,entity_id,before_value)
    values(auth.uid(),'course_archived',item.id,to_jsonb(item)||jsonb_build_object('version_id',vid));
  return true;
end$$;
create function public.archive_training_course(vid uuid) returns boolean
language sql security invoker set search_path='' as $$select private.archive_training_course(vid)$$;
revoke all on function private.archive_training_course(uuid),public.archive_training_course(uuid) from public,anon;
grant execute on function private.archive_training_course(uuid),public.archive_training_course(uuid) to authenticated;

-- Reject stale class creation forms, including concurrent requests.
create function private.check_active_training_version() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.course_versions where id=new.course_version_id for key share;
  if exists(select from private.archived_training_courses where version_id=new.course_version_id)
    then raise exception 'Khóa học này đã bị xóa.' using errcode='22023'; end if;
  return new;
end$$;
revoke all on function private.check_active_training_version() from public,anon,authenticated;
create trigger check_active_training_version before insert or update of course_version_id on public.classes
for each row execute function private.check_active_training_version();

-- Exclude archived versions from grants and class setup without hiding legacy unmapped versions.
create or replace function private.administration_snapshot()returns jsonb language plpgsql stable security definer set search_path=''as $$begin
 if not private.is_admin()then raise exception 'Not authorized'using errcode='42501';end if;
 return jsonb_build_object('revision',(select revision from private.administration_revision),'catalog',(select jsonb_agg(to_jsonb(p)order by area,code)from public.permission_catalog p),'roles',(select jsonb_agg(to_jsonb(r))from public.role_permissions r),'branches',(select coalesce(jsonb_agg(to_jsonb(b)order by name),'[]')from public.branches b),'classes',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'branch_id',branch_id)order by name),'[]')from public.classes where deleted_at is null),'courses',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',title)order by title),'[]')from public.course_versions v where not exists(select from private.archived_training_courses a where a.version_id=v.id)),'accounts',private.admin_accounts(),'history',coalesce((select jsonb_agg(to_jsonb(x))from(select a.id,a.event,a.created_at,p.full_name actor,a.entity_id from public.audit_logs a left join public.profiles p on p.id=a.actor_id where a.event in('role_permissions_changed','staff_account_saved','user_permissions_changed')order by a.created_at desc limit 50)x),'[]'));
end$$;
create or replace function private.class_management_options() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not(private.actor_has(auth.uid(),'class.create')or private.actor_has(auth.uid(),'class.edit')or private.actor_has(auth.uid(),'class.delete'))then raise exception 'Not authorized' using errcode='42501';end if;
 return jsonb_build_object(
 'branches',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'name',b.name)order by b.name)from public.branches b where private.manages_branch(b.id)),'[]'),
 'versions',coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'name',coalesce(co.name,v.title),'track',coalesce(p.name,'—'))order by p.name,co.name,v.id)from public.course_versions v left join public.course_version_catalog vc on vc.course_version_id=v.id left join public.courses co on co.id=vc.course_id left join public.learning_paths p on p.id=co.learning_path_id where not exists(select from private.archived_training_courses a where a.version_id=v.id)),'[]'),
 'teachers',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.full_name,'gender',p.gender)order by p.full_name,p.id)from public.profiles p where exists(select 1 from public.teaching_staff t where t.user_id=p.id)and not exists(select 1 from public.platform_admins a where a.user_id=p.id)and not exists(select 1 from public.branch_managers b where b.manager_id=p.id)),'[]'),
 'classes',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'branch_id',c.branch_id,'course_version_id',c.course_version_id,'name',c.name,'starts_on',c.starts_on,'start_time',c.start_time,'end_time',c.end_time,'schedule_days',c.schedule_days,'revision',c.metadata_revision,'locked_course',exists(select 1 from public.class_sessions s where s.class_id=c.id)or exists(select 1 from public.enrollments e where e.class_id=c.id),'teacher_id',(select t.teacher_id from public.class_teachers t where t.class_id=c.id order by t.teacher_id limit 1))order by c.name,c.id)from public.classes c where c.deleted_at is null and private.actor_scope(auth.uid(),c.id)),'[]'));
end$$;
