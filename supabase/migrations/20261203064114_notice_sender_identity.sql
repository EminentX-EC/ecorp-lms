-- Sender identity is a server-derived snapshot, independent of class audience.
alter table public.class_notices add column source text;
update public.class_notices n set source=case
 when exists(select 1 from public.platform_admins a where a.user_id=n.author_id) then 'ECORP'
 when exists(select 1 from public.branch_managers b where b.manager_id=n.author_id) then 'Academic Dept'
 else 'Teacher' end;
alter table public.class_notices alter column source set not null;
alter table public.class_notices add constraint class_notices_source_check check(source in ('Teacher','Academic Dept','ECORP'));
create or replace function private.prepare_class_notice() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or not private.can_teach(new.class_id) then raise exception 'Not authorized' using errcode='42501'; end if;
 new.author_id:=auth.uid();
 select full_name into strict new.author_name from public.profiles where id=auth.uid();
 select name into strict new.class_name from public.classes where id=new.class_id and archived_at is null;
 new.source:=case when private.is_admin() then 'ECORP'
   when exists(select 1 from public.branch_managers where manager_id=auth.uid()) then 'Academic Dept'
   else 'Teacher' end;
 new.created_at:=now();new.title:=btrim(new.title);new.body:=btrim(new.body);
 return new;
end;$$;
revoke all on function private.prepare_class_notice() from public,anon,authenticated;
-- Preserve existing INSERT column grants. Clients cannot submit source/author/time.
