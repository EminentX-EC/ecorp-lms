-- Aggregate feedback follows the same permission as the class feedback popup.
alter function private.teacher_dashboard_report() rename to teacher_dashboard_report_unfiltered;
revoke all on function private.teacher_dashboard_report_unfiltered() from public, anon, authenticated;

create function private.teacher_dashboard_report() returns jsonb
language sql stable security definer set search_path = '' as $$
  with report as materialized (select private.teacher_dashboard_report_unfiltered() as data)
  select data || jsonb_build_object('sessions', (
    select coalesce(jsonb_agg(
      case when private.actor_has(auth.uid(), 'feedback.view', (item->>'class_id')::uuid)
        then item else item || jsonb_build_object('feedback', 0) end
      order by ordinal
    ), '[]')
    from jsonb_array_elements(data->'sessions') with ordinality as session(item, ordinal)
  ))
  from report;
$$;

revoke all on function private.teacher_dashboard_report() from public, anon;
grant execute on function private.teacher_dashboard_report() to authenticated;
