-- Auth accounts are created only by the authenticated Edge Function's Admin API.
-- Service-only helpers recheck the verified actor's class scope on each row.
create function private.can_enroll_student(actor uuid,cid uuid) returns boolean language sql stable security definer set search_path='' as $$
select actor is not null and exists(select 1 from public.classes c where c.id=cid and c.archived_at is null and (
 exists(select 1 from public.platform_admins where user_id=actor) or exists(select 1 from public.class_teachers where class_id=cid and teacher_id=actor) or exists(select 1 from public.branch_managers where branch_id=c.branch_id and manager_id=actor)))$$;
create function private.is_staff_account(pid uuid) returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from public.platform_admins where user_id=pid) or exists(select 1 from public.class_teachers where teacher_id=pid) or exists(select 1 from public.branch_managers where manager_id=pid) or exists(select 1 from public.branch_staff where user_id=pid)$$;
create function private.validate_student_row(student jsonb) returns void language plpgsql stable set search_path='' as $$begin
 if jsonb_typeof(student) is distinct from 'object' or length(btrim(coalesce(student->>'full_name','')))=0 or length(student->>'full_name')>150 or length(coalesce(student->>'email',''))>254 or coalesce(student->>'email','') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or length(coalesce(student->>'phone',''))>30 or (coalesce(student->>'gender','') not in ('','male','female','other')) then raise exception 'Thông tin học viên không hợp lệ' using errcode='22023';end if;
 if student->>'birth_year' is not null and ((student->>'birth_year') !~ '^[0-9]{4}$' or (student->>'birth_year')::int not between 1900 and extract(year from current_date)::int) then raise exception 'Năm sinh không hợp lệ' using errcode='22023';end if;
end$$;
create function private.student_import_preview(cid uuid,students jsonb) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare student jsonb;pid uuid;result jsonb:='[]';seen text[]:='{}';email_address text;state text;begin
 if not private.can_enroll_student(auth.uid(),cid) then raise exception 'Not authorized' using errcode='42501';end if;
 if jsonb_typeof(students) is distinct from 'array' or jsonb_array_length(students) not between 1 and 100 then raise exception 'Chọn từ 1 đến 100 học viên' using errcode='22023';end if;
 for student in select value from jsonb_array_elements(students) loop
 perform private.validate_student_row(student);email_address:=lower(btrim(student->>'email'));
 if email_address=any(seen) then raise exception 'Email trùng trong danh sách' using errcode='22023';end if;seen:=array_append(seen,email_address);
 select id into pid from auth.users u where lower(u.email)=email_address;
 state:=case when pid is null then 'new_account' when private.is_staff_account(pid) then 'staff_account' when exists(select 1 from public.enrollments where student_id=pid and class_id=cid) then 'already_in_class' else 'existing_account' end;
 result:=result||jsonb_build_array(jsonb_build_object('email',email_address,'status',state));end loop;return result;
end$$;
create function public.student_import_preview(cid uuid,students jsonb) returns jsonb language sql stable security invoker set search_path='' as $$select private.student_import_preview(cid,students)$$;
create table private.student_import_results(request_id uuid not null,email text not null,actor_id uuid not null references public.profiles(id),class_id uuid not null references public.classes(id),student_id uuid not null references public.profiles(id),payload jsonb not null,result jsonb not null,created_at timestamptz not null default now(),primary key(request_id,email));
alter table private.student_import_results enable row level security;
create policy no_client_import_results on private.student_import_results to authenticated using(false);
create function private.student_import_lookup(actor uuid,cid uuid,email_address text) returns uuid language plpgsql stable security definer set search_path='' as $$declare pid uuid;begin
 if not private.can_enroll_student(actor,cid) then raise exception 'Not authorized' using errcode='42501';end if;
 select id into pid from auth.users where lower(email)=lower(btrim(email_address));
 if pid is not null and private.is_staff_account(pid) then raise exception 'Email này thuộc tài khoản nhân sự';end if;return pid;end$$;
create function public.student_import_lookup(actor uuid,cid uuid,email_address text) returns uuid language sql stable security invoker set search_path='' as $$select private.student_import_lookup(actor,cid,email_address)$$;
create function private.student_import_commit(actor uuid,cid uuid,request_id uuid,student jsonb,pid uuid) returns jsonb language plpgsql security definer set search_path='' as $$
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
 insert into public.enrollments(class_id,student_id,status) values(cid,pid,'active') on conflict(class_id,student_id) do nothing returning id into eid;
 result:=jsonb_build_object('email',email_address,'status',case when eid is null then 'already_in_class' else 'added' end);
 if eid is not null then insert into public.audit_logs(actor_id,event,class_id,entity_id,after_value) values(actor,'student_enrolled',cid,eid,jsonb_build_object('student_id',pid,'request_id',request_id));end if;
 insert into private.student_import_results values(request_id,email_address,actor,cid,pid,student,result,now());return result;
end$$;
create function public.student_import_commit(actor uuid,cid uuid,request_id uuid,student jsonb,pid uuid) returns jsonb language sql security invoker set search_path='' as $$select private.student_import_commit(actor,cid,request_id,student,pid)$$;
revoke all on function private.can_enroll_student(uuid,uuid),private.is_staff_account(uuid),private.validate_student_row(jsonb),private.student_import_preview(uuid,jsonb),public.student_import_preview(uuid,jsonb),private.student_import_lookup(uuid,uuid,text),public.student_import_lookup(uuid,uuid,text),private.student_import_commit(uuid,uuid,uuid,jsonb,uuid),public.student_import_commit(uuid,uuid,uuid,jsonb,uuid) from public,anon,authenticated;
grant execute on function private.student_import_preview(uuid,jsonb),public.student_import_preview(uuid,jsonb) to authenticated;
grant usage on schema private to service_role;
grant execute on function private.student_import_lookup(uuid,uuid,text),public.student_import_lookup(uuid,uuid,text),private.student_import_commit(uuid,uuid,uuid,jsonb,uuid),public.student_import_commit(uuid,uuid,uuid,jsonb,uuid) to service_role;
-- Extend only the authorized class snapshot; no global Auth directory endpoint.
alter function private.teacher_class_panel(uuid,text,uuid) rename to teacher_class_panel_without_email;
create function private.teacher_class_panel(cid uuid,view_name text,target_enrollment uuid default null) returns jsonb language plpgsql stable security definer set search_path='' as $$declare snapshot jsonb;begin
 snapshot:=private.teacher_class_panel_without_email(cid,view_name,target_enrollment);
 if view_name='roster' then snapshot:=jsonb_set(snapshot,'{students}',coalesce((select jsonb_agg(s||jsonb_build_object('email',u.email)) from jsonb_array_elements(snapshot->'students') s left join auth.users u on u.id=(s->>'id')::uuid),'[]'));end if;return snapshot;end$$;
revoke all on function private.teacher_class_panel(uuid,text,uuid) from public,anon;
grant execute on function private.teacher_class_panel(uuid,text,uuid) to authenticated;
