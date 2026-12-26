-- Only scoped staff can subscribe. Messages contain no learner or grade data.
create policy gradebook_class_broadcast on realtime.messages
for select to authenticated using (
  extension = 'broadcast' and
  case
    when realtime.topic() ~ '^gradebook:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    then private.can_teach(split_part(realtime.topic(), ':', 2)::uuid)
      and private.actor_has(auth.uid(), 'grades.view', split_part(realtime.topic(), ':', 2)::uuid)
    else false
  end
);

create function private.broadcast_gradebook_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  if tg_table_name = 'submission_answers' then
    select class_id into cid from public.submissions where id = new.submission_id;
  elsif tg_op = 'DELETE' then
    cid := old.class_id;
  else
    cid := new.class_id;
  end if;
  if cid is not null then
    perform realtime.send('{}'::jsonb, 'changed', 'gradebook:' || cid::text, true);
  end if;
  return null;
end $$;
revoke all on function private.broadcast_gradebook_change() from public, anon, authenticated;

create trigger broadcast_gradebook_submission
after insert or delete on public.submissions
for each row execute function private.broadcast_gradebook_change();

create trigger broadcast_gradebook_grade
after update of earned_points on public.submission_answers
for each row when (old.earned_points is distinct from new.earned_points)
execute function private.broadcast_gradebook_change();
