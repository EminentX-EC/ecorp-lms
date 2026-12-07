-- Published template answers for free-entry questions. Authoring drafts are separate.
create table private.lesson_template_text_keys (
  template_id uuid not null references public.lesson_templates(id),
  ui_key text not null,
  answers text[] not null check (cardinality(answers) > 0 and array_position(answers,null) is null),
  primary key (template_id,ui_key)
);
alter table private.lesson_template_text_keys enable row level security;
revoke all on private.lesson_template_text_keys from public,anon,authenticated;

-- Source matches the worksheet audio and wording: IELTS-up Listening sample 6, section 1.
insert into private.lesson_template_text_keys(template_id,ui_key,answers)
select t.id,k.ui_key,k.answers
from public.lesson_templates t
cross join (values
  ('listen1',array['bus tour']),
  ('listen2',array['Building']),
  ('listen3',array['9','nine']),
  ('listen4',array['20','twenty']),
  ('listen5',array['hotel']),
  ('listen6',array['15','fifteen']),
  ('listen7',array['2','two']),
  ('listen8',array['standard']),
  ('listen9',array['55','fifty-five']),
  ('listen10',array['audioguide','audio-guide'])
) as k(ui_key,answers)
where t.template_key='ielts-foundation-lesson-1-v1';

create function private.teacher_assignment_answer_key(aid uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare target record;
begin
  select a.class_id,a.template_id,c.course_version_id into target
  from public.class_assignments a join public.classes c on c.id=a.class_id
  where a.id=aid and c.deleted_at is null;
  if auth.uid() is null or not found or not private.can_teach(target.class_id)
     or not private.actor_has(auth.uid(),'assignment.view',target.class_id,target.course_version_id) then
    raise exception 'Không có quyền xem đáp án lớp này' using errcode='42501';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'question_id',q.id,
      'response',case
        when q.kind='quiz' and jsonb_typeof(q.options)='array' and q.options->k.correct_option is not null
          then k.correct_option::text
        when q.kind='written' then tk.answers[1]
      end,
      'variants',case when q.kind='written' then coalesce(to_jsonb(tk.answers),'[]'::jsonb) else '[]'::jsonb end
    ) order by q.position)
    from public.assignment_questions q
    left join private.answer_keys k on k.question_id=q.id
    left join private.lesson_template_text_keys tk on tk.template_id=target.template_id and tk.ui_key=q.ui_key
    where q.assignment_id=aid
  ),'[]'::jsonb);
end$$;

create function public.teacher_assignment_answer_key(aid uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
  select private.teacher_assignment_answer_key(aid)
$$;
revoke all on function private.teacher_assignment_answer_key(uuid),public.teacher_assignment_answer_key(uuid)
from public,anon;
grant execute on function private.teacher_assignment_answer_key(uuid),public.teacher_assignment_answer_key(uuid)
to authenticated;
