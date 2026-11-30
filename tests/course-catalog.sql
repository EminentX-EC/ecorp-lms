begin;
insert into auth.users(id) select ('99111111-1111-4111-8111-'||lpad(i::text,12,'0'))::uuid from generate_series(1,3)i;
insert into public.profiles(id,full_name) select id,'Catalog fixture' from auth.users where id::text like '99111111-%';
insert into public.branches values('99222222-2222-4222-8222-000000000001','Catalog fixture');
insert into public.course_versions(id,title,policy_id) values('99333333-3333-4333-8333-000000000001','Catalog IELTS','standard-v1'),('99333333-3333-4333-8333-000000000002','Catalog Communication','standard-v1');
insert into public.courses values('99444444-4444-4444-8444-000000000001','ielts','Catalog IELTS'),('99444444-4444-4444-8444-000000000002','communication','Catalog Communication');
insert into public.course_version_catalog values('99333333-3333-4333-8333-000000000001','99444444-4444-4444-8444-000000000001'),('99333333-3333-4333-8333-000000000002','99444444-4444-4444-8444-000000000002');
insert into public.classes(id,branch_id,course_version_id,name) values('99555555-5555-4555-8555-000000000001','99222222-2222-4222-8222-000000000001','99333333-3333-4333-8333-000000000001','S-CATALOG-01'),('99555555-5555-4555-8555-000000000002','99222222-2222-4222-8222-000000000001','99333333-3333-4333-8333-000000000002','S-CATALOG-02');
insert into public.class_teachers values('99555555-5555-4555-8555-000000000001','99111111-1111-4111-8111-000000000001');
insert into public.enrollments(class_id,student_id) values('99555555-5555-4555-8555-000000000001','99111111-1111-4111-8111-000000000002'),('99555555-5555-4555-8555-000000000002','99111111-1111-4111-8111-000000000003');
insert into public.class_sessions(id,class_id,number,title,starts_at) values('99666666-6666-4666-8666-000000000001','99555555-5555-4555-8555-000000000001',1,'Catalog lesson',now()),('99666666-6666-4666-8666-000000000002','99555555-5555-4555-8555-000000000002',1,'Other lesson',now());
insert into public.lesson_templates values('99777777-7777-4777-8777-000000000001','99333333-3333-4333-8333-000000000001','catalog-fixture','Fixture template','{}');
do $$begin
 begin insert into public.class_assignments(class_id,session_id,title,template_id) values('99555555-5555-4555-8555-000000000002','99666666-6666-4666-8666-000000000002','Invalid version','99777777-7777-4777-8777-000000000001');raise exception 'FAIL wrong template version';exception when check_violation then null;end;
end$$;
insert into public.class_assignments(id,class_id,session_id,title,template_id) values('99888888-8888-4888-8888-000000000001','99555555-5555-4555-8555-000000000001','99666666-6666-4666-8666-000000000001','Catalog assignment','99777777-7777-4777-8777-000000000001');
insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points,options,ui_key) values('99999999-9999-4999-8999-000000000001','99888888-8888-4888-8888-000000000001',1,'quiz','Fixture',1,'["A","B"]','read1');
insert into private.answer_keys values('99999999-9999-4999-8999-000000000001',0);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"99111111-1111-4111-8111-000000000002"}',true);
do $$begin
 if (select count(*) from public.class_course_catalog())<>1 or not exists(select 1 from public.class_course_catalog() where class_name='S-CATALOG-01' and course_name='Catalog IELTS' and learning_path='IELTS') then raise exception 'FAIL course hierarchy or class scope';end if;
 if exists(select 1 from public.lesson_templates where template_key='catalog-fixture') then raise exception 'FAIL unopened template leaked';end if;
 begin perform 1 from private.answer_keys;raise exception 'FAIL private key leaked';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"99111111-1111-4111-8111-000000000001"}',true);
select public.open_assignment('99888888-8888-4888-8888-000000000001');
select set_config('request.jwt.claims','{"sub":"99111111-1111-4111-8111-000000000002"}',true);
do $$begin if not exists(select 1 from public.lesson_templates where template_key='catalog-fixture') then raise exception 'FAIL opened template inaccessible';end if;end$$;
select set_config('request.jwt.claims','{"sub":"99111111-1111-4111-8111-000000000003"}',true);
do $$begin
 if exists(select 1 from public.lesson_templates where template_key='catalog-fixture') then raise exception 'FAIL cross-class template leaked';end if;
 if exists(select 1 from public.class_course_catalog() where class_name='S-CATALOG-01') then raise exception 'FAIL cross-class catalog leaked';end if;
end$$;
reset role;
rollback;
select 'course-catalog: hierarchy, template version, opening and RLS boundaries passed' as result;
