-- Synthetic curriculum only. Accounts are provisioned separately with random credentials.
insert into public.branches(id,name) values('81000000-0000-4000-8000-000000000001','ECORP · Chi nhánh mẫu');
insert into public.course_versions(id,title,policy_id) values('82000000-0000-4000-8000-000000000001','English Foundation · Bản mẫu','standard-v1');
insert into public.curriculum_lessons(id,course_version_id,title) values('83000000-0000-4000-8000-000000000001','82000000-0000-4000-8000-000000000001','Everyday conversations');
insert into public.classes(id,branch_id,course_version_id,name) values('84000000-0000-4000-8000-000000000001','81000000-0000-4000-8000-000000000001','82000000-0000-4000-8000-000000000001','FOUNDATION-DEMO-01');
insert into public.class_sessions(id,class_id,curriculum_lesson_id,number,title,starts_at) values('85000000-0000-4000-8000-000000000001','84000000-0000-4000-8000-000000000001','83000000-0000-4000-8000-000000000001',1,'Everyday conversations','2026-11-10T18:30:00+07:00');
insert into public.class_assignments(id,class_id,session_id,title) values('86000000-0000-4000-8000-000000000001','84000000-0000-4000-8000-000000000001','85000000-0000-4000-8000-000000000001','Lesson 1 · Vocabulary & Writing');
insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points,options) values
 ('87000000-0000-4000-8000-000000000001','86000000-0000-4000-8000-000000000001',1,'quiz','Chọn câu chào phù hợp vào buổi sáng.',2,'["Good morning!","Good night!","Goodbye!"]'),
 ('87000000-0000-4000-8000-000000000002','86000000-0000-4000-8000-000000000001',2,'quiz','Hoàn thành câu: She ___ a teacher.',3,'["am","is","are"]'),
 ('87000000-0000-4000-8000-000000000003','86000000-0000-4000-8000-000000000001',3,'written','Viết 3–5 câu tiếng Anh để giới thiệu bản thân và thói quen học tập của bạn.',5,null);
insert into private.answer_keys(question_id,correct_option) values('87000000-0000-4000-8000-000000000001',0),('87000000-0000-4000-8000-000000000002',1);
