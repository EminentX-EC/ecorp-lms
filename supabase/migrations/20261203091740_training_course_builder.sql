-- Central curriculum plan; existing class snapshots stay untouched.
create table public.course_session_plans(
 course_version_id uuid not null references public.course_versions(id),
 number integer not null check(number between 1 and 200),
 curriculum_lesson_id uuid not null unique references public.curriculum_lessons(id),
 is_vlog boolean not null default false,
 primary key(course_version_id,number)
);
alter table public.course_session_plans enable row level security;
revoke all on public.course_session_plans from public,anon,authenticated;
grant select on public.course_session_plans to authenticated;
create policy plans_read on public.course_session_plans for select to authenticated using(private.can_author() or exists(select 1 from public.classes c where c.course_version_id=course_session_plans.course_version_id and private.can_access(c.id)));
create or replace function private.can_author() returns boolean language sql stable security definer set search_path='' as $$
select auth.uid() is not null and (private.is_admin() or (exists(select 1 from public.authoring_grants where user_id=auth.uid()) and (exists(select 1 from public.branch_staff where user_id=auth.uid()) or exists(select 1 from public.teaching_staff where user_id=auth.uid()) or exists(select 1 from public.class_teachers where teacher_id=auth.uid()) or exists(select 1 from public.branch_managers where manager_id=auth.uid()))));$$;
create function public.training_access() returns boolean language sql stable security invoker set search_path='' as $$select private.can_author();$$;
create table private.training_batches(id uuid primary key,actor_id uuid not null references public.profiles(id),payload jsonb not null,result jsonb not null);
alter table private.training_batches enable row level security;
revoke all on private.training_batches from public,anon,authenticated;
create function private.create_training_courses(payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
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
  if title is null or length(title)not between 1 and 120 or total is null or total not between 1 and 200 or interval_n is null or interval_n not between 0 and 200 or maximum is null or maximum not between 0 and 200 or policy is null or not exists(select 1 from public.grading_policies where id=policy)then raise exception 'Vui lòng kiểm tra tên, số buổi và cách tính điểm.'using errcode='22023';end if;
  if maximum>0 and (interval_n=0 or maximum>total/interval_n)then raise exception 'Số Vlog tối đa vượt quá lịch buổi học.'using errcode='22023';end if;
  if exists(select 1 from public.courses where learning_path_id=path and lower(regexp_replace(btrim(name),'\s+',' ','g'))=lower(title))then raise exception 'Khóa học "%" đã có trong lộ trình.',title using errcode='23505';end if;
  select coalesce(array_agg(n*interval_n order by n),'{}')into vlogs from generate_series(1,case when interval_n=0 then 0 else maximum end)n;
  insert into public.courses(learning_path_id,name)values(path,title)returning id into cid;
  insert into public.course_versions(title,policy_id,vlog_lessons)values(title,policy,vlogs)returning id into vid;
  insert into public.course_version_catalog(course_id,course_version_id)values(cid,vid);
  for i in 1..total loop
   insert into public.curriculum_lessons(course_version_id,title)values(vid,case when i=any(vlogs)then 'Vlog '||i else 'Lesson '||i end)returning id into lid;
   insert into public.course_session_plans values(vid,i,lid,i=any(vlogs));
  end loop;
  insert into public.audit_logs(actor_id,event,entity_id,after_value)values(auth.uid(),'course_created',cid,jsonb_build_object('name',title,'version_id',vid,'total',total,'vlogs',vlogs,'policy_id',policy));
  result:=result||jsonb_build_array(jsonb_build_object('id',cid,'version_id',vid,'name',title));
 end loop;
 insert into private.training_batches values(batch,auth.uid(),payload,result);
 return result;
end$$;
create function public.create_training_courses(payload jsonb)returns jsonb language sql security invoker set search_path=''as $$select private.create_training_courses(payload);$$;
create function private.training_catalog()returns jsonb language plpgsql stable security definer set search_path=''as $$begin
 if not private.can_author()then raise exception 'Not authorized'using errcode='42501';end if;
 return jsonb_build_object(
 'paths',(select coalesce(jsonb_agg(to_jsonb(p)order by p.name),'[]')from public.learning_paths p),
 'policies',(select coalesce(jsonb_agg(to_jsonb(p)order by p.experience,p.id),'[]')from public.grading_policies p),
 'courses',(select coalesce(jsonb_agg(jsonb_build_object('id',co.id,'name',co.name,'path',co.learning_path_id,'version',v.id,'policy',v.policy_id,'lessons',
 coalesce((select jsonb_agg(jsonb_build_object('number',p.number,'title',l.title,'vlog',p.is_vlog,'exercises',(select count(*)from public.lesson_templates t where t.course_version_id=v.id and exists(select 1 from public.class_assignments a join public.class_sessions s on s.id=a.session_id where a.template_id=t.id and s.curriculum_lesson_id=l.id)))order by p.number)from public.course_session_plans p join public.curriculum_lessons l on l.id=p.curriculum_lesson_id where p.course_version_id=v.id),
 (select jsonb_agg(to_jsonb(x)order by x.number)from(select distinct on(s.number)s.number,s.title,s.is_vlog as vlog,(select count(distinct a.template_id)from public.class_assignments a join public.class_sessions ss on ss.id=a.session_id join public.classes cc on cc.id=ss.class_id where cc.course_version_id=v.id and ss.number=s.number)as exercises from public.class_sessions s join public.classes c on c.id=s.class_id where c.course_version_id=v.id order by s.number,s.id)x),'[]'))order by co.name,v.id),'[]')from public.courses co join public.course_version_catalog vc on vc.course_id=co.id join public.course_versions v on v.id=vc.course_version_id));
end$$;
create function public.training_catalog()returns jsonb language sql stable security invoker set search_path=''as $$select private.training_catalog();$$;
revoke all on function public.training_access(),private.training_catalog(),public.training_catalog(),private.create_training_courses(jsonb),public.create_training_courses(jsonb)from public,anon;
grant execute on function public.training_access(),private.training_catalog(),public.training_catalog(),private.create_training_courses(jsonb),public.create_training_courses(jsonb)to authenticated;

create or replace function private.save_managed_class(payload jsonb)returns uuid language plpgsql security definer set search_path=''as $$
declare cid uuid:=(payload->>'id')::uuid;bid uuid:=(payload->>'branch_id')::uuid;vid uuid:=(payload->>'course_version_id')::uuid;tid uuid:=(payload->>'teacher_id')::uuid;
 old public.classes%rowtype;is_new boolean:=(payload->>'is_new')::boolean;days integer[];st time:=(payload->>'start_time')::time;et time:=(payload->>'end_time')::time;d date:=(payload->>'starts_on')::date;class_name text:=btrim(payload->>'name');r record;next_day date;existing_teacher uuid;aa record;qq record;aid uuid;qid uuid;
begin
 if auth.uid() is null or bid is null or not private.manages_branch(bid)then raise exception 'Not authorized' using errcode='42501';end if;
 if cid is null or is_new is null or vid is null or tid is null or class_name is null or length(class_name)not between 1 and 80 or d is null or d<date'2000-01-01'or d>date'2100-12-31' then raise exception 'Thông tin lớp không hợp lệ' using errcode='22023';end if;
 select array_agg(x::integer order by ord)into days from jsonb_array_elements_text(payload->'schedule_days')with ordinality a(x,ord);
 if days is null or not(days=array[1,3,5]or days=array[2,4])or st is null or et is null or not((st=time'14:00'and et=time'16:00')or(st=time'17:30'and et=time'19:30')or(st=time'19:30'and et=time'21:30'))then raise exception 'Ca học hoặc thứ học không hợp lệ'using errcode='22023';end if;
 if not exists(select 1 from public.course_versions where id=vid)or not exists(select 1 from public.teaching_staff where user_id=tid)or exists(select 1 from public.platform_admins where user_id=tid)or exists(select 1 from public.branch_managers where manager_id=tid)then raise exception 'Khóa học hoặc giáo viên không hợp lệ'using errcode='22023';end if;
 select * into old from public.classes where id=cid for update;
 if found then
  if not private.manages_branch(old.branch_id)or old.deleted_at is not null then raise exception 'Not authorized'using errcode='42501';end if;
  if is_new then
   if old.branch_id=bid and old.course_version_id=vid and old.name=class_name and old.starts_on=d and old.schedule_days=days and old.start_time=st and old.end_time=et and exists(select 1 from public.class_teachers where class_id=cid and teacher_id=tid)then return cid;end if;
   raise exception 'Yêu cầu tạo lớp bị trùng'using errcode='23505';
  end if;
  if old.metadata_revision is distinct from (payload->>'revision')::integer then raise exception 'Lớp vừa được cập nhật. Hãy tải lại thông tin.'using errcode='40001';end if;
  if old.archived_at is not null then raise exception 'Lớp đã kết thúc không thể thay đổi'using errcode='22023';end if;
  if vid<>old.course_version_id and(exists(select 1 from public.class_sessions where class_id=cid)or exists(select 1 from public.enrollments where class_id=cid))then raise exception 'Không thể đổi khóa học của lớp đã có dữ liệu'using errcode='22023';end if;
  if(select count(*)from public.class_teachers where class_id=cid)>1 then raise exception 'Lớp có nhiều giáo viên; cần giữ nguyên phân công hiện tại'using errcode='22023';end if;
 elsif not is_new then raise exception 'Không tìm thấy lớp'using errcode='22023';end if;
 -- Serialize conflict checks for the selected teacher.
 perform 1 from public.profiles where id=tid for update;
 if exists(select 1 from public.classes c join public.class_teachers t on t.class_id=c.id where t.teacher_id=tid and c.id<>cid and c.deleted_at is null and c.archived_at is null and c.schedule_days&&days and c.start_time<et and c.end_time>st)then raise exception 'Giáo viên đang có lớp trùng thứ và ca học.'using errcode='23514';end if;
 if is_new then
  insert into public.classes(id,branch_id,course_version_id,name,starts_on,schedule_days,start_time,end_time)values(cid,bid,vid,class_name,d,days,st,et);
  -- Copy only the agreed session structure for this immutable version. No student work or scores.
  if exists(select 1 from public.class_sessions s join public.classes c on c.id=s.class_id where c.course_version_id=vid group by s.number having count(distinct jsonb_build_array(s.title,s.curriculum_lesson_id,s.is_vlog))>1)then raise exception 'Cấu trúc khóa học chưa thống nhất. Vui lòng kiểm tra khóa học.'using errcode='22023';end if;
  next_day:=d;
  for r in select p.number,l.title,p.curriculum_lesson_id,p.is_vlog from public.course_session_plans p join public.curriculum_lessons l on l.id=p.curriculum_lesson_id where p.course_version_id=vid
 union select distinct s.number,s.title,s.curriculum_lesson_id,s.is_vlog from public.class_sessions s join public.classes c on c.id=s.class_id where c.course_version_id=vid and not exists(select 1 from public.course_session_plans p where p.course_version_id=vid) order by number loop
   while not(extract(isodow from next_day)::integer=any(days))loop next_day:=next_day+1;end loop;
   insert into public.class_sessions(class_id,curriculum_lesson_id,number,title,starts_at,is_vlog)values(cid,r.curriculum_lesson_id,r.number,r.title,(next_day+st)at time zone'Asia/Ho_Chi_Minh',r.is_vlog);next_day:=next_day+1;
  end loop;
 -- Instantiate centrally prescribed template exercises, still locked; never copy attempts/grades.
  for aa in select distinct on(s.number,a.template_id)s.number,a.id as source_id,a.title,a.template_id from public.class_assignments a join public.classes c on c.id=a.class_id join public.class_sessions s on s.id=a.session_id where c.course_version_id=vid and a.class_id<>cid and a.template_id is not null order by s.number,a.template_id,a.id loop
   insert into public.class_assignments(class_id,session_id,title,template_id)select cid,s.id,aa.title,aa.template_id from public.class_sessions s where s.class_id=cid and s.number=aa.number returning id into aid;
   for qq in select * from public.assignment_questions where assignment_id=aa.source_id order by position loop
    insert into public.assignment_questions(assignment_id,position,kind,prompt,max_points,options,ui_key)values(aid,qq.position,qq.kind,qq.prompt,qq.max_points,qq.options,qq.ui_key)returning id into qid;
    insert into private.answer_keys(question_id,correct_option)select qid,k.correct_option from private.answer_keys k where k.question_id=qq.id;
   end loop;
  end loop;
 else
  update public.classes set branch_id=bid,course_version_id=vid,name=class_name,starts_on=d,schedule_days=days,start_time=st,end_time=et,metadata_revision=metadata_revision+1 where id=cid;
  if days is distinct from old.schedule_days or st is distinct from old.start_time or et is distinct from old.end_time or d is distinct from old.starts_on then
   next_day:=greatest(d,(now()at time zone'Asia/Ho_Chi_Minh')::date);
   for r in select s.* from public.class_sessions s where s.class_id=cid order by s.number loop
    if r.starts_at<=now()or exists(select 1 from public.attendance_windows w where w.session_id=r.id)or exists(select 1 from public.class_assignments a where a.session_id=r.id and a.opened_at is not null)then next_day:=greatest(next_day,(r.starts_at at time zone'Asia/Ho_Chi_Minh')::date+1);continue;end if;
    while not(extract(isodow from next_day)::integer=any(days))or(next_day+st)at time zone'Asia/Ho_Chi_Minh'<=now()loop next_day:=next_day+1;end loop;
    update public.class_sessions set starts_at=(next_day+st)at time zone'Asia/Ho_Chi_Minh'where id=r.id;next_day:=next_day+1;
   end loop;
  end if;
 end if;
 delete from public.class_teachers where class_id=cid;
 insert into public.class_teachers(class_id,teacher_id)values(cid,tid);
 insert into public.audit_logs(actor_id,event,class_id,entity_id,before_value,after_value)values(auth.uid(),case when is_new then 'class_created'else'class_metadata_changed'end,cid,cid,case when not is_new then to_jsonb(old)end,payload-'is_new');
 return cid;
end$$;
