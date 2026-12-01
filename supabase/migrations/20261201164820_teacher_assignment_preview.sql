-- Read-only, class-scoped practice checks. Never creates submissions or scores.
create function private.check_teacher_preview(aid uuid, answers jsonb)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare cid uuid; q record; response text; result jsonb := '[]'::jsonb; choice integer;
begin
  select class_id into cid from public.class_assignments where id=aid;
  if auth.uid() is null or cid is null or not private.can_teach(cid) then
    raise exception 'Không có quyền xem bài tập này' using errcode='42501';
  end if;
  if answers is null or jsonb_typeof(answers)<>'object' or octet_length(answers::text)>200000 then
    raise exception 'Câu trả lời không hợp lệ' using errcode='22023';
  end if;
  if not exists(select 1 from public.assignment_questions where assignment_id=aid)
    or exists(select 1 from jsonb_object_keys(answers) k where not exists
      (select 1 from public.assignment_questions where assignment_id=aid and id::text=k)) then
    raise exception 'Câu hỏi không hợp lệ' using errcode='22023';
  end if;
  for q in select aq.id,aq.position,aq.kind,aq.options,ak.correct_option
    from public.assignment_questions aq left join private.answer_keys ak on ak.question_id=aq.id
    where aq.assignment_id=aid order by aq.position loop
    response := answers->>q.id::text;
    if jsonb_typeof(answers->q.id::text) is distinct from 'string'
      or response is null or length(btrim(response))=0 or length(response)>20000 then
      raise exception 'Vui lòng trả lời đủ câu hỏi' using errcode='22023';
    end if;
    choice := null;
    if q.kind='quiz' then
      if response !~ '^(0|[1-9][0-9]{0,4})$' then raise exception 'Lựa chọn không hợp lệ' using errcode='22023';end if;
      choice := response::integer;
      if jsonb_typeof(q.options) is distinct from 'array' or choice>=jsonb_array_length(q.options) then
        raise exception 'Lựa chọn không hợp lệ' using errcode='22023';
      end if;
    end if;
    result := result || jsonb_build_array(jsonb_build_object('question_id',q.id,'position',q.position,
      'correct',case when q.kind='quiz' and q.correct_option is not null then choice=q.correct_option else null end));
  end loop;
  return result;
end $$;
revoke all on function private.check_teacher_preview(uuid,jsonb) from public,anon,authenticated;
grant execute on function private.check_teacher_preview(uuid,jsonb) to authenticated;
create function public.check_teacher_preview(aid uuid, answers jsonb)
returns jsonb language sql stable security invoker set search_path='' as $$
  select private.check_teacher_preview(aid,answers);
$$;
revoke all on function public.check_teacher_preview(uuid,jsonb) from public,anon;
grant execute on function public.check_teacher_preview(uuid,jsonb) to authenticated;
