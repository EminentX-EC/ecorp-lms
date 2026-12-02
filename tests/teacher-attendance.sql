-- Teacher workspace integration: synthetic identities and all writes roll back.
begin;
insert into auth.users(id) select ('a1000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid from generate_series(1,4) i;
insert into public.profiles(id,full_name) select id,'Teacher workspace fixture' from auth.users where id::text like 'a1000000-%';
insert into public.branches(id,name) values('a2000000-0000-4000-8000-000000000001','Teacher workspace');
insert into public.course_versions(id,title,policy_id) values('a3000000-0000-4000-8000-000000000001','Workspace course','standard-v1');
insert into public.classes(id,branch_id,course_version_id,name) values
 ('a4000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','a3000000-0000-4000-8000-000000000001','Teacher workspace A'),
 ('a4000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000001','a3000000-0000-4000-8000-000000000001','Teacher workspace B');
insert into public.class_teachers values
 ('a4000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001'),
 ('a4000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000002');
insert into public.enrollments(id,class_id,student_id,status) values
 ('a5000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000003','active'),
 ('a5000000-0000-4000-8000-000000000002','a4000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000004','active');
insert into public.class_sessions(id,class_id,number,title,starts_at) values
 ('a6000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000001',1,'Lesson 1',now()),
 ('a6000000-0000-4000-8000-000000000002','a4000000-0000-4000-8000-000000000002',1,'Lesson 1',now());
insert into public.class_assignments(id,class_id,session_id,title) values
 ('a7000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000001','Workspace assignment'),
 ('a7000000-0000-4000-8000-000000000002','a4000000-0000-4000-8000-000000000002','a6000000-0000-4000-8000-000000000002','Workspace assignment');
insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points) values
 ('a8000000-0000-4000-8000-000000000001','a7000000-0000-4000-8000-000000000001',1,'written','Write a response',1),
 ('a8000000-0000-4000-8000-000000000002','a7000000-0000-4000-8000-000000000002',1,'written','Write a response',1);

insert into public.enrollments(id,class_id,student_id,status) values('a5000000-0000-4000-8000-000000000003','a4000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000004','active');
insert into public.class_sessions(id,class_id,number,title,starts_at,is_vlog) values
('a6000000-0000-4000-8000-000000000003','a4000000-0000-4000-8000-000000000001',3,'Vlog',now(),true),
('a6000000-0000-4000-8000-000000000004','a4000000-0000-4000-8000-000000000001',2,'Lesson 2',now(),false);
insert into public.course_versions(id,title,policy_id,vlog_lessons) values('a3000000-0000-4000-8000-000000000002','Vlog version fixture','standard-v1',array[3,6,9]);
insert into public.classes(id,branch_id,course_version_id,name) values('a4000000-0000-4000-8000-000000000003','a2000000-0000-4000-8000-000000000001','a3000000-0000-4000-8000-000000000002','Vlog class fixture');
insert into public.class_sessions(id,class_id,number,title,starts_at) values('a6000000-0000-4000-8000-000000000005','a4000000-0000-4000-8000-000000000003',3,'Configured Vlog',now());
do $$begin if not exists(select 1 from public.class_sessions where id='a6000000-0000-4000-8000-000000000005' and is_vlog) then raise exception 'Course Vlog configuration not copied';end if;end$$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001"}',true);
do $$declare w jsonb;again jsonb;begin
 w:=public.open_attendance('a4000000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000001');
 again:=public.open_attendance('a4000000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000001');
 if w->>'id'<>again->>'id' or (w->>'closes_at')::timestamptz-(w->>'opened_at')::timestamptz<>interval '3 hours' then raise exception 'Window changed/extended';end if;
 if (select count(*) from public.attendance_window_members where window_id=(w->>'id')::uuid)<>2 then raise exception 'Roster snapshot wrong';end if;
 begin perform public.open_attendance('a4000000-0000-4000-8000-000000000002','a6000000-0000-4000-8000-000000000002');raise exception 'Cross-class open allowed';exception when insufficient_privilege then null;end;
 begin perform public.open_attendance('a4000000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000003');raise exception 'Vlog open allowed';exception when raise_exception then if sqlerrm='Vlog open allowed' then raise;end if;end;
 begin perform public.open_attendance('a4000000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000004');raise exception 'Parallel lessons allowed';exception when raise_exception then if sqlerrm='Parallel lessons allowed' then raise;end if;end;
end$$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000002"}',true);
do $$begin
 if exists(select 1 from public.attendance_windows) then raise exception 'Cross-class SELECT leaked';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000003"}',true);
select public.check_in_with_feedback(id,3::smallint,2::smallint) from public.attendance_windows;
select public.check_in_with_feedback(id,3::smallint,2::smallint) from public.attendance_windows;
do $$begin if (select count(*) from public.attendance_records)<>1 then raise exception 'Duplicate check-in';end if;end$$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001"}',true);
select public.close_attendance(id) from public.attendance_windows;
do $$declare j jsonb;begin
 j:=public.teacher_class_panel('a4000000-0000-4000-8000-000000000001','attendance');
 if not exists(select 1 from jsonb_array_elements(j->'attendance') a where a->>'enrollment_id'='a5000000-0000-4000-8000-000000000001' and a->>'status'='present') then raise exception 'Closing lost check';end if;
 if exists(select 1 from jsonb_array_elements(j->'attendance') a where a->>'status'='absent') then raise exception 'Cancellation created absences';end if;
end$$;
select public.open_attendance('a4000000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000001');
reset role;
insert into auth.users(id) values('a1000000-0000-4000-8000-000000000005');
insert into public.profiles(id,full_name) values('a1000000-0000-4000-8000-000000000005','Late enrollment fixture');
insert into public.enrollments(id,class_id,student_id,status) values('a5000000-0000-4000-8000-000000000004','a4000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000005','active');
update public.attendance_windows set opened_at=now()-interval '4 hours',closes_at=now()-interval '1 hour' where not cancelled;
set local role authenticated;
do $$declare j jsonb;begin
 j:=public.teacher_class_panel('a4000000-0000-4000-8000-000000000001','attendance');
 if not exists(select 1 from jsonb_array_elements(j->'attendance') a where a->>'enrollment_id'='a5000000-0000-4000-8000-000000000003' and a->>'status'='absent') then raise exception 'No absence after deadline';end if;
 if exists(select 1 from jsonb_array_elements(j->'attendance') a where a->>'enrollment_id'='a5000000-0000-4000-8000-000000000004' and a->>'status'='absent') then raise exception 'New enrollment became retroactively absent';end if;
 if exists(select 1 from jsonb_array_elements(j->'attendance') a where a->>'session_id'='a6000000-0000-4000-8000-000000000003' and a->>'status'<>'vlog') then raise exception 'Vlog counted';end if;
 begin perform public.open_attendance('a4000000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000001');raise exception 'Expired window reopened';exception when raise_exception then if sqlerrm='Expired window reopened' then raise;end if;end;
end$$;
select public.update_student_details('a4000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000003','Edited student','0900000000','female',2004,'on_hold');
do $$begin if not exists(select 1 from public.profiles where id='a1000000-0000-4000-8000-000000000003' and gender='female' and birth_year=2004) then raise exception 'Demographics not saved';end if;end$$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000004"}',true);
do $$begin
 begin perform public.check_in_with_feedback(id,2::smallint,2::smallint) from public.attendance_windows where not cancelled;raise exception 'Late check accepted';exception when raise_exception then if sqlerrm='Late check accepted' then raise;end if;end;
 begin perform public.open_attendance('a4000000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000004');raise exception 'Student opened attendance';exception when insufficient_privilege then null;end;
 begin insert into public.attendance_records(enrollment_id,session_id,class_id,window_id) select 'a5000000-0000-4000-8000-000000000003',session_id,class_id,id from public.attendance_windows limit 1;raise exception 'Direct write accepted';exception when insufficient_privilege then null;end;
end$$;
reset role;
do $$begin if has_function_privilege('anon','public.open_attendance(uuid,uuid)','execute') or has_function_privilege('anon','public.check_in(uuid)','execute') then raise exception 'Anonymous function grant';end if;end$$;
rollback;
select 'teacher attendance passed' as result;
