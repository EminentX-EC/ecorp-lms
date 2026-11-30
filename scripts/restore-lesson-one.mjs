// Trusted-operator fixture generator. Bundle this entrypoint with esbuild first.
// Supply the 20 Reading answer indices on stdin; never send keys to the client.
import { readFileSync } from "node:fs";
import {
  lessonOneQuestions,
  lessonOneContent,
  lessonOneTemplateKey,
} from "../src/features/learning/lesson-one";
const answers = JSON.parse(readFileSync(0, "utf8"));
if (
  !Array.isArray(answers) ||
  answers.length !== 20 ||
  answers.some(
    (x, i) =>
      !Number.isInteger(x) ||
      x < 0 ||
      x >= (lessonOneQuestions[i].options?.length ?? 0),
  )
)
  throw new Error("Supply 20 validated Reading option indices");
const sql = (v) => "'" + String(v).replaceAll("'", "''") + "'";
console.log(`begin;
do $$declare cid uuid;tid uuid;vid uuid;aid uuid;qid uuid;row record;idx integer;begin
 perform pg_advisory_xact_lock(hashtext('ecorp-lesson-one-restore'));
 if exists(select 1 from public.audit_logs where event='lesson_one_restored_20261130') then return;end if;
 if (select count(*) from public.classes where branch_id=md5('ecorp-demo-20261130:branch')::uuid and archived_at is null)<>2 then raise exception 'Expected exactly two active fixture classes';end if;
 for row in select c.course_version_id,v.title from public.classes c join public.course_versions v on v.id=c.course_version_id where c.branch_id=md5('ecorp-demo-20261130:branch')::uuid group by c.course_version_id,v.title loop
   insert into public.courses(id,learning_path_id,name) values(md5('ecorp-course:'||row.title)::uuid,case when row.title='IELTS Foundation' then 'ielts' else 'communication' end,row.title) on conflict do nothing;
   insert into public.course_version_catalog values(row.course_version_id,md5('ecorp-course:'||row.title)::uuid) on conflict do nothing;
 end loop;
 update public.classes set name='S12049' where id=md5('ecorp-demo-20261130:class-1')::uuid;
 update public.classes set name='S12050' where id=md5('ecorp-demo-20261130:class-2')::uuid;
 update public.classes set name='S12046' where id=md5('ecorp-demo-20261130:class-3')::uuid;
 update public.classes set name='S12047' where id=md5('ecorp-demo-20261130:class-4')::uuid;
 update public.classes set name='S12048' where id=md5('ecorp-demo-20261130:class-5')::uuid;
 select course_version_id into vid from public.classes where id=md5('ecorp-demo-20261130:class-1')::uuid;
 tid:=md5('ecorp-lesson-template:'||${sql(lessonOneTemplateKey)})::uuid;
 insert into public.lesson_templates(id,course_version_id,template_key,title,content) values(tid,vid,${sql(lessonOneTemplateKey)},'Lesson 1 · Reading, Listening & Writing',${sql(JSON.stringify(lessonOneContent))}::jsonb);
 for cid in select id from public.classes where branch_id=md5('ecorp-demo-20261130:branch')::uuid and archived_at is null loop
   aid:=gen_random_uuid();
   insert into public.class_assignments(id,class_id,session_id,title,template_id) select aid,cid,s.id,'Lesson 1 · Reading, Listening & Writing',tid from public.class_sessions s where s.class_id=cid and s.number=1;
   if not found then raise exception 'Lesson 1 session missing';end if;
   for row in select * from jsonb_to_recordset(${sql(JSON.stringify(lessonOneQuestions))}::jsonb) as x(ui_key text,kind text,prompt text,options jsonb,max_points numeric,position integer) loop
     qid:=gen_random_uuid();
     insert into public.assignment_questions(id,assignment_id,position,kind,prompt,max_points,options,ui_key) values(qid,aid,row.position,row.kind,row.prompt,row.max_points,case when row.kind='quiz' then row.options else null end,row.ui_key);
     if row.kind='quiz' then idx:=(${sql(JSON.stringify(answers))}::jsonb->>(row.position-1))::integer;insert into private.answer_keys values(qid,idx);end if;
   end loop;
 end loop;
 insert into public.audit_logs(event,after_value) values('lesson_one_restored_20261130','{"questions_per_assignment":31,"submitted_work_created":false,"opened":false}'::jsonb);
end$$;
commit;`);
