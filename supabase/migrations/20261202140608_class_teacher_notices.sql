alter table public.classes add column starts_on date;
update public.classes set starts_on='2026-11-30' where id in ('c9afed63-77f7-7fe4-94cf-8ac67e8deae5','ea00bc10-7bf9-b9ac-5ac3-cf972bf25572');
create table public.class_notices (
 id uuid primary key default gen_random_uuid(),
 class_id uuid not null references public.classes(id),
 author_id uuid not null references public.profiles(id),
 author_name text not null,
 class_name text not null,
 title text not null check(char_length(btrim(title)) between 1 and 160),
 body text not null check(char_length(btrim(body)) between 1 and 5000),
 created_at timestamptz not null default now()
);
create index class_notices_class_created on public.class_notices(class_id,created_at desc,id desc);
create index class_notices_author on public.class_notices(author_id);
alter table public.class_notices enable row level security;
revoke all on public.class_notices from anon,authenticated;
grant select on public.class_notices to authenticated;
grant insert(id,class_id,title,body) on public.class_notices to authenticated;
create policy class_notices_read on public.class_notices for select to authenticated using(private.can_access(class_id));
create policy class_notices_create on public.class_notices for insert to authenticated with check(author_id=(select auth.uid()) and private.can_teach(class_id) and exists(select 1 from public.classes c where c.id=class_id and c.archived_at is null));
create function private.prepare_class_notice() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or not private.can_teach(new.class_id) then raise exception 'Not authorized' using errcode='42501'; end if;
 new.author_id:=auth.uid();
 select full_name into strict new.author_name from public.profiles where id=auth.uid();
 select name into strict new.class_name from public.classes where id=new.class_id and archived_at is null;
 new.created_at:=now();new.title:=btrim(new.title);new.body:=btrim(new.body);
 return new;
end;$$;
revoke all on function private.prepare_class_notice() from public,anon,authenticated;
create trigger prepare_class_notice before insert on public.class_notices for each row execute function private.prepare_class_notice();
