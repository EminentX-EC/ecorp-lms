-- Rollback-only ownership checks; no actual Storage bytes or user records persist.
begin;
insert into auth.users(id) values ('e1000000-0000-4000-8000-000000000001'),('e1000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"e1000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
insert into storage.objects(bucket_id,name) values ('avatars','e1000000-0000-4000-8000-000000000001/e2000000-0000-4000-8000-000000000001.webp');
do $$begin
 if (select count(*) from storage.objects where bucket_id='avatars')<>1 then raise exception 'Own avatar read failed';end if;
 begin
  insert into storage.objects(bucket_id,name) values ('avatars','e1000000-0000-4000-8000-000000000002/e2000000-0000-4000-8000-000000000001.webp');
  raise exception 'Cross-user insert allowed';
 exception when insufficient_privilege then null;end;
 begin
  insert into storage.objects(bucket_id,name) values ('avatars','e1000000-0000-4000-8000-000000000001/unsafe.svg');
  raise exception 'Invalid extension allowed';
 exception when insufficient_privilege then null;end;
 update storage.objects set name='e1000000-0000-4000-8000-000000000001/overwritten.webp' where bucket_id='avatars';
 if found then raise exception 'Avatar overwrite allowed';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"e1000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$begin
 if exists(select 1 from storage.objects where bucket_id='avatars') then raise exception 'Cross-user read allowed';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"e1000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
reset role;
set local role anon;
do $$begin
 if exists(select 1 from storage.objects where bucket_id='avatars') then raise exception 'Anonymous list allowed';end if;
 begin
  insert into storage.objects(bucket_id,name) values ('avatars','e1000000-0000-4000-8000-000000000001/anonymous.webp');
  raise exception 'Anonymous upload allowed';
 exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$begin
 if (select public from storage.buckets where id='avatars') then raise exception 'Avatar bucket must remain private';end if;
end $$;
rollback;
select 'account storage checks passed' as result;
