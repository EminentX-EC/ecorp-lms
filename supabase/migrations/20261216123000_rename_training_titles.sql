update public.permission_catalog set available=true where code='course.edit';

create or replace function private.training_catalog() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if not private.can_author() then raise exception 'Not authorized' using errcode='42501'; end if;
  result := private.training_catalog_before_permissions();
  result := jsonb_set(result,'{courses}',coalesce((
    select jsonb_agg(c || jsonb_build_object(
      'nextNumber', 1 + greatest(0,
        (select max((l->>'number')::integer) from jsonb_array_elements(c->'lessons') l),
        (select max(a.number) from public.training_lesson_archives a where a.course_version_id=(c->>'version')::uuid)),
      'canEdit',private.actor_has(auth.uid(),'course.edit',null,(c->>'version')::uuid),
      'canDelete',private.actor_has(auth.uid(),'course.delete',null,(c->>'version')::uuid),
      'canWrite',private.can_write_lesson((c->>'version')::uuid),
      'canWriteExercise',private.can_write_exercise((c->>'version')::uuid)
    ) order by array_position(o.versions, (c->>'version')::uuid) nulls last, ordinal)
    from jsonb_array_elements(result->'courses') with ordinality as entries(c, ordinal)
    left join private.training_course_order o on o.path_id = c->>'path'
    where private.actor_has(auth.uid(),'course.view',null,(c->>'version')::uuid)
  ),'[]'));
  return result || jsonb_build_object('canCreate',private.actor_has(auth.uid(),'course.create'));
end$$;

create or replace function private.administration_snapshot()returns jsonb language plpgsql stable security definer set search_path=''as $$begin
 if not private.is_admin()then raise exception 'Not authorized'using errcode='42501';end if;
 return jsonb_build_object('revision',(select revision from private.administration_revision),'catalog',(select jsonb_agg(to_jsonb(p)order by area,code)from public.permission_catalog p),'roles',(select jsonb_agg(to_jsonb(r))from public.role_permissions r),'branches',(select coalesce(jsonb_agg(to_jsonb(b)order by name),'[]')from public.branches b),'classes',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'branch_id',branch_id)order by name),'[]')from public.classes where deleted_at is null),'courses',(select coalesce(jsonb_agg(jsonb_build_object('id',v.id,'name',coalesce(co.name,v.title))order by coalesce(co.name,v.title)),'[]')from public.course_versions v left join public.course_version_catalog vc on vc.course_version_id=v.id left join public.courses co on co.id=vc.course_id where not exists(select from private.archived_training_courses a where a.version_id=v.id)),'accounts',private.admin_accounts(),'history',coalesce((select jsonb_agg(to_jsonb(x))from(select a.id,a.event,a.created_at,p.full_name actor,a.entity_id from public.audit_logs a left join public.profiles p on p.id=a.actor_id where a.event in('role_permissions_changed','staff_account_saved','user_permissions_changed')order by a.created_at desc limit 50)x),'[]'));
end$$;
create function private.rename_training_title(vid uuid, lesson_no integer, previous_title text, new_title text)
returns text language plpgsql security definer set search_path='' as $$
declare
  item public.courses%rowtype;
  clean_title text := btrim(regexp_replace(new_title,'[[:space:]]+',' ','g'));
  old_title text;
  lid uuid;
begin
  perform private.require_cap('course.view',null,vid);
  if lesson_no=0 then
    perform private.require_cap('course.edit',null,vid);
  elsif private.can_write_lesson(vid) is not true then
    raise insufficient_privilege;
  end if;
  if lesson_no is null or lesson_no not between 0 and 200 or clean_title is null or length(clean_title) not between 1 and 120 then
    raise exception 'Tên phải có từ 1 đến 120 ký tự.' using errcode='22023';
  end if;
  perform 1 from public.learning_paths p join public.courses c on c.learning_path_id=p.id
    join public.course_version_catalog vc on vc.course_id=c.id where vc.course_version_id=vid for update of p;
  perform 1 from public.course_versions where id=vid for update;
  select c.* into item from public.courses c join public.course_version_catalog vc on vc.course_id=c.id
    where vc.course_version_id=vid for update of c;
  if not found then raise exception 'Khóa học không còn trong danh sách.' using errcode='22023'; end if;
  if lesson_no=0 then
    old_title:=item.name;
    if exists(select from public.courses where learning_path_id=item.learning_path_id and id<>item.id
      and lower(regexp_replace(btrim(name),'[[:space:]]+',' ','g'))=lower(clean_title)) then
      raise exception 'Tên khóa học đã có trong lộ trình này.' using errcode='22023';
    end if;
  else
    select l->>'title' into old_title from jsonb_array_elements(private.training_catalog()->'courses') c
      cross join lateral jsonb_array_elements(c->'lessons') l
      where c->>'version'=vid::text and (l->>'number')::integer=lesson_no;
  end if;
  if old_title is null or old_title is distinct from previous_title then
    raise exception 'Tên đã thay đổi hoặc bài đã bị xóa. Vui lòng tải lại.' using errcode='22023';
  end if;
  if old_title=clean_title then return clean_title; end if;
  if lesson_no=0 then
    update public.courses set name=clean_title where id=item.id;
  else
    -- Only synchronize the display label. Keep version, session IDs and results intact.
    select curriculum_lesson_id into lid from public.course_session_plans where course_version_id=vid and number=lesson_no;
    if lid is null then
      select s.curriculum_lesson_id into lid from public.class_sessions s join public.classes c on c.id=s.class_id
        where c.course_version_id=vid and s.number=lesson_no order by s.id limit 1;
    end if;
    if lid is null or exists(select from public.class_sessions s join public.classes c on c.id=s.class_id
      where c.course_version_id=vid and s.number=lesson_no and (s.curriculum_lesson_id is distinct from lid or s.title is distinct from old_title))
    then raise exception 'Tên buổi học không đồng nhất giữa các lớp.' using errcode='22023'; end if;
    update public.curriculum_lessons set title=clean_title where id=lid and course_version_id=vid and title=old_title;
    if not found then raise exception 'Không tìm thấy bài học phù hợp.' using errcode='22023'; end if;
    update public.class_sessions s set title=clean_title from public.classes c
      where c.id=s.class_id and c.course_version_id=vid and s.number=lesson_no and s.curriculum_lesson_id=lid;
  end if;
  insert into public.audit_logs(actor_id,event,entity_id,before_value,after_value)
    values(auth.uid(),case when lesson_no=0 then 'course_renamed' else 'lesson_renamed' end,coalesce(lid,item.id),
    jsonb_build_object('title',old_title),jsonb_build_object('title',clean_title,'version',vid,'number',lesson_no));
  return clean_title;
end$$;
create function public.rename_training_title(vid uuid,lesson_no integer,previous_title text,new_title text)
returns text language sql security invoker set search_path='' as $$
  select private.rename_training_title(vid,lesson_no,previous_title,new_title)
$$;
revoke all on function private.rename_training_title(uuid,integer,text,text),public.rename_training_title(uuid,integer,text,text) from public,anon;
grant execute on function private.rename_training_title(uuid,integer,text,text),public.rename_training_title(uuid,integer,text,text) to authenticated;
