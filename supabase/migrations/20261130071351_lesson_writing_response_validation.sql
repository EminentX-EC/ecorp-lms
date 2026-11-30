-- Guided writing is one scored Question with four mandatory response fields.
-- Validate the structure on the server, not just in the client adapter.
create function private.check_guided_writing_response() returns trigger language plpgsql set search_path='' as $$
declare payload jsonb;k text;begin
 if exists(select 1 from public.assignment_questions q join public.class_assignments a on a.id=q.assignment_id join public.lesson_templates t on t.id=a.template_id where q.id=new.question_id and q.ui_key='writing' and t.template_key='ielts-foundation-lesson-1-v1') then
  begin payload:=new.response::jsonb;exception when invalid_text_representation then raise exception 'Complete all four Writing sections' using errcode='23514';end;
  if jsonb_typeof(payload) is distinct from 'object' then raise exception 'Complete all four Writing sections' using errcode='23514';end if;
  if (select count(*) from jsonb_object_keys(payload))<>4 then raise exception 'Complete all four Writing sections' using errcode='23514';end if;
  foreach k in array array['intro','overview','body1','body2'] loop
   if jsonb_typeof(payload->k) is distinct from 'string' or length(btrim(payload->>k))=0 then raise exception 'Complete all four Writing sections' using errcode='23514';end if;
  end loop;
 end if;
 return new;end$$;
revoke all on function private.check_guided_writing_response() from public,anon,authenticated;
create trigger guided_writing_response before insert or update of response on public.submission_answers for each row execute function private.check_guided_writing_response();
