-- Link new session-specific care records without editing existing immutable forms.
create table private.teacher_session_care (
  record_id uuid primary key references public.student_care_records(id),
  session_id uuid not null references public.class_sessions(id)
);
alter table private.teacher_session_care enable row level security;
revoke all on private.teacher_session_care from public, anon, authenticated;

create function private.record_teacher_session_care(
  cid uuid, sid uuid, eid uuid, nonce uuid, answers smallint[], comment_text text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  care_id uuid;
  prior_session uuid;
  replay boolean;
begin
  if actor is null or nonce is null or private.staff_role(actor) <> 'teacher'
     or not private.can_teach(cid) or not private.actor_has(actor, 'care.create', cid) then
    raise exception 'Không có quyền ghi chăm sóc theo buổi' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.class_sessions s
    join public.attendance_windows w on w.session_id = s.id and w.class_id = s.class_id
    where s.id = sid and s.class_id = cid and not s.is_vlog
      and not w.cancelled and w.closes_at <= now()
  ) then
    raise exception 'Buổi dạy chưa được ghi nhận' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(actor::text || nonce::text, 4));
  perform 1 from public.enrollments where id = eid and class_id = cid for update;
  select exists (
    select 1 from public.student_care_records where actor_id = actor and request_id = nonce
  ) into replay;
  care_id := private.record_student_care(cid, eid, nonce, answers, comment_text);
  if replay then
    select session_id into prior_session from private.teacher_session_care where record_id = care_id;
    if prior_session is distinct from sid then
      raise exception 'Mã phiếu đã được sử dụng' using errcode = '22023';
    end if;
  else
    insert into private.teacher_session_care(record_id, session_id) values (care_id, sid);
  end if;
  return care_id;
end;
$$;

create function public.record_teacher_session_care(
  cid uuid, sid uuid, eid uuid, nonce uuid, answers smallint[], comment_text text
) returns uuid
language sql security invoker set search_path = '' as $$
  select private.record_teacher_session_care(cid, sid, eid, nonce, answers, comment_text);
$$;

revoke all on function private.record_teacher_session_care(uuid,uuid,uuid,uuid,smallint[],text),
  public.record_teacher_session_care(uuid,uuid,uuid,uuid,smallint[],text) from public, anon;
grant execute on function private.record_teacher_session_care(uuid,uuid,uuid,uuid,smallint[],text),
  public.record_teacher_session_care(uuid,uuid,uuid,uuid,smallint[],text) to authenticated;

-- One scoped read for the three reporting periods. No mutation or per-class browser requests.
create function private.teacher_dashboard_report() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  local_now timestamp := now() at time zone 'Asia/Ho_Chi_Minh';
  week_start date := date_trunc('week', local_now)::date;
  month_start date := date_trunc('month', local_now)::date;
  from_day date := least(week_start - 7, month_start);
  to_day date := greatest(week_start + 7, (month_start + interval '1 month')::date);
  from_ts timestamptz := from_day::timestamp at time zone 'Asia/Ho_Chi_Minh';
  to_ts timestamptz := to_day::timestamp at time zone 'Asia/Ho_Chi_Minh';
  result jsonb;
begin
  if actor is null or not private.account_active(actor) or private.staff_role(actor) <> 'teacher' then
    raise exception 'Không có quyền xem dashboard giáo viên' using errcode = '42501';
  end if;

  with scope as materialized (
    select c.id, c.name as code, lp.name as track,
      private.actor_has(actor, 'attendance.view', c.id) as can_attend,
      private.actor_has(actor, 'assignment.view', c.id) as can_assignments,
      private.actor_has(actor, 'grades.view', c.id) as can_grade,
      private.actor_has(actor, 'care.view', c.id) as can_care,
      private.actor_has(actor, 'care.create', c.id) as can_record
    from public.classes c
    left join public.course_version_catalog cc on cc.course_version_id = c.course_version_id
    left join public.courses course on course.id = cc.course_id
    left join public.learning_paths lp on lp.id = course.learning_path_id
    where c.deleted_at is null and c.archived_at is null and private.can_teach(c.id)
      and private.actor_has(actor, 'report.view', c.id)
  ),
  sessions as materialized (
    select s.id, s.class_id, s.starts_at, s.number,
      (s.starts_at at time zone 'Asia/Ho_Chi_Minh')::date as day,
      c.can_attend, c.can_assignments, c.can_grade, c.can_care,
      w.id as closed_window
    from public.class_sessions s
    join scope c on c.id = s.class_id
    left join lateral (
      select w.id from public.attendance_windows w
      where w.session_id = s.id and w.class_id = s.class_id
        and not w.cancelled and w.closes_at <= now()
      order by w.closes_at desc, w.id limit 1
    ) w on true
    where not s.is_vlog and s.starts_at >= from_ts and s.starts_at < to_ts
  ),
  attendance_members as materialized (
    select s.id as sid, m.enrollment_id, r.enrollment_id is not null as present
    from sessions s join public.attendance_window_members m on m.window_id = s.closed_window
    left join public.attendance_records r on r.session_id = s.id and r.enrollment_id = m.enrollment_id
  ),
  attendance as (
    select sid, count(*) as expected, count(*) filter (where present) as present,
      coalesce(jsonb_agg(enrollment_id) filter (where not present), '[]') as absent
    from attendance_members group by sid
  ),
  feedback as (
    select s.id as sid, count(*) as negative
    from sessions s join public.attendance_feedback f on f.session_id = s.id
    where s.can_attend and (f.teacher_rating = 1 or f.ecorp_rating = 1)
    group by s.id
  ),
  care_visits as materialized (
    select r.class_id, r.enrollment_id,
      (r.created_at at time zone 'Asia/Ho_Chi_Minh')::date as day,
      coalesce(link.session_id, inferred.id) as sid
    from public.student_care_records r join scope c on c.id = r.class_id and c.can_care
    left join private.teacher_session_care link on link.record_id = r.id
    left join sessions linked on linked.id = link.session_id
    -- Older class-level records count toward the per-session target only when
    -- exactly one completed teaching session matches their local recording date.
    left join lateral (
      select (array_agg(s.id))[1] as id
      from sessions s
      where s.class_id = r.class_id and s.closed_window is not null
        and s.day = (r.created_at at time zone 'Asia/Ho_Chi_Minh')::date
      having count(*) = 1
    ) inferred on link.session_id is null
    where r.actor_id = actor and ((r.created_at >= from_ts and r.created_at < to_ts) or linked.id is not null)
  ),
  session_care as (
    select sid, count(*) as visits, count(distinct enrollment_id) as students
    from care_visits where sid is not null group by sid
  ),
  homework as materialized (
    select s.id as sid, m.enrollment_id, a.due_at, sub.id as submission,
      o.status, o.correct_questions, o.total_questions,
      case when o.status in ('completed','not_completed') and sub.id is not null
        then (select sum(sa.earned_points) * 10 / nullif(sum(sa.max_points), 0)
              from public.submission_answers sa where sa.submission_id = sub.id) end as score
    from sessions s join public.class_assignments a on a.session_id = s.id and a.class_id = s.class_id
    join lateral (
      select m.enrollment_id from attendance_members m where m.sid = s.id
      union all
      select e.id from public.enrollments e where s.closed_window is null and e.class_id = s.class_id and e.status = 'active'
    ) m on true
    left join public.submissions sub on sub.assignment_id = a.id and sub.enrollment_id = m.enrollment_id
    cross join lateral private.assignment_outcome(a.id, m.enrollment_id) o
    where s.can_assignments and s.can_grade and a.opened_at is not null
  ),
  homework_report as (
    select sid, count(*) as expected, count(submission) as submitted, count(score) as scored, sum(score) as points,
      coalesce(jsonb_agg(distinct enrollment_id) filter (where status = 'not_completed'), '[]') as missing,
      sum(correct_questions) as correct, sum(total_questions) as questions,
      bool_and(submission is not null and score is not null or submission is null and due_at <= now()) as resolved
    from homework group by sid
  )
  select jsonb_build_object(
    'week', week_start, 'month', month_start,
    'classes', coalesce((select jsonb_agg(to_jsonb(c) order by c.code, c.id) from scope c), '[]'),
    'care', coalesce((
      select jsonb_agg(to_jsonb(cv)) from (
        select class_id, day, count(*) as visits
        from care_visits where day >= from_day and day < to_day group by class_id, day
      ) cv
    ), '[]'),
    'sessions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'class_id', s.class_id, 'day', s.day, 'number', s.number,
        'taught', s.closed_window is not null,
        'present', case when s.can_attend then att.present end,
        'expected', case when s.can_attend then att.expected end,
        'absent', case when s.can_attend then coalesce(att.absent, '[]') else '[]'::jsonb end,
        'feedback', coalesce(f.negative, 0),
        'homework_expected', hw.expected, 'homework_submitted', hw.submitted,
        'homework_scored', hw.scored, 'homework_points', hw.points, 'missing', coalesce(hw.missing, '[]'),
        'visits', case when s.can_care then coalesce(sc.visits, 0) end,
        'students_cared', case when s.can_care then coalesce(sc.students, 0) end,
        'reward', case
          when not s.can_attend or not s.can_assignments or not s.can_grade
            or s.closed_window is null or coalesce(att.expected, 0) = 0
            or coalesce(hw.questions, 0) = 0 or not coalesce(hw.resolved, false) then null
          when att.present::numeric * 100 >= att.expected::numeric * 80
            and hw.correct::numeric * 100 > hw.questions::numeric * 80 then 50000
          else 0 end
      ) order by s.starts_at, s.id)
      from sessions s left join attendance att on att.sid = s.id
      left join feedback f on f.sid = s.id left join session_care sc on sc.sid = s.id
      left join homework_report hw on hw.sid = s.id
    ), '[]')
  ) into result;
  return result;
end;
$$;

create function public.teacher_dashboard_report() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select private.teacher_dashboard_report();
$$;

revoke all on function private.teacher_dashboard_report(), public.teacher_dashboard_report() from public, anon;
grant execute on function private.teacher_dashboard_report(), public.teacher_dashboard_report() to authenticated;
