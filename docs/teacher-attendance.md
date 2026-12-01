# Teacher attendance and class UI

Implemented on develop, 1 December 2026. Hosted migrations: `20261201040843_teacher_attendance_and_presentation.sql` and `20261201041021_attendance_summary_invoker_wrapper.sql`.

Teacher Dashboard/card/filter/notice updates follow START-HERE.md. New gender/birth_year fields support the roster editor; display-name formatting is independent of stored names. Named synthetic teachers were assigned declared genders, existing demo branch renamed Cầu Giấy, two current class schedules stored and session timestamps aligned. Assignment deadlines, submissions and scores were not reset. Existing immutable curriculum versions remain unchanged; demo session Vlog flags are configured separately. New versions can set vlog_lessons on creation; new sessions snapshot those flags through a trigger.

## Attendance model

- attendance_windows: class/session, opened_at, closes_at exactly3h later, optional closed_at/cancelled, actor.
- attendance_window_members: eligible active enrollments at opening, with composite class foreign keys.
- attendance_records: one self-check per enrollment/session, linked to the eligible window member.
- RLS allows teachers to read assigned classes and students to read their own membership/records. No ordinary direct writes; all mutations validate actor/scope/time server-side.
- Opening/closing serialize by class advisory lock. Check-in holds a shared window/member lock against concurrent close/withdrawal. Repeated opening returns the same window; repeats never extend time. Two different lessons cannot be active together.
- Cancel retains present records but creates no missing records; natural expiry permits absence projection only for eligible members. Reopening naturally expired attendance is rejected. No window is opened for Vlog or an archived class.
- Stable read projections supply present/absent/pending/vlog to the existing class snapshot RPC. No fake attendance rows are inserted to display missing work. Dashboard uses the same attendance projection for absence counts.

Teacher popup and attendance tab are implemented. The student check-in API exists and is tested, but the student-facing attendance flow is intentionally deferred. Teacher grade/attendance tabs poll every20seconds while a window is active, stop at expiry and skip hidden-page polling. No unscoped realtime subscription or shared authenticated cache was added.

## Class views

All tables alternate blue/grey rows. Names remain fixed beside horizontally scrolling attendance/grade Lesson columns. Vlog labels replace the date in Vlog attendance headers. Red highlights apply to problematic cells only; an unstarted/pending session is not an absence. Old Mid/Final entry forms below the gradebook are removed; Test tab contains only two disabled visual cards. Roster edits are atomic and audited, preserving enrollment identity/history.

## Validation and limits

Production webpack build; 11 Node tests; 7 rollback SQL suites on disposable Docker. Attendance suite covers exact duration, repeated opening, one-window rule, cross-class read/open denial, Vlog defaults/exclusion, self-check idempotence, cancelled-window no-absence behavior, expiry, new learner eligibility, late check rejection, direct-write denial, anonymous execution denial, and demographic updates. Original grading/72h/publication suites continue to pass.

Actual local Next production HTTP against Supabase: both teacher Dashboards/schedules and all five class tabs pass; cross-class/student/anonymous requests denied. Sample lazy tab loads0.45–0.89seconds from Cloud, not a hosted Netlify benchmark. Browser source fixtures verify desktop/mobile Dashboard, table scroll, both dialogs and Test cards; fixture ticks do not write hosted attendance. Existing hosted opened_at values remain unchanged by verification. No hosted attendance checks were fabricated.

Netlify preview protection/callback settings are unchanged and live deployment remains unverified through the Cloud proxy. The supplied callback token was not opened, committed or added to documentation. Security advisor after both migrations shows only the pre-existing private answer-key policy info and password-protection warning, with no new exposed-definer warning.
