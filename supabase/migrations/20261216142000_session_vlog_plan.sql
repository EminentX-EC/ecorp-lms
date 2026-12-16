-- Prefer the editable plan to the immutable defaults when generating new class sessions.
create or replace function private.session_vlog_default() returns trigger
language plpgsql set search_path='' as $$
declare planned boolean;
begin
  select coalesce(p.is_vlog,new.is_vlog or new.number=any(v.vlog_lessons)) into planned
    from public.classes c join public.course_versions v on v.id=c.course_version_id
    left join public.course_session_plans p on p.course_version_id=v.id and p.number=new.number
    where c.id=new.class_id;
  if found then new.is_vlog:=planned; end if;
  return new;
end$$;
