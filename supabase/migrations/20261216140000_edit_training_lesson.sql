create function private.edit_training_lesson(vid uuid, lesson_no integer, previous_title text, new_title text,
  previous_vlog boolean, new_vlog boolean)
returns text language plpgsql security definer set search_path='' as $$
declare
  saved_title text;
  lid uuid;
  current_vlog boolean;
begin
  if lesson_no is null or lesson_no < 1 or previous_vlog is null or new_vlog is null then
    raise exception 'Thông tin Lesson không hợp lệ.' using errcode='22023';
  end if;
  -- Reuse the permission checks, version lock and title synchronization in this transaction.
  saved_title := private.rename_training_title(vid,lesson_no,previous_title,new_title);
  if previous_vlog = new_vlog then return saved_title; end if;

  -- Snapshot legacy courses before editing the plan, preserving existing class schedules.
  if not exists(select from public.course_session_plans where course_version_id=vid) then
    if exists(
      select s.number from public.classes c join public.class_sessions s on s.class_id=c.id
      left join public.curriculum_lessons l on l.id=s.curriculum_lesson_id and l.course_version_id=vid
      where c.course_version_id=vid
      group by s.number having count(distinct (s.curriculum_lesson_id,s.is_vlog))>1
        or bool_or(l.id is null or l.title is distinct from s.title)
    ) then raise exception 'Lịch cũ không đồng nhất. Hãy kiểm tra lại khóa học.' using errcode='22023'; end if;
    insert into public.course_session_plans(course_version_id,number,curriculum_lesson_id,is_vlog)
    select distinct vid,s.number,s.curriculum_lesson_id,s.is_vlog
      from public.classes c join public.class_sessions s on s.class_id=c.id where c.course_version_id=vid;
  end if;
  select curriculum_lesson_id,is_vlog into lid,current_vlog from public.course_session_plans
    where course_version_id=vid and number=lesson_no for update;
  if not found or current_vlog is distinct from previous_vlog then
    raise exception 'Loại buổi đã thay đổi. Vui lòng tải lại danh sách.' using errcode='22023';
  end if;
  update public.course_session_plans set is_vlog=new_vlog where course_version_id=vid and number=lesson_no;
  insert into public.audit_logs(actor_id,event,entity_id,before_value,after_value)
    values(auth.uid(),'lesson_vlog_changed',lid,jsonb_build_object('vlog',previous_vlog),
      jsonb_build_object('vlog',new_vlog,'version',vid,'number',lesson_no));
  return saved_title;
end$$;
create function public.edit_training_lesson(vid uuid, lesson_no integer, previous_title text, new_title text,
  previous_vlog boolean, new_vlog boolean)
returns text language sql security invoker set search_path='' as $$
  select private.edit_training_lesson(vid,lesson_no,previous_title,new_title,previous_vlog,new_vlog)
$$;
revoke all on function private.edit_training_lesson(uuid,integer,text,text,boolean,boolean),
  public.edit_training_lesson(uuid,integer,text,text,boolean,boolean) from public,anon;
grant execute on function private.edit_training_lesson(uuid,integer,text,text,boolean,boolean),
  public.edit_training_lesson(uuid,integer,text,text,boolean,boolean) to authenticated;
