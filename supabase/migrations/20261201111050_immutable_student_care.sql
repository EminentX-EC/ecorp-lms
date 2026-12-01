-- Additive only: existing learning, grades and attendance are untouched.
create table public.student_care_records (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete restrict,
  enrollment_id uuid not null references public.enrollments(id) on delete restrict,
  actor_id uuid not null references public.profiles(id) on delete restrict,
  actor_name text not null,
  request_id uuid not null,
  visit_number integer not null check (visit_number > 0),
  form_version smallint not null default 1 check (form_version = 1),
  ratings smallint[] not null check (array_ndims(ratings)=1 and cardinality(ratings)=5 and array_position(ratings,null) is null and ratings <@ array[1,2,3]::smallint[]),
  notes text not null default '' check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  unique(enrollment_id,visit_number),
  unique(actor_id,request_id)
);
create index care_class_date on public.student_care_records(class_id,created_at desc,id desc);
create index care_class_student_date on public.student_care_records(class_id,enrollment_id,created_at desc,id desc);
alter table public.student_care_records enable row level security;
revoke all on public.student_care_records from public, anon, authenticated;
grant select on public.student_care_records to authenticated;
create policy care_class_read on public.student_care_records for select to authenticated using(private.can_teach(class_id));

create function private.reject_care_changes() returns trigger
language plpgsql set search_path='' as $$begin
  raise exception 'Phiếu chăm sóc đã lưu không thể sửa hoặc xóa' using errcode='55000';
end;$$;
revoke all on function private.reject_care_changes() from public,anon,authenticated;
create trigger care_immutable before update or delete or truncate on public.student_care_records
for each statement execute function private.reject_care_changes();
alter table public.student_care_records enable always trigger care_immutable;

create function private.record_student_care(cid uuid,eid uuid,nonce uuid,answers smallint[],comment_text text default '') returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); person text; previous public.student_care_records; result uuid; visit integer; clean_notes text:=btrim(coalesce(comment_text,''));
begin
  if actor is null or not private.can_teach(cid) then raise exception 'Không có quyền chăm sóc lớp này' using errcode='42501'; end if;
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
create function public.record_student_care(cid uuid,eid uuid,nonce uuid,answers smallint[],comment_text text default '') returns uuid
language sql security invoker set search_path='' as $$select private.record_student_care(cid,eid,nonce,answers,comment_text);$$;
revoke all on function public.record_student_care(uuid,uuid,uuid,smallint[],text) from public,anon;
grant execute on function public.record_student_care(uuid,uuid,uuid,smallint[],text) to authenticated;

-- Small grade-tab aggregate, without fetching submission answers into the browser.
create function private.teacher_assignment_counts(cid uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$begin
 if auth.uid() is null or not private.can_teach(cid) then raise exception 'Forbidden' using errcode='42501'; end if;
 return jsonb_build_object(
  'total',(select count(*) from public.enrollments e cross join public.class_assignments a where e.class_id=cid and e.status='active' and a.class_id=cid and a.opened_at is not null),
  'submitted',(select count(*) from public.submissions s join public.enrollments e on e.id=s.enrollment_id where s.class_id=cid and e.class_id=cid and e.status='active'),
  'pending',(select count(*) from public.submissions s join public.enrollments e on e.id=s.enrollment_id where s.class_id=cid and e.class_id=cid and e.status='active' and exists(select 1 from public.submission_answers sa where sa.submission_id=s.id and sa.earned_points is null))
 );
end;$$;
revoke all on function private.teacher_assignment_counts(uuid) from public,anon;
grant execute on function private.teacher_assignment_counts(uuid) to authenticated;
create or replace function public.teacher_class_panel(cid uuid,view_name text,target_enrollment uuid default null) returns jsonb
language sql stable security invoker set search_path='' as $$
 select private.teacher_class_panel(cid,view_name,target_enrollment) ||
 case when view_name='grades' then jsonb_build_object('assignmentCounts',private.teacher_assignment_counts(cid)) else '{}'::jsonb end;
$$;
