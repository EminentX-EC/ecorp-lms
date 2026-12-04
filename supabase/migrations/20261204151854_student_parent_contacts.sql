create table private.student_parent_contacts (
  student_id uuid primary key references public.profiles(id) on delete cascade,
  parent_name text check (length(parent_name) <= 150),
  parent_phone text check (length(parent_phone) <= 30)
);
alter table private.student_parent_contacts enable row level security;
create policy no_client_parent_contacts on private.student_parent_contacts
  to authenticated using (false);
revoke all on private.student_parent_contacts from public, anon, authenticated;

create or replace function private.validate_student_row(student jsonb) returns void language plpgsql stable set search_path='' as $$begin
 if jsonb_typeof(student) is distinct from 'object' or length(btrim(coalesce(student->>'full_name','')))=0 or length(student->>'full_name')>150 or length(coalesce(student->>'email',''))>254 or btrim(coalesce(student->>'email','')) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or length(coalesce(student->>'phone',''))>30 or (coalesce(student->>'gender','') not in ('','male','female','other')) then raise exception 'Thông tin học viên không hợp lệ' using errcode='22023';end if;
 if student->>'birth_year' is not null and ((student->>'birth_year') !~ '^[0-9]{4}$' or (student->>'birth_year')::int not between 1900 and extract(year from current_date)::int) then raise exception 'Năm sinh không hợp lệ' using errcode='22023';end if;
 if (student ? 'parent_name' and jsonb_typeof(student->'parent_name') not in ('string','null'))
    or (student ? 'parent_phone' and jsonb_typeof(student->'parent_phone') not in ('string','null'))
    or length(student->>'parent_name') > 150 or length(student->>'parent_phone') > 30 then
   raise exception 'Thông tin phụ huynh không hợp lệ.' using errcode='22023';
 end if;
end$$;

create or replace function private.student_import_commit(actor uuid,cid uuid,request_id uuid,student jsonb,pid uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare previous private.student_import_results;email_address text;eid uuid;result jsonb;begin
 if not private.can_enroll_student(actor,cid) then raise exception 'Not authorized' using errcode='42501';end if;
 perform private.validate_student_row(student);email_address:=lower(btrim(student->>'email'));
 perform pg_advisory_xact_lock(hashtextextended(request_id::text||email_address,0));
 select * into previous from private.student_import_results r where r.request_id=student_import_commit.request_id and r.email=email_address;
 if found then if previous.actor_id<>actor or previous.class_id<>cid or previous.payload<>student then raise exception 'Yêu cầu nhập không khớp';end if;return previous.result;end if;
 -- Serialize lifecycle changes with enrollment insertion.
 perform 1 from public.classes where id=cid and archived_at is null for share;
 if not found or not exists(select 1 from auth.users where id=pid and lower(email)=email_address) or private.is_staff_account(pid) then raise exception 'Không thể thêm tài khoản này vào lớp' using errcode='42501';end if;
 insert into public.profiles(id,full_name,phone,gender,birth_year) values(pid,btrim(student->>'full_name'),nullif(student->>'phone',''),nullif(student->>'gender',''),(student->>'birth_year')::int) on conflict(id) do nothing;
 -- Imports preserve an existing learner's profile. Add contacts when the
 -- import creates the profile, and use the roster editor for later changes.
 if found and (nullif(btrim(student->>'parent_name'),'') is not null
             or nullif(btrim(student->>'parent_phone'),'') is not null) then
   insert into private.student_parent_contacts(student_id,parent_name,parent_phone)
   values(pid,nullif(btrim(student->>'parent_name'),''),nullif(btrim(student->>'parent_phone'),''));
 end if;
 insert into public.enrollments(class_id,student_id,status) values(cid,pid,'active') on conflict(class_id,student_id) do nothing returning id into eid;
 result:=jsonb_build_object('email',email_address,'status',case when eid is null then 'already_in_class' else 'added' end);
 if eid is not null then insert into public.audit_logs(actor_id,event,class_id,entity_id,after_value) values(actor,'student_enrolled',cid,eid,jsonb_build_object('student_id',pid,'request_id',request_id));end if;
 insert into private.student_import_results values(request_id,email_address,actor,cid,pid,student,result,now());return result;
end$$;


-- This helper is called only inside the existing scope-checked roster RPCs.
create function private.roster_with_parent_contacts(students jsonb)
returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(student || jsonb_build_object(
    'parent_name', contact.parent_name, 'parent_phone', contact.parent_phone
  ) order by position),'[]'::jsonb)
  from jsonb_array_elements(students) with ordinality as roster(student,position)
  left join private.student_parent_contacts contact on contact.student_id=(student->>'id')::uuid;
$$;
revoke all on function private.roster_with_parent_contacts(jsonb) from public,anon,authenticated;

create or replace function private.teacher_class_panel(cid uuid,view_name text,target_enrollment uuid default null)returns jsonb language plpgsql stable security definer set search_path=''as $$declare result jsonb;cap text;begin
 cap:=case view_name when 'roster'then 'roster.view'when 'care'then 'care.view'when 'attendance'then 'attendance.view'when 'grades'then 'grades.view'when 'grading'then 'grades.view'when 'assignments'then 'assignment.view'else 'report.view'end;
 perform private.require_cap(cap,cid);
 result:=private.teacher_class_panel_before_permissions(cid,case when view_name='care'then 'roster'else view_name end,target_enrollment);
 result:=jsonb_set(result,'{permissions}',coalesce((select jsonb_agg(code)from public.permission_catalog p where private.actor_has(auth.uid(),p.code,cid)),'[]'));
 if not private.actor_has(auth.uid(),'care.view',cid)then result:=jsonb_set(result,'{care}','[]');end if;
 if not private.actor_has(auth.uid(),'feedback.view',cid)then result:=jsonb_set(result,'{attendanceFeedback}','[]');end if;
 if not private.actor_has(auth.uid(),'roster.view',cid)and view_name='overview'then result:=jsonb_set(result,'{overview,followUp}','[]');end if;
 if view_name='assignments'then result:=jsonb_set(result,'{submissions}',coalesce((select jsonb_agg(value-'submission_answers')from jsonb_array_elements(result->'submissions')),'[]'));end if;
 if view_name='roster' then
   result := jsonb_set(result,'{students}',private.roster_with_parent_contacts(result->'students'));
 end if;
 return result;
end$$;

create or replace function private.care_class_panel(cid uuid)returns jsonb language plpgsql stable security definer set search_path=''as $$declare result jsonb;begin
 if private.staff_role(auth.uid())<>'cskh'then raise exception 'Not authorized'using errcode='42501';end if;
 perform private.require_cap('roster.view',cid);
 with c as(select c.*,to_jsonb(v)course_versions,v.title course,b.name room from public.classes c join public.course_versions v on v.id=c.course_version_id join public.branches b on b.id=c.branch_id where c.id=cid),e as(select * from public.enrollments where class_id=cid)
 select jsonb_build_object('classes',(select jsonb_agg(to_jsonb(c)-'course'-'room')from c),'summaries',(select jsonb_agg(jsonb_build_object('id',id,'code',name,'course',course,'room',room,'track','—','students',(select count(*)from e),'ended',archived_at is not null,'days','—','time','—','teacherName','—','attention',false,'attentionCount',0))from c),'enrollments',coalesce((select jsonb_agg(to_jsonb(e))from e),'[]'),'students',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'full_name',p.full_name,'phone',p.phone,'gender',p.gender,'birth_year',p.birth_year,'email',u.email))from public.profiles p join auth.users u on u.id=p.id where exists(select 1 from e where student_id=p.id)),'[]'),'sessions','[]'::jsonb,'assignments','[]'::jsonb,'lessons','[]'::jsonb,'assessments','[]'::jsonb,'published','[]'::jsonb,'policies','[]'::jsonb,'questions','[]'::jsonb,'submissions','[]'::jsonb,'care','[]'::jsonb,'attendance','[]'::jsonb,'attendanceWindows','[]'::jsonb,'permissions',jsonb_build_array('roster.view','care.view','care.create'))into result;
 return jsonb_set(result,'{students}',private.roster_with_parent_contacts(result->'students'));

end$$;


create function private.update_student_details_with_parent(
  cid uuid, pid uuid, new_name text, new_phone text, new_gender text,
  new_birth_year integer, next_status text, new_parent_name text, new_parent_phone text
) returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.update_student_details(cid,pid,new_name,new_phone,new_gender,new_birth_year,next_status);
  if length(new_parent_name) > 150 or length(new_parent_phone) > 30 then
    raise exception 'Thông tin phụ huynh không hợp lệ.' using errcode='22023';
  end if;
  if nullif(btrim(new_parent_name),'') is null and nullif(btrim(new_parent_phone),'') is null then
    delete from private.student_parent_contacts where student_id=pid;
  else
    insert into private.student_parent_contacts(student_id,parent_name,parent_phone)
    values(pid,nullif(btrim(new_parent_name),''),nullif(btrim(new_parent_phone),''))
    on conflict(student_id) do update set parent_name=excluded.parent_name,
      parent_phone=excluded.parent_phone;
  end if;
end$$;

create function public.update_student_details_with_parent(
  cid uuid, pid uuid, new_name text, new_phone text, new_gender text,
  new_birth_year integer, next_status text, new_parent_name text, new_parent_phone text
) returns void language sql security invoker set search_path='' as $$
  select private.update_student_details_with_parent(
    cid,pid,new_name,new_phone,new_gender,new_birth_year,next_status,new_parent_name,new_parent_phone
  );
$$;
revoke all on function private.update_student_details_with_parent(uuid,uuid,text,text,text,integer,text,text,text),
  public.update_student_details_with_parent(uuid,uuid,text,text,text,integer,text,text,text) from public,anon;
grant execute on function private.update_student_details_with_parent(uuid,uuid,text,text,text,integer,text,text,text),
  public.update_student_details_with_parent(uuid,uuid,text,text,text,integer,text,text,text) to authenticated;
