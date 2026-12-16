alter table private.training_exercise_drafts add column approved_document jsonb;
create function private.approve_training_exercise(vid uuid, lesson integer, draft jsonb, expected_revision integer)
returns integer language plpgsql security definer set search_path='' as $$
declare rev integer;
begin
  if private.can_write_exercise(vid) is not true then raise insufficient_privilege; end if;
  rev := private.save_training_exercise_document(vid,lesson,draft,expected_revision);
  update private.training_exercise_drafts set approved_document=draft where course_version_id=vid and lesson_number=lesson;
  return rev;
end$$;
create function public.approve_training_exercise(vid uuid, lesson integer, draft jsonb, expected_revision integer)
returns integer language sql security invoker set search_path='' as $$select private.approve_training_exercise(vid,lesson,draft,expected_revision)$$;
create function private.approved_training_exercise(vid uuid, lesson integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if private.can_write_exercise(vid) is not true then raise insufficient_privilege; end if;
  return (select approved_document from private.training_exercise_drafts where course_version_id=vid and lesson_number=lesson);
end$$;
create function public.approved_training_exercise(vid uuid, lesson integer)
returns jsonb language sql stable security invoker set search_path='' as $$select private.approved_training_exercise(vid,lesson)$$;
revoke all on function private.approve_training_exercise(uuid,integer,jsonb,integer),public.approve_training_exercise(uuid,integer,jsonb,integer),private.approved_training_exercise(uuid,integer),public.approved_training_exercise(uuid,integer) from public,anon;
grant execute on function private.approve_training_exercise(uuid,integer,jsonb,integer),public.approve_training_exercise(uuid,integer,jsonb,integer),private.approved_training_exercise(uuid,integer),public.approved_training_exercise(uuid,integer) to authenticated;
