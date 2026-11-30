-- A learning path owns courses; classes still reference an immutable course
-- version. The mapping adds course identity without mutating saved versions.
create table public.learning_paths(id text primary key,name text not null unique);
insert into public.learning_paths values('ielts','IELTS'),('communication','Giao tiếp'),('toeic','TOEIC');
create table public.courses(id uuid primary key default gen_random_uuid(),learning_path_id text not null references public.learning_paths,name text not null,unique(learning_path_id,name));
create index courses_learning_path on public.courses(learning_path_id);
create table public.course_version_catalog(course_version_id uuid primary key references public.course_versions,course_id uuid not null references public.courses);
create index course_version_catalog_course on public.course_version_catalog(course_id);
create table public.lesson_templates(id uuid primary key default gen_random_uuid(),course_version_id uuid not null references public.course_versions,template_key text not null unique,title text not null,content jsonb not null check(jsonb_typeof(content)='object'));
create index lesson_templates_version on public.lesson_templates(course_version_id);
alter table public.class_assignments add column template_id uuid references public.lesson_templates;
create index class_assignments_template on public.class_assignments(template_id);
alter table public.assignment_questions add column ui_key text;
create unique index assignment_question_ui_key on public.assignment_questions(assignment_id,ui_key) where ui_key is not null;

do $$declare t text;begin foreach t in array array['learning_paths','courses','course_version_catalog','lesson_templates'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from public,anon,authenticated',t);execute format('grant select on public.%I to authenticated',t);end loop;end$$;
create policy paths_read on public.learning_paths for select to authenticated using((select auth.uid()) is not null);
create policy version_catalog_read on public.course_version_catalog for select to authenticated using(private.can_author() or exists(select 1 from public.classes c where c.course_version_id=course_version_catalog.course_version_id and private.can_access(c.id)));
create policy courses_catalog_read on public.courses for select to authenticated using(private.can_author() or exists(select 1 from public.course_version_catalog v join public.classes c on c.course_version_id=v.course_version_id where v.course_id=courses.id and private.can_access(c.id)));
create policy templates_read on public.lesson_templates for select to authenticated using(private.can_author() or exists(select 1 from public.class_assignments a where a.template_id=lesson_templates.id and (private.can_teach(a.class_id) or (a.opened_at is not null and private.can_access(a.class_id)))));
-- A class can only use a template from its own curriculum version.
create function private.check_assignment_template() returns trigger language plpgsql set search_path='' as $$begin
 if new.template_id is not null and not exists(select 1 from public.classes c join public.lesson_templates t on t.course_version_id=c.course_version_id where c.id=new.class_id and t.id=new.template_id) then raise exception 'Template belongs to a different course version' using errcode='23514';end if;return new;end$$;
revoke all on function private.check_assignment_template() from public,anon,authenticated;
create trigger assignment_template_version before insert or update of template_id,class_id on public.class_assignments for each row execute function private.check_assignment_template();

create function public.class_course_catalog() returns table(class_id uuid,class_name text,course_name text,learning_path text) language sql stable security invoker set search_path='' as $$
select c.id,c.name,coalesce(cr.name,v.title),lp.name from public.classes c join public.course_versions v on v.id=c.course_version_id left join public.course_version_catalog cv on cv.course_version_id=v.id left join public.courses cr on cr.id=cv.course_id left join public.learning_paths lp on lp.id=cr.learning_path_id where auth.uid() is not null and private.can_access(c.id);$$;
revoke all on function public.class_course_catalog() from public,anon;
grant execute on function public.class_course_catalog() to authenticated;

create or replace function public.my_student_information() returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object('full_name',p.full_name,'phone',p.phone,'classes',coalesce((
 select jsonb_agg(jsonb_build_object('id',e.id,'name',c.name,'status',e.status,'course',coalesce(cr.name,v.title),'learning_path',lp.name,
 'submitted_lessons',(select count(distinct a.session_id) from public.submissions s join public.class_assignments a on a.id=s.assignment_id where s.enrollment_id=e.id),
 'total_lessons',(select count(*) from public.class_sessions cs where cs.class_id=c.id)))
 from public.enrollments e join public.classes c on c.id=e.class_id join public.course_versions v on v.id=c.course_version_id left join public.course_version_catalog cv on cv.course_version_id=v.id left join public.courses cr on cr.id=cv.course_id left join public.learning_paths lp on lp.id=cr.learning_path_id
 where e.student_id=auth.uid()),'[]'::jsonb)) from public.profiles p where p.id=auth.uid();$$;
