# Teacher class overview

Implemented 2 December 2026 from the approved ECORP overview image. Opening a class now selects **Tổng quan**. Explicit grades/roster/attendance/test/assignment/care URLs remain supported. Existing tabs, account controls, exercises and exam placeholders are preserved.

## UI

The top enrollment strip displays total recorded enrollments, active learners, the inactive difference and homework/attendance attention count. Four equally sized cards display attendance, homework, care and check-in feedback. The follow-up list has six learners per page; on phones its rows become individual learner cards. Care opens the existing dialog with that learner selected and the full class selector available. Homework links switch the cached assignment tab.

Shared Inter typography stays15.5px/700 for grid titles,13px for main content,12px for supplementary content and25px for key statistics. The older “Tình hình bài tập” grid now uses13px body copy and12px links. Card shadows/gradients use the existing portal tokens. Tablet/phone layouts adapt without horizontal document overflow; each desktop row and all four cards share balanced dimensions. The portal sidebar remains mounted.

## Data and exact meanings

`teacher_class_panel(cid,'overview')` returns the lightweight authorized roster envelope plus one aggregated overview. A private STABLE helper checks authenticated class/branch/Admin scope before reading only that class. Assignment outcomes and attendance are materialized once inside the query; there is no RPC per grid/student, no answer payload, no grade recalculation and no new data cache across users. Existing class/date/enrollment indexes support the selected-class reads.

- **Tổng ghi danh** is the number of distinct enrollment records for the class, including inactive history. It is deliberately not labelled “Ban đầu”: the database has no historical initial-cohort snapshot. “Đang học” is active status. Their difference is broken down as on-hold/withdrawn/completed, not automatically described as dropouts.
- **Cần chú ý** counts active learners once when they have missing homework or at least two absences. Class-level35% attention thresholds elsewhere remain unchanged.
- Attendance participation uses active learners' present/(present+absent) records. Pending and Vlog cells are excluded. No recorded observations gives —, not0%.
- **Thiếu bài tập** combines overdue unsubmitted work and fully graded work below the existing50%-correct-Questions threshold. Pending manual grading, unopened assignments and still-open unsubmitted work are excluded. It is split into “chưa làm” and “chưa đạt”. Late qualifying work clears the failure through the existing outcome function.
- Homework completion ring uses completed/(all required active-learner assignment instances minus locked instances). The submitted/pending/missing quantities remain separate.
- Care visit totals count actual saved forms. A form with any dissatisfied rating counts once, even if multiple questions are dissatisfied. Coverage counts distinct currently active enrollments. Author badges use recorded author names, not guessed historical roles; old forms do not store the actor's role at the time of care.
- Check-in teacher/ECORP dissatisfaction counts are separate from care satisfaction. The follow-up list includes active learners with homework/absence issues or dissatisfied feedback/care. Its count can exceed the homework/attendance-only attention statistic; a learner appears once with multiple reason badges.
- Route card shows total planned sessions split into teaching and Vlog. Recorded teaching counts distinct non-Vlog sessions with an elapsed non-cancelled attendance window. Future schedules alone do not prove teaching occurred. There is no Vlog-completion record yet, so its completed count is — rather than fabricated0. This card is a snapshot and refreshes with the class page; it does not claim that elapsed calendar dates mean completed sessions.

No class funds, start/end projections, missed-check-in-session count, speculative “handled” state or new exam score workflow were added. Parent fields remain outside this change.

## Refresh and permissions

Overview joins the existing attendance polling while a window is live, pausing for hidden documents/open dialogs. Care saves invalidate the cached overview; homework resets invalidate overview/grades/assignments; roster changes invalidate all class panels. Sidebar/banner remain in the shared portal layout. No new mutation permissions were introduced.

Migration `20261202130017_teacher_class_overview.sql` is applied and matches hosted history. The public entry point remains SECURITY INVOKER; guarded private helpers do privileged aggregation. Anonymous, student and unrelated-teacher access is denied.

## Verification

- Webpack production build and TypeScript passed. All34Node tests passed, including overview defaults, existing deep links, bounded/empty percentages and teaching/Vlog distinctions.
- Hosted rollback `tests/class-overview.sql` passed enrollment-history differences, empty classes, failed+missing versus pending/open/locked homework, one count per dissatisfied care form, attendance/Vlog, feedback, payload size scope and authorization. Existing teacher-tab-snapshot regression passed. No real learner work/feedback was created.
- Authenticated Chromium against hosted read-only data passed1680/1440/1280/1024/768/390/320px: balanced card widths/heights,15.5px grid titles,13px old homework copy, no horizontal document overflow, cached tab return and same sidebar node, no page errors.
- Isolated populated fixture tested13 learners, six-per-page navigation, long names, all four card heights, selected learner/full selector in care popup and mobile learner cards/action links, no page errors. Fixture values were not stored in Supabase.
- Security advisor added no findings. Netlify deployment has not been verified.

The requested UI UX Pro Max skill was not available in either skill catalog or the searched Cloud filesystem. This implementation follows the approved image and existing ECORP design rules; it does not claim to have applied an unavailable skill.
