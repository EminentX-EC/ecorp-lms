-- Additive foundation; no real learner records are deleted or seeded.
create table public.platform_admins(user_id uuid primary key references public.profiles(id));
create table public.branch_staff(branch_id uuid references public.branches(id), user_id uuid references public.profiles(id), primary key(branch_id,user_id));
create table public.authoring_grants(user_id uuid primary key references public.profiles(id), granted_by uuid not null references public.profiles(id), granted_at timestamptz not null default now());
alter table public.profiles add column phone text;
alter table public.enrollments add column status text not null default 'active' check(status in ('active','completed','on_hold','withdrawn'));
alter table public.enrollments add column status_changed_at timestamptz not null default now();
alter table public.classes add column archived_at timestamptz;
-- Refuse existing collisions rather than silently renaming or dropping data.
create unique index classes_branch_normalized_name on public.classes(branch_id,lower(regexp_replace(btrim(name),'\s+',' ','g')));
alter table public.classes add constraint class_name_not_blank check(length(btrim(name))>0);
create function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
select auth.uid() is not null and exists(select 1 from public.platform_admins where user_id=auth.uid());$$;
create function private.manages_branch(bid uuid) returns boolean language sql stable security definer set search_path='' as $$
select auth.uid() is not null and (private.is_admin() or exists(select 1 from public.branch_managers where branch_id=bid and manager_id=auth.uid()));$$;
create or replace function private.can_teach(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
select auth.uid() is not null and (private.is_admin() or exists(select 1 from public.class_teachers where class_id=cid and teacher_id=auth.uid()) or exists(select 1 from public.classes c where c.id=cid and private.manages_branch(c.branch_id)));$$;
create function private.can_author() returns boolean language sql stable security definer set search_path='' as $$
select auth.uid() is not null and (private.is_admin() or (exists(select 1 from public.authoring_grants where user_id=auth.uid()) and (exists(select 1 from public.branch_staff where user_id=auth.uid()) or exists(select 1 from public.class_teachers where teacher_id=auth.uid()) or exists(select 1 from public.branch_managers where manager_id=auth.uid()))));$$;
create function private.can_manage_profile(pid uuid) returns boolean language sql stable security definer set search_path='' as $$
select auth.uid() is not null and (private.is_admin() or exists(select 1 from public.enrollments e where e.student_id=pid and private.can_teach(e.class_id)) or exists(select 1 from public.branch_staff s where s.user_id=pid and private.manages_branch(s.branch_id)));$$;
do $$declare t text; begin foreach t in array array['platform_admins','branch_staff','authoring_grants'] loop execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from anon,authenticated',t); execute format('grant select on public.%I to authenticated',t); end loop;end$$;
create policy admins_read on public.platform_admins for select to authenticated using(user_id=(select auth.uid()) or private.is_admin());
create policy staff_read on public.branch_staff for select to authenticated using(user_id=(select auth.uid()) or private.manages_branch(branch_id));
create policy grants_read on public.authoring_grants for select to authenticated using(user_id=(select auth.uid()) or private.is_admin());
create policy managed_profiles_read on public.profiles for select to authenticated using(private.can_manage_profile(id));
create policy managed_branches_read on public.branches for select to authenticated using(private.manages_branch(id));
create policy author_courses_read on public.course_versions for select to authenticated using(private.can_author());
create policy author_curriculum_read on public.curriculum_lessons for select to authenticated using(private.can_author());

create function private.create_class(bid uuid,vid uuid,class_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare cid uuid; begin
 if not private.manages_branch(bid) then raise exception 'Not authorized' using errcode='42501'; end if;
 insert into public.classes(branch_id,course_version_id,name) values(bid,vid,btrim(class_name)) returning id into cid;
 insert into public.audit_logs(actor_id,event,class_id,entity_id,after_value) values(auth.uid(),'class_created',cid,cid,jsonb_build_object('name',btrim(class_name),'course_version_id',vid));return cid;end$$;
create function private.set_enrollment(cid uuid,pid uuid,next_status text) returns uuid language plpgsql security definer set search_path='' as $$
declare eid uuid; previous jsonb; begin
 if not private.can_teach(cid) then raise exception 'Not authorized' using errcode='42501'; end if;
 if next_status not in ('active','completed','on_hold','withdrawn') or next_status is null then raise exception 'Invalid enrollment status';end if;
 perform 1 from public.classes where id=cid and archived_at is null for update;
 if not found then raise exception 'Class unavailable';end if;
 select to_jsonb(e) into previous from public.enrollments e where class_id=cid and student_id=pid;
 insert into public.enrollments(class_id,student_id,status) values(cid,pid,next_status) on conflict(class_id,student_id) do update set status=excluded.status,status_changed_at=now() returning id into eid;
 insert into public.audit_logs(actor_id,event,class_id,entity_id,before_value,after_value) values(auth.uid(),'enrollment_changed',cid,eid,previous,jsonb_build_object('status',next_status));return eid;end$$;
create function private.update_profile(pid uuid,new_name text,new_phone text) returns void language plpgsql security definer set search_path='' as $$
declare previous jsonb;begin
 if not private.can_manage_profile(pid) then raise exception 'Not authorized' using errcode='42501';end if;
 if new_name is null or length(btrim(new_name))=0 then raise exception 'Name is required';end if;
 select to_jsonb(p) into previous from public.profiles p where id=pid for update;
 if not found then raise exception 'Profile not found';end if;
 update public.profiles set full_name=btrim(new_name),phone=nullif(btrim(new_phone),'') where id=pid;
 insert into public.audit_logs(actor_id,event,entity_id,before_value,after_value) values(auth.uid(),'profile_updated',pid,previous,jsonb_build_object('full_name',btrim(new_name),'phone',new_phone));end$$;
create function private.set_authoring(pid uuid,enabled boolean) returns void language plpgsql security definer set search_path='' as $$begin
 if not private.is_admin() then raise exception 'Not authorized' using errcode='42501';end if;
 if enabled is null then raise exception 'enabled required';end if;
 if enabled then
 if not (exists(select 1 from public.branch_staff where user_id=pid) or exists(select 1 from public.class_teachers where teacher_id=pid) or exists(select 1 from public.branch_managers where manager_id=pid)) then raise exception 'Staff assignment required';end if;
 insert into public.authoring_grants(user_id,granted_by) values(pid,auth.uid()) on conflict(user_id) do nothing;
 else delete from public.authoring_grants where user_id=pid;end if;
 insert into public.audit_logs(actor_id,event,entity_id,after_value) values(auth.uid(),'authoring_permission_changed',pid,jsonb_build_object('enabled',enabled));end$$;
-- These grants only permit authoring checks; they do not expose answer keys or
-- allow edits to computed Lesson grades. Content-writing RPCs are a later slice.
create function public.create_class(bid uuid,vid uuid,class_name text) returns uuid language sql security invoker set search_path='' as $$ select private.create_class(bid,vid,class_name);$$;
create function public.set_enrollment(cid uuid,pid uuid,next_status text) returns uuid language sql security invoker set search_path='' as $$select private.set_enrollment(cid,pid,next_status);$$;
create function public.update_profile(pid uuid,new_name text,new_phone text) returns void language sql security invoker set search_path='' as $$select private.update_profile(pid,new_name,new_phone);$$;
create function public.set_authoring(pid uuid,enabled boolean) returns void language sql security invoker set search_path='' as $$select private.set_authoring(pid,enabled);$$;
revoke all on function private.is_admin(),private.manages_branch(uuid),private.can_author(),private.can_manage_profile(uuid),private.create_class(uuid,uuid,text),private.set_enrollment(uuid,uuid,text),private.update_profile(uuid,text,text),private.set_authoring(uuid,boolean) from public,anon,authenticated;
grant execute on function private.is_admin(),private.manages_branch(uuid),private.can_author(),private.can_manage_profile(uuid),private.create_class(uuid,uuid,text),private.set_enrollment(uuid,uuid,text),private.update_profile(uuid,text,text),private.set_authoring(uuid,boolean) to authenticated;
revoke all on function public.create_class(uuid,uuid,text),public.set_enrollment(uuid,uuid,text),public.update_profile(uuid,text,text),public.set_authoring(uuid,boolean) from public,anon;
grant execute on function public.create_class(uuid,uuid,text),public.set_enrollment(uuid,uuid,text),public.update_profile(uuid,text,text),public.set_authoring(uuid,boolean) to authenticated;

create function private.check_active_submission() returns trigger language plpgsql security definer set search_path='' as $$begin
 perform 1 from public.enrollments where id=new.enrollment_id and status='active' for share;
 if not found then raise exception 'Enrollment is not active' using errcode='42501';end if;return new;end$$;
revoke all on function private.check_active_submission() from public,anon,authenticated;
create trigger active_enrollment_before_submission before insert on public.submissions for each row execute function private.check_active_submission();

create function public.my_student_information() returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object('full_name',p.full_name,'phone',p.phone,'classes',coalesce((
 select jsonb_agg(jsonb_build_object('id',e.id,'name',c.name,'status',e.status,'course',v.title,
 'submitted_lessons',(select count(distinct a.session_id) from public.submissions s join public.class_assignments a on a.id=s.assignment_id where s.enrollment_id=e.id),
 'total_lessons',(select count(*) from public.class_sessions cs where cs.class_id=c.id)))
 from public.enrollments e join public.classes c on c.id=e.class_id join public.course_versions v on v.id=c.course_version_id
 where e.student_id=auth.uid()),'[]'::jsonb)) from public.profiles p where p.id=auth.uid();$$;
revoke all on function public.my_student_information() from public,anon;
grant execute on function public.my_student_information() to authenticated;
