-- Temporary demo policy: archive catalog entries even when classes use their version.
-- Restore the class-reference guard from 20261216110000 when the demo ends.
create or replace function private.archive_training_course(vid uuid) returns boolean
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
