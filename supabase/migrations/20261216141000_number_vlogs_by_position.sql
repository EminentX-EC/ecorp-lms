-- New course setup uses the established standard policy; grading configuration is outside this slice.
create or replace function private.create_training_courses_before_permissions(payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare batch uuid; path text; row jsonb; previous private.training_batches%rowtype; cid uuid; vid uuid; lid uuid; total integer; interval_n integer; maximum integer; vlogs integer[]; title text; result jsonb:='[]'; i integer; policy text;
begin
 if not private.can_author() then raise exception 'Not authorized' using errcode='42501';end if;
 batch:=(payload->>'id')::uuid;path:=payload->>'path';
 if batch is null or not exists(select 1 from public.learning_paths where id=path) or jsonb_typeof(payload->'courses') is distinct from 'array' then raise exception 'Thông tin khóa học không hợp lệ.' using errcode='22023';end if;
 if jsonb_array_length(payload->'courses')not between 1 and 20 then raise exception 'Mỗi lần tạo từ 1 đến 20 khóa học.' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(batch::text,0));
 select * into previous from private.training_batches where id=batch;
 if found then
  if previous.actor_id<>auth.uid() or previous.payload<>payload then raise exception 'Yêu cầu đã thay đổi. Vui lòng mở lại form.'using errcode='22023';end if;
  return previous.result;
 end if;
 perform 1 from public.learning_paths where id=path for update;
 for row in select value from jsonb_array_elements(payload->'courses')loop
  title:=regexp_replace(btrim(row->>'name'),'\s+',' ','g');total:=(row->>'total')::integer;interval_n:=(row->>'interval')::integer;maximum:=(row->>'maximum')::integer;policy:=row->>'policy';
  if title is null or length(title)not between 1 and 120 or total is null or total not between 1 and 200 or interval_n is null or interval_n not between 0 and 200 or maximum is null or maximum not between 0 and 200 or policy is distinct from 'standard-v1' or not exists(select 1 from public.grading_policies where id=policy)then raise exception 'Vui lòng kiểm tra tên, số buổi và cách tính điểm.'using errcode='22023';end if;
  if maximum>0 and (interval_n=0 or maximum>total/interval_n)then raise exception 'Số Vlog tối đa vượt quá lịch buổi học.'using errcode='22023';end if;
  if exists(select 1 from public.courses where learning_path_id=path and lower(regexp_replace(btrim(name),'\s+',' ','g'))=lower(title))then raise exception 'Khóa học "%" đã có trong lộ trình.',title using errcode='23505';end if;
  if row ? 'vlogs' then
    if interval_n <> 0 or maximum <> 0 or jsonb_typeof(row->'vlogs') <> 'array' then
      raise exception 'Lịch Vlog không hợp lệ.' using errcode='22023';
    end if;
    if jsonb_array_length(row->'vlogs') > total or exists (
      select 1 from jsonb_array_elements(row->'vlogs') as v(n)
      where jsonb_typeof(n) <> 'number' or n::text !~ '^[1-9][0-9]{0,2}$'
    ) then raise exception 'Số buổi Vlog không hợp lệ.' using errcode='22023'; end if;
    select array(select distinct n::integer from jsonb_array_elements_text(row->'vlogs') as v(n) order by 1) into vlogs;
    if cardinality(vlogs) <> jsonb_array_length(row->'vlogs') or total < any(vlogs) then
      raise exception 'Buổi Vlog bị trùng hoặc vượt quá lịch học.' using errcode='22023';
    end if;
  else
    select coalesce(array_agg(n*interval_n order by n),'{}')into vlogs from generate_series(1,case when interval_n=0 then 0 else maximum end)n;
  end if;
  insert into public.courses(learning_path_id,name)values(path,title)returning id into cid;
  insert into public.course_versions(title,policy_id,vlog_lessons)values(title,policy,vlogs)returning id into vid;
  insert into public.course_version_catalog(course_id,course_version_id)values(cid,vid);
  for i in 1..total loop
   insert into public.curriculum_lessons(course_version_id,title)values(vid,case when i=any(vlogs)then 'Vlog '||array_position(vlogs,i) else 'Lesson '||i end)returning id into lid;
   insert into public.course_session_plans values(vid,i,lid,i=any(vlogs));
  end loop;
  insert into public.audit_logs(actor_id,event,entity_id,after_value)values(auth.uid(),'course_created',cid,jsonb_build_object('name',title,'version_id',vid,'total',total,'vlogs',vlogs,'policy_id',policy));
  result:=result||jsonb_build_array(jsonb_build_object('id',cid,'version_id',vid,'name',title));
 end loop;
 insert into private.training_batches values(batch,auth.uid(),payload,result);
 return result;
end$$;
