create or replace function private.commit_staff_account(actor uuid,pid uuid,payload jsonb)returns uuid language plpgsql security definer set search_path=''as $$
declare next_role text:=payload->>'role';old public.staff_accounts%rowtype;scope jsonb;bid uuid;before_state jsonb;begin
 if not private.account_active(actor)or private.staff_role(actor)<>'admin'then raise exception 'Not authorized'using errcode='42501';end if;
 if coalesce(payload->>'revision','')!~'^[0-9]+$'then raise exception 'Thiếu phiên bản cập nhật.'using errcode='22023';end if;
 if pid=actor then raise exception 'Dùng Hồ sơ cá nhân để sửa thông tin của bạn; không tự thay đổi quyền hoặc khóa tài khoản.'using errcode='22023';end if;
 if next_role is null or next_role not in('admin','qlcl','teacher','cskh','student')or jsonb_typeof(payload->'scopes')is distinct from 'array'or length(btrim(payload->>'full_name'))not between 2 and 150 or length(coalesce(payload->>'phone',''))>30 or coalesce(payload->>'gender','')not in('','male','female','other')or (nullif(payload->>'birth_year','')is not null and(nullif(payload->>'birth_year','')::integer not between 1900 and extract(year from now())::integer))then raise exception 'Thông tin nhân sự không hợp lệ.'using errcode='22023';end if;
 if not exists(select 1 from auth.users where id=pid and lower(email)=lower(btrim(payload->>'email')))then raise exception 'Tài khoản không khớp email.'using errcode='22023';end if;
 perform pg_advisory_xact_lock(40212026);
 perform 1 from public.staff_accounts where user_id=actor and role='admin'and enabled for update;
 if not found then raise exception 'Not authorized'using errcode='42501';end if;
 select * into old from public.staff_accounts where user_id=pid for update;
 if old.user_id is not null and old.revision<>(payload->>'revision')::integer then raise exception 'Tài khoản đã thay đổi. Vui lòng tải lại.'using errcode='40001';end if;
 if old.user_id is not null and payload->>'mode'='create'and coalesce((payload->>'reuse_existing')::boolean,false)=false then raise exception 'Email đã có tài khoản. Vui lòng xác nhận sử dụng tài khoản này.'using errcode='22023';end if;
 if old.role='teacher'and next_role<>'teacher'and exists(select 1 from public.class_teachers t join public.classes c on c.id=t.class_id where t.teacher_id=pid and c.archived_at is null and c.deleted_at is null)then raise exception 'Cần phân công lại các lớp đang dạy trước khi đổi chức danh.'using errcode='22023';end if;
 -- Only branch assignments belong to this form. Class assignments remain in
 -- class management, including when an administrator edits a teacher's profile.
 if jsonb_array_length(payload->'scopes') > 200 or exists (
   select 1 from jsonb_array_elements(payload->'scopes') as entry
   where jsonb_typeof(entry) <> 'object'
      or nullif(entry->>'branch_id','') is null
      or nullif(entry->>'class_id','') is not null
      or next_role in ('admin','student')
 ) then
   raise exception 'Chọn cơ sở trong thông tin nhân sự. Phân lớp tại màn hình Lớp học.' using errcode='22023';
 end if;
 if payload->>'mode'='create' and old.role=next_role then
   payload := jsonb_set(payload, '{scopes}', (payload->'scopes') ||
     coalesce((select jsonb_agg(jsonb_build_object('branch_id', branch_id, 'class_id', null))
       from public.staff_scopes where user_id=pid and branch_id is not null), '[]') ||
     coalesce((select jsonb_agg(jsonb_build_object('branch_id', branch_id, 'class_id', null))
       from public.branch_managers where manager_id=pid and next_role='qlcl'), '[]'));
 end if;
 if next_role='qlcl' and jsonb_array_length(payload->'scopes')=0 then
   raise exception 'Chọn cơ sở phụ trách cho QLCL.' using errcode='22023';
 end if;
 before_state:=jsonb_build_object('account',to_jsonb(old),'scopes',(select jsonb_agg(to_jsonb(s))from public.staff_scopes s where user_id=pid));
 insert into public.profiles(id,full_name,phone,gender,birth_year)values(pid,btrim(payload->>'full_name'),nullif(payload->>'phone',''),nullif(payload->>'gender',''),nullif(payload->>'birth_year','')::integer)on conflict(id)do update set full_name=excluded.full_name,phone=excluded.phone,gender=excluded.gender,birth_year=excluded.birth_year;
 insert into public.staff_accounts(user_id,role,enabled)values(pid,next_role,(payload->>'enabled')::boolean)on conflict(user_id)do update set role=excluded.role,enabled=excluded.enabled,revision=staff_accounts.revision+1;
 delete from public.staff_scopes where user_id=pid
   and (branch_id is not null or next_role<>'cskh' or old.role is distinct from 'cskh');
 delete from public.branch_managers where manager_id=pid;
 if next_role='admin'then insert into public.platform_admins values(pid)on conflict do nothing;else delete from public.platform_admins where user_id=pid;end if;
 if next_role='teacher'then insert into public.teaching_staff values(pid)on conflict do nothing;else delete from public.teaching_staff where user_id=pid;end if;
 if next_role in('cskh','student','admin')then delete from public.user_permission_grants where user_id=pid;delete from public.authoring_grants where user_id=pid;end if;
 for scope in select value from jsonb_array_elements(payload->'scopes') loop
   bid := (scope->>'branch_id')::uuid;
   if not exists (select 1 from public.branches where id=bid) then
     raise exception 'Cơ sở không khả dụng.' using errcode='22023';
   end if;
   if next_role='qlcl' then
     insert into public.branch_managers values (bid,pid) on conflict do nothing;
   else
     insert into public.staff_scopes(user_id,branch_id) values (pid,bid) on conflict do nothing;
   end if;
 end loop;
 insert into public.audit_logs(actor_id,event,entity_id,before_value,after_value)values(actor,'staff_account_saved',pid,before_state,payload-'password');return pid;
end$$;
