-- Rollback-only integration check. Requires two enabled students.
begin;
do $$
declare learners uuid[];
begin
  select array_agg(id) into learners from (
    select id from public.profiles where private.account_active(id)
      and private.staff_role(id)='student' order by id limit 2
  ) s;
  if coalesce(cardinality(learners),0)<2 then raise exception 'Two students required'; end if;
  perform set_config('request.jwt.claim.sub',learners[1]::text,true);
  perform set_config('test.other_student',learners[2]::text,true);
end $$;
set local role authenticated;
do $$
declare ticket uuid; marker text := 'system:' || gen_random_uuid()::text;
begin
  insert into public.student_support_requests(category,subject,message)
    values ('lesson','Kiểm tra','Kiểm tra quyền truy cập') returning id into ticket;
  insert into public.student_notice_reads(notice_key) values(marker),(marker)
    on conflict(student_id,notice_key) do nothing;
  if (select count(*) from public.student_notice_reads where notice_key=marker)<>1
    or not exists(select 1 from public.student_support_requests where id=ticket)
    then raise exception 'Student cannot retrieve own records'; end if;
  perform jsonb_array_length(public.student_dashboard_stats());
  perform set_config('request.jwt.claim.sub',current_setting('test.other_student'),true);
  if exists(select 1 from public.student_support_requests where id=ticket)
    or exists(select 1 from public.student_notice_reads where notice_key=marker)
    then raise exception 'Student data leaked'; end if;
end $$;
select true as student_workspace_ok;
rollback;
