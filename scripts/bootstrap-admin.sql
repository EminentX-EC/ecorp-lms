-- Trusted operator only, after inviting and verifying the intended Admin.
-- psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -v admin_email='verified@example.com' -f scripts/bootstrap-admin.sql
begin;
select set_config('ecorp.bootstrap_email', :'admin_email', true);
do $$declare uid uuid;begin
 select id into uid from auth.users where lower(email)=lower(current_setting('ecorp.bootstrap_email')) and email_confirmed_at is not null;
 if uid is null then raise exception 'A verified Auth account is required; invite and activate it first';end if;
 insert into public.profiles(id,full_name) values(uid,'ECORP Admin') on conflict(id) do nothing;
 insert into public.platform_admins(user_id) values(uid) on conflict(user_id) do nothing;
 insert into public.audit_logs(actor_id,event,entity_id) values(uid,'admin_bootstrapped',uid);
end$$;
commit;
