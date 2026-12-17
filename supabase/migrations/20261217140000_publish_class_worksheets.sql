-- Keep the authored answer key private and freeze a class's copy at Unlock.
create table private.class_worksheets (
  assignment_id uuid primary key references public.class_assignments(id) on delete cascade,
  document jsonb not null
);
alter table private.class_worksheets enable row level security;
revoke all on private.class_worksheets from public, anon, authenticated;

create function private.install_class_worksheet(target_session uuid, worksheet jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare
  target public.class_sessions;
  existing public.class_assignments;
  aid uuid;
  item record;
begin
  select * into target from public.class_sessions where id=target_session for update;
  if not found or not exists (
    select 1 from public.classes where id=target.class_id and archived_at is null and deleted_at is null
  ) then return; end if;

  select a.* into existing from public.class_assignments a
  where a.session_id=target.id
  order by a.opened_at nulls last, a.id limit 1 for update;

  if found then
    if existing.opened_at is not null or exists (
      select 1 from public.submissions where assignment_id=existing.id
    ) or exists (
      select 1 from public.class_assignments where session_id=target.id and id<>existing.id
    ) then return; end if;
    aid := existing.id;
    -- A locked assignment has no student attempts. Detach its legacy template.
    delete from private.answer_keys where question_id in (
      select id from public.assignment_questions where assignment_id=aid
    );
    delete from public.assignment_questions where assignment_id=aid;
    update public.class_assignments set template_id=null where id=aid;
  else
    insert into public.class_assignments(class_id,session_id,title)
    values(target.class_id,target.id,'Bài tập · ' || target.title) returning id into aid;
  end if;

  insert into private.class_worksheets(assignment_id,document)
  values(aid,worksheet)
  on conflict (assignment_id) do update set document=excluded.document;

  for item in
    select q.value as question, row_number() over(order by p.n,t.n,q.n)::integer as position
    from jsonb_array_elements(worksheet->'parts') with ordinality p(value,n)
    cross join lateral jsonb_array_elements(p.value->'tasks') with ordinality t(value,n)
    cross join lateral jsonb_array_elements(t.value->'questions') with ordinality q(value,n)
  loop
    insert into public.assignment_questions(assignment_id, position, kind, prompt, max_points, ui_key)
    values(aid,item.position,'written',coalesce(nullif(item.question->>'prompt',''),'Câu ' || item.position),
      (item.question->>'points')::numeric,item.question->>'id');
  end loop;
end$$;
revoke all on function private.install_class_worksheet(uuid,jsonb) from public,anon,authenticated;

create or replace function private.approve_training_exercise(vid uuid, lesson integer, draft jsonb, expected_revision integer)
returns integer language plpgsql security definer set search_path='' as $$
declare rev integer; target uuid;
begin
  if private.can_write_exercise(vid) is not true then raise insufficient_privilege; end if;
  if not exists (
    select 1 from jsonb_array_elements(draft->'parts') p
    cross join lateral jsonb_array_elements(p->'tasks') t
    cross join lateral jsonb_array_elements(t->'questions') q
  ) then raise exception 'Bài tập chưa có câu hỏi'; end if;
  if jsonb_path_exists(draft, '$.parts[*].tasks[*].questions[*] ? (@.kind == "speaking")') then
    raise exception 'Chưa thể giao bài có câu Speaking';
  end if;
  rev := private.save_training_exercise_document(vid,lesson,draft,expected_revision);
  update private.training_exercise_drafts set approved_document=draft where course_version_id=vid and lesson_number=lesson;
  for target in
    select s.id from public.class_sessions s join public.classes c on c.id=s.class_id
    where c.course_version_id=vid and s.number=lesson and c.archived_at is null and c.deleted_at is null order by s.id
  loop
    perform private.install_class_worksheet(target,draft);
  end loop;
  return rev;
end$$;

create function private.install_worksheet_for_new_session()
returns trigger language plpgsql security definer set search_path='' as $$
declare worksheet jsonb; version_id uuid;
begin
  select course_version_id into version_id from public.classes where id=new.class_id;
  select approved_document into worksheet from private.training_exercise_drafts
  where course_version_id=version_id and lesson_number=new.number;
  if worksheet is not null then perform private.install_class_worksheet(new.id,worksheet); end if;
  return null;
end$$;
revoke all on function private.install_worksheet_for_new_session() from public,anon,authenticated;
-- Class creation can copy legacy templates in the same transaction.
create constraint trigger install_worksheet_for_new_session
after insert on public.class_sessions deferrable initially deferred
for each row execute function private.install_worksheet_for_new_session();

create function private.read_class_worksheet(aid uuid, include_key boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare worksheet jsonb; group_id uuid; opened timestamptz; staff boolean;
begin
  select a.class_id,a.opened_at,w.document into group_id,opened,worksheet
  from public.class_assignments a left join private.class_worksheets w on w.assignment_id=a.id
  where a.id=aid;
  if worksheet is null then return null; end if;
  staff := private.staff_role(auth.uid()) <> 'student' and private.can_access(group_id) and private.actor_has(auth.uid(),'assignment.view',group_id);
  if include_key and staff then return worksheet; end if;
  if not coalesce(staff,false) and not (
    opened is not null and private.can_access(group_id) and exists (
      select 1 from public.enrollments where class_id=group_id and student_id=auth.uid()
    )
  ) then raise insufficient_privilege; end if;
  return jsonb_build_object('parts',(
    select jsonb_agg(p.value || jsonb_build_object('tasks',(
      select jsonb_agg(t.value || jsonb_build_object('questions',(
        select jsonb_agg(q.value || '{"correct":[],"accepted":[]}'::jsonb order by q.n)
        from jsonb_array_elements(t.value->'questions') with ordinality q(value,n)
      )) order by t.n)
      from jsonb_array_elements(p.value->'tasks') with ordinality t(value,n)
    )) order by p.n)
    from jsonb_array_elements(worksheet->'parts') with ordinality p(value,n)
  ));
end$$;
create function public.read_class_worksheet(aid uuid, include_key boolean default false)
returns jsonb language sql stable security invoker set search_path='' as $$
  select private.read_class_worksheet(aid,include_key)
$$;
revoke all on function private.read_class_worksheet(uuid,boolean),public.read_class_worksheet(uuid,boolean) from public,anon;
grant execute on function private.read_class_worksheet(uuid,boolean),public.read_class_worksheet(uuid,boolean) to authenticated;

create function private.worksheet_normalize(value text)
returns text language sql immutable set search_path='' as $$
  select lower(btrim(regexp_replace(replace(normalize(value), '’', ''''), '[[:space:]]+', ' ', 'g')))
$$;

create function private.worksheet_word_count(value text, writing boolean)
returns integer language plpgsql immutable set search_path='' as $$
declare
  tokens text[];
  cleaned text[];
  token_count integer;
  suspicious integer;
  i integer := 1;
  width integer;
  stop_at integer;
  repeats integer;
  advance integer;
  credit integer;
  total integer := 0;
begin
  select coalesce(array_agg(match[1]), '{}'::text[]),
    coalesce(array_agg(match[1]) filter(where not bad), '{}'::text[]),
    count(*) filter(where bad)
  into tokens,cleaned,suspicious
  from (
    select match,
      ((lower(match[1]) ~ '([[:alpha:]])\1{2,}' or lower(match[1]) ~ '^([a-z]{2,6})\1{3,}$')
       or (match[1] ~ '^[a-z]{4,}$' and match[1] ~ '^([bcdfghjklmnpqrstvwxz]{5,}|(qwer|asdf|zxcv|hjkl)[a-z]*)$')) as bad
    from regexp_matches(normalize(value), '([[:alnum:]]+(?:[''’\-][[:alnum:]]+)*)', 'g') r(match)
  ) words;
  if not writing then return cardinality(tokens); end if;
  if suspicious>=3 then tokens:=cleaned; end if;
  tokens:=array(select private.worksheet_normalize(word) from unnest(tokens) word);
  token_count:=cardinality(tokens);
  while i<=token_count loop
    advance:=1;
    credit:=1;
    for width in 1..least(12,(token_count-i+1)/5) loop
      stop_at:=i+width;
      while stop_at<=token_count and tokens[stop_at]=tokens[stop_at-width] loop
        stop_at:=stop_at+1;
      end loop;
      repeats:=(stop_at-i)/width;
      if repeats>=5 then
        advance:=repeats*width;
        credit:=width;
        exit;
      end if;
    end loop;
    i:=i+advance;
    total:=total+credit;
  end loop;
  return total;
end$$;

create function private.score_class_worksheet_answer()
returns trigger language plpgsql security definer set search_path='' as $$
declare question jsonb; task jsonb; answer jsonb; values_json jsonb; correct boolean; text_answer text;
begin
  select q,t into question,task
  from public.assignment_questions aq
  join private.class_worksheets w on w.assignment_id=aq.assignment_id
  cross join lateral jsonb_array_elements(w.document->'parts') p
  cross join lateral jsonb_array_elements(p->'tasks') t
  cross join lateral jsonb_array_elements(t->'questions') q
  where aq.id=new.question_id and q->>'id'=aq.ui_key;
  if not found then return new; end if;

  if not exists (
    select 1 from public.submissions s join public.enrollments e on e.id=s.enrollment_id
    where s.id=new.submission_id and e.status='active'
  ) then raise insufficient_privilege; end if;
  answer:=new.response::jsonb;
  if jsonb_typeof(answer)='string' then values_json:=jsonb_build_array(answer);
  elsif jsonb_typeof(answer)='array' then values_json:=answer;
  else raise exception 'Câu trả lời không hợp lệ'; end if;
  if jsonb_array_length(values_json)=0 or exists (
    select 1 from jsonb_array_elements(values_json) x where jsonb_typeof(x)<>'string'
  ) or not exists (
    select 1 from jsonb_array_elements_text(values_json) x where btrim(x)<>''
  ) then raise exception 'Vui lòng trả lời đủ câu hỏi'; end if;
  select string_agg(x,' ' order by n) into text_answer
  from jsonb_array_elements_text(values_json) with ordinality item(x,n);

  case question->>'kind'
    when 'writing' then
      if question->>'grading' is distinct from 'word_count' then return new; end if;
      correct:=private.worksheet_word_count(text_answer,true)>=(question->>'minWords')::integer;
    when 'gap' then
      correct:=jsonb_typeof(answer)='string'
        and ((question->>'maxWords')::integer=0 or private.worksheet_word_count(text_answer,false)<=(question->>'maxWords')::integer)
        and exists(select 1 from jsonb_array_elements_text(question->'accepted') x
          where private.worksheet_normalize(x)=private.worksheet_normalize(text_answer));
    when 'order' then correct:=answer=question->'correct';
    when 'speaking' then return new;
    else
      correct:=jsonb_array_length(question->'correct')>0
        and values_json @> (question->'correct') and (question->'correct') @> values_json;
  end case;
  new.earned_points:=case when correct then new.max_points else 0 end;
  return new;
end$$;
revoke all on function private.worksheet_normalize(text),private.worksheet_word_count(text,boolean),
  private.score_class_worksheet_answer() from public,anon,authenticated;
create trigger score_class_worksheet_answer before insert on public.submission_answers
for each row execute function private.score_class_worksheet_answer();

create function private.can_listen_to_class_worksheet(object_name text)
returns boolean language sql stable security definer set search_path='' as $$
  select exists (
    select 1 from private.class_worksheets w join public.class_assignments a on a.id=w.assignment_id
    cross join lateral jsonb_array_elements(w.document->'parts') p
    where (a.opened_at is not null or private.actor_has(auth.uid(),'assignment.view',a.class_id))
      and private.can_access(a.class_id)
      and strpos(p->>'html', 'data-exercise-audio="' || object_name || '"')>0
  )
$$;
revoke all on function private.can_listen_to_class_worksheet(text) from public,anon;
grant execute on function private.can_listen_to_class_worksheet(text) to authenticated;
create policy exercise_audio_class_read on storage.objects for select to authenticated
  using (bucket_id='exercise-audio' and private.can_listen_to_class_worksheet(name));
