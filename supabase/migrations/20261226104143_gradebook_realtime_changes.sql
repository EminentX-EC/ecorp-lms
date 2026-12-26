-- Subscribe to class change signals rather than forwarding grades or answers.
create table public.gradebook_changes (
  class_id uuid primary key references public.classes(id) on delete cascade,
  changed_at timestamptz not null
);
alter table public.gradebook_changes enable row level security;
revoke all on public.gradebook_changes from public, anon, authenticated;
grant select on public.gradebook_changes to authenticated;
create policy gradebook_changes_read on public.gradebook_changes
for select to authenticated using (
  private.can_teach(class_id) and private.actor_has(auth.uid(), 'grades.view', class_id)
);
alter publication supabase_realtime add table public.gradebook_changes;


create or replace function private.broadcast_gradebook_change() returns trigger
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
  if exists (select 1 from public.classes where id = cid and deleted_at is null) then
    insert into public.gradebook_changes(class_id, changed_at)
      values (cid, clock_timestamp())
    on conflict (class_id) do update set changed_at = excluded.changed_at;
  end if;
  return null;
end $$;
