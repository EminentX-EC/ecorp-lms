create table private.training_course_order (
  path_id text primary key references public.learning_paths(id) on delete cascade,
  versions uuid[] not null
);
alter table private.training_course_order enable row level security;
revoke all on private.training_course_order from public,anon,authenticated;

create or replace function private.training_catalog() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if not private.can_author() then raise exception 'Not authorized' using errcode='42501'; end if;
  result := private.training_catalog_before_permissions();
  result := jsonb_set(result,'{courses}',coalesce((
    select jsonb_agg(c || jsonb_build_object(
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

create function private.reorder_training_courses(track text, previous_ids uuid[], ordered_ids uuid[])
returns boolean language plpgsql security definer set search_path='' as $$
declare current_ids uuid[];
begin
  if not coalesce(private.actor_has(auth.uid(),'course.create'),false) then
    raise insufficient_privilege;
  end if;
  perform 1 from public.learning_paths where id=track for update;
  select array_agg((c->>'version')::uuid order by pos) into current_ids
  from jsonb_array_elements(private.training_catalog()->'courses') with ordinality e(c,pos)
  where c->>'path'=track;
  if current_ids is null or current_ids is distinct from previous_ids
    or cardinality(current_ids) is distinct from cardinality(ordered_ids)
    or not (current_ids <@ ordered_ids)
    or cardinality(current_ids) <> (select count(*) from public.course_version_catalog vc
        join public.courses co on co.id=vc.course_id where co.learning_path_id=track)
  then raise exception 'Invalid or stale order' using errcode='22023'; end if;
  insert into private.training_course_order(path_id,versions) values(track,ordered_ids)
    on conflict(path_id) do update set versions=excluded.versions;
  return true;
end$$;

create function public.reorder_training_courses(track text, previous_ids uuid[], ordered_ids uuid[])
returns boolean language sql security invoker set search_path='' as $$
  select private.reorder_training_courses(track,previous_ids,ordered_ids)
$$;
revoke all on function private.reorder_training_courses(text,uuid[],uuid[]),
 public.reorder_training_courses(text,uuid[],uuid[]) from public,anon;
grant execute on function private.reorder_training_courses(text,uuid[],uuid[]),
 public.reorder_training_courses(text,uuid[],uuid[]) to authenticated;
