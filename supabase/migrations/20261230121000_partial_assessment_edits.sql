-- Serialize edits on the same enrollment before reading the other scores.
create or replace function private.save_assessments(eid uuid, values_json jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare prior jsonb;
begin
  perform private.require_cap('grades.manage',(select class_id from public.enrollments where id=eid),null);
  perform 1 from public.enrollments where id=eid for update;
  if jsonb_typeof(values_json) is distinct from 'object' or values_json = '{}'::jsonb then
    raise exception 'Dữ liệu điểm không hợp lệ';
  end if;
  select jsonb_build_object('mid',mid,'final',final,'exp1',exp1,'exp2',exp2,'exp3',exp3,'exp4',exp4)
    into prior from public.assessment_scores where enrollment_id=eid;
  perform private.save_assessments_before_permissions(eid, coalesce(prior,'{}'::jsonb) || values_json);
end $$;
