-- Staff follow-up labels are independent of enrollment and access.
create table private.enrollment_conditions (
  enrollment_id uuid primary key references public.enrollments(id) on delete cascade,
  condition_code text not null check (condition_code in ('normal','negative','absent','commitment','paused')),
  updated_by uuid not null,
  updated_at timestamptz not null default now()
);
alter table private.enrollment_conditions enable row level security;
revoke all on private.enrollment_conditions from public,anon,authenticated;

create function private.class_learner_conditions(cid uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.require_cap('roster.view',cid,null);
  perform private.require_cap('care.view',cid,null);
  return coalesce((select jsonb_object_agg(c.enrollment_id,c.condition_code)
    from private.enrollment_conditions c join public.enrollments e on e.id=c.enrollment_id
    where e.class_id=cid),'{}'::jsonb);
end $$;
create function public.class_learner_conditions(cid uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
  select private.class_learner_conditions(cid)
$$;

create function private.set_learner_condition(cid uuid,eid uuid,code text) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform private.require_cap('roster.view',cid,null);
  perform private.require_cap('care.view',cid,null);
  perform private.require_cap('care.create',cid,null);
  perform 1 from public.enrollments where id=eid and class_id=cid for update;
  if not found then raise exception 'Invalid enrollment' using errcode='42501'; end if;
  insert into private.enrollment_conditions(enrollment_id,condition_code,updated_by)
  values(eid,code,auth.uid()) on conflict(enrollment_id) do update
    set condition_code=excluded.condition_code,updated_by=excluded.updated_by,updated_at=now();
end $$;
create function public.set_learner_condition(cid uuid,eid uuid,code text) returns void
language sql security invoker set search_path='' as $$
  select private.set_learner_condition(cid,eid,code)
$$;
revoke all on function private.class_learner_conditions(uuid),public.class_learner_conditions(uuid),
 private.set_learner_condition(uuid,uuid,text),public.set_learner_condition(uuid,uuid,text) from public,anon;
grant execute on function private.class_learner_conditions(uuid),public.class_learner_conditions(uuid),
 private.set_learner_condition(uuid,uuid,text),public.set_learner_condition(uuid,uuid,text) to authenticated;
