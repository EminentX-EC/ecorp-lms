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

create function private.add_training_lesson(vid uuid, expected_number integer, lesson_title text, vlog boolean)
returns integer language plpgsql security definer set search_path='' as $$
declare
  next_n integer;
  lid uuid;
  clean_title text := btrim(regexp_replace(lesson_title,'[[:space:]]+',' ','g'));
begin
  if private.can_write_lesson(vid) is not true then raise insufficient_privilege; end if;
  if clean_title is null or length(clean_title) not between 1 and 120 or vlog is null then
    raise exception 'Nhập tên Lesson từ 1 đến 120 ký tự.' using errcode='22023';
  end if;
  perform 1 from public.course_versions where id=vid for update;
  select (c->>'nextNumber')::integer into next_n
  from jsonb_array_elements(private.training_catalog()->'courses') c where c->>'version'=vid::text;
  if next_n is null or next_n is distinct from expected_number then
    raise exception 'Khóa học đã thay đổi. Vui lòng tải lại danh sách.' using errcode='22023';
  end if;
  if next_n > 200 then raise exception 'Đã đạt giới hạn 200 Lesson.' using errcode='22023'; end if;

  -- Legacy catalogs read from class sessions until a central plan exists.
  -- Preserve those curriculum IDs so the first append cannot hide older lessons.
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
  insert into public.curriculum_lessons(course_version_id,title) values(vid,clean_title) returning id into lid;
  insert into public.course_session_plans(course_version_id,number,curriculum_lesson_id,is_vlog)
    values(vid,next_n,lid,vlog);
  insert into public.audit_logs(actor_id,event,entity_id,after_value)
    values(auth.uid(),'training_lesson_created',vid,jsonb_build_object('number',next_n,'title',clean_title,'vlog',vlog));
  return next_n;
end$$;

create function public.add_training_lesson(vid uuid, expected_number integer, lesson_title text, vlog boolean)
returns integer language sql security invoker set search_path='' as $$
  select private.add_training_lesson(vid,expected_number,lesson_title,vlog)
$$;
revoke all on function private.add_training_lesson(uuid,integer,text,boolean),
 public.add_training_lesson(uuid,integer,text,boolean) from public,anon;
grant execute on function private.add_training_lesson(uuid,integer,text,boolean),
 public.add_training_lesson(uuid,integer,text,boolean) to authenticated;
