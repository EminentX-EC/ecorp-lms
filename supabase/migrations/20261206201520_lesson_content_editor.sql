create table private.lesson_content (
  course_version_id uuid not null references public.course_versions(id),
  number integer not null check (number between 1 and 200),
  html text not null check (length(html) <= 150000),
  revision int not null default 1,
  primary key (course_version_id, number)
);
alter table private.lesson_content enable row level security;
create policy no_client_lesson_content on private.lesson_content to authenticated using (false);
revoke all on private.lesson_content from public, anon, authenticated;

update public.permission_catalog set available = true where code = 'lesson.write';

create function private.can_write_lesson(vid uuid) returns boolean
language sql stable set search_path='' as $$
  select private.actor_has(auth.uid(),'course.view',null,vid)
     and private.actor_has(auth.uid(),'lesson.write',null,vid)
$$;
revoke all on function private.can_write_lesson(uuid) from public,anon,authenticated;

create or replace function private.training_catalog() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if not private.can_author() then raise exception 'Not authorized' using errcode='42501'; end if;
  result := private.training_catalog_before_permissions();
  result := jsonb_set(result,'{courses}',coalesce((
    select jsonb_agg(c || jsonb_build_object(
      'canDelete',private.actor_has(auth.uid(),'course.delete',null,(c->>'version')::uuid),
      'canWrite',private.can_write_lesson((c->>'version')::uuid)
    ))
    from jsonb_array_elements(result->'courses') c
    where private.actor_has(auth.uid(),'course.view',null,(c->>'version')::uuid)
  ),'[]'));
  return result || jsonb_build_object('canCreate',private.actor_has(auth.uid(),'course.create'));
end$$;

create function private.training_lesson_document(vid uuid, lesson_number integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if not private.can_write_lesson(vid) then raise exception 'Not authorized' using errcode='42501'; end if;
  select jsonb_build_object('courseTitle',course->>'name','title',lesson->>'title',
    'html',content.html,'revision',coalesce(content.revision,0))
  into result
  from jsonb_array_elements(private.training_catalog()->'courses') course
  cross join lateral jsonb_array_elements(course->'lessons') lesson
  left join private.lesson_content content
    on content.course_version_id=vid and content.number=lesson_number
  where course->>'version'=vid::text and (lesson->>'number')::integer=lesson_number;
  return result;
end$$;

create function private.save_training_lesson_document(
  vid uuid, lesson_number integer, body_html text, expected_revision integer
) returns integer
language plpgsql security definer set search_path='' as $$
declare next_revision integer;
begin
  if not private.can_write_lesson(vid) then raise exception 'Not authorized' using errcode='42501'; end if;
  perform 1 from public.course_versions where id=vid for update;
  if private.training_lesson_document(vid,lesson_number) is null then
    raise exception 'Bài học không khả dụng.' using errcode='22023';
  end if;
  if body_html is null or length(body_html)>150000 or expected_revision is null or expected_revision<0 then
    raise exception 'Nội dung không hợp lệ.' using errcode='22023';
  end if;

  if expected_revision=0 then
    insert into private.lesson_content(course_version_id,number,html)
    values(vid,lesson_number,body_html)
    on conflict do nothing returning revision into next_revision;
  else
    update private.lesson_content set html=body_html, revision=revision+1
    where course_version_id=vid and number=lesson_number and revision=expected_revision
    returning revision into next_revision;
  end if;
  if next_revision is null then
    raise exception 'Nội dung đã thay đổi. Vui lòng tải lại bài học.' using errcode='40001';
  end if;
  return next_revision;
end$$;

create function private.student_lesson_document(cid uuid, sid uuid) returns text
language sql stable security definer set search_path='' as $$
  select content.html
  from public.classes c
  join public.class_sessions s on s.class_id=c.id and s.id=sid
  join private.lesson_content content on content.course_version_id=c.course_version_id and content.number=s.number
  where c.id=cid and c.deleted_at is null and private.account_active(auth.uid())
    and private.staff_role(auth.uid())='student'
    and exists(select 1 from public.enrollments e where e.class_id=cid and e.student_id=auth.uid())
$$;

create function public.training_lesson_document(vid uuid, lesson_number integer) returns jsonb
language sql stable security invoker set search_path='' as $$
  select private.training_lesson_document(vid,lesson_number)
$$;
create function public.save_training_lesson_document(vid uuid, lesson_number integer, body_html text, expected_revision integer)
returns integer language sql security invoker set search_path='' as $$
  select private.save_training_lesson_document(vid,lesson_number,body_html,expected_revision)
$$;
create function public.student_lesson_document(cid uuid, sid uuid) returns text
language sql stable security invoker set search_path='' as $$
  select private.student_lesson_document(cid,sid)
$$;

revoke all on function public.training_lesson_document(uuid,integer), private.training_lesson_document(uuid,integer),
  public.save_training_lesson_document(uuid,integer,text,integer), private.save_training_lesson_document(uuid,integer,text,integer),
  public.student_lesson_document(uuid,uuid), private.student_lesson_document(uuid,uuid) from public,anon;
grant execute on function public.training_lesson_document(uuid,integer), private.training_lesson_document(uuid,integer),
  public.save_training_lesson_document(uuid,integer,text,integer), private.save_training_lesson_document(uuid,integer,text,integer),
  public.student_lesson_document(uuid,uuid), private.student_lesson_document(uuid,uuid) to authenticated;
