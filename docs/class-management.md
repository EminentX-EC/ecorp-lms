# Class management — 3 December 2026

## Delivered UI

The existing Lưới/Danh sách toggle now switches between class cards and a true class-management table. Rows preserve current path/course/status/branch filters and use the shared table system. Four report tabs group class information/enrollment/progress, attendance/homework, care and check-in feedback. The tabs share the ReportTabs component and CSS with the Admin branch dashboard. Each table has one header row; tab changes only select existing client-side columns. Class code/course stays pinned at the left; the rest scrolls horizontally. Midterm/Final details remain inside each class.

The class list is cumulative operational data, unlike the Admin dashboard's selected reporting month. Formula names and meaning are preserved: active roster, occurrence-based absences/missing homework, valid denominator active×recorded teaching sessions. Chênh lệch means total enrollment seats minus active seats, not an initial-cohort snapshot. Missing=overdue unsubmitted or fully graded failed work; pending/open/locked do not count. The existing class overview helper supplies class-authorized counts through one report RPC, without answer keys. Care actor-role split and feedback resolved/noted remain — because historical source fields/workflows are unavailable. No substitutes or fabricated zeros.

A shared ClassControls dialog opens from the top Thêm lớp button, the management sidebar shortcut, card/horizontal-table ellipsis menus and the class-information sidebar heading. Fields: branch, immutable course version, class code, teacher, one of three time slots, one of two weekday sets and start date. Times/dates use Vietnam conventions. Existing classes with content/enrollments keep their course version. Ended classes expose deletion but metadata editing is disabled. The code reuses ECORP blue gradient dialog/header/fields, native labeled dropdowns, existing button styling and common responsive spacing.

Admin/QLCL class lists have quick actions Add class / Notifications / Assignments, then Notices. Teacher class creation/edit/deletion controls remain unavailable. Admin Assignments opens an actual read-only course-template catalog under Đào tạo, with scoped previews of existing template-backed class exercises. This does not add content-authoring tools or grant QLCL authoring rights. QLCL's shortcut uses their authorized class assignment flow.

## Persisted lifecycle

Migrations20261203071136 and20261203075916 are applied. New RPCs use private guarded implementations with public invoker wrappers. Management options return only allowed branches, course labels, registered teacher names/gender and scoped class metadata. Teachers may read reports of their assigned classes; only platform Admin and authorized branch managers may mutate class metadata. Both old and target branch scope are checked. Student/anon access to management writes is rejected.

Teaching_staff retains registered teacher identity after reassignment/removal of the final class. Initial rows are seeded from actual existing teacher assignments, excluding managers/Admin. The table has RLS, self/Admin read, no application write grants. Its presence grants no class access or authoring permission; those remain explicitly scoped. It lets the teacher dropdown and profile title remain correct when a teacher has zero classes.

Creation validates required IDs/date/allowed slots/day sets and checks normalized class-code uniqueness within a branch. Saves serialize on the selected teacher before rejecting overlaps with another active class on the same weekly days/time. Date ranges of future cohorts are not yet modeled, so this collision check conservatively considers other unended classes active until ended. Clients supply a fresh class UUID to make exact creation retries idempotent. Metadata revisions reject stale edits.

A new class copies the agreed session structure for its course version; conflicting per-class structures cause an atomic rejection. Current live course versions were checked for agreement. New dates follow the selected day set and time zone. Only centrally template-backed exercises are instantiated, with new question/answer-key identities, still locked. No submissions, earned points, feedback or attendance are copied. No arbitrary untemplated class exercise is copied. A version without an established session structure creates no implicit curriculum; course authoring is a separate flow.

Schedule edits preserve past sessions and every session already attached to an attendance window or opened assignment. Remaining future sessions are scheduled in Lesson order. Existing check-in times, opened homework deadlines and saved results are untouched. Multiple-teacher classes are rejected by the single-teacher editor rather than silently losing assignments.

Deletion marks deleted_at, archives availability and writes an audit entry; it does not delete any class/session/learning record. Live windows are cancelled atomically to prevent further check-in/absence generation. Deleted classes leave live lists and Admin aggregates; can_teach denies further class operations. Own historical enrollment data remains stored, while student live/profile lists exclude deleted classes. Revalidation updates related portal/class/profile routes. Database fixtures test mutation/cleanup with rollback; browser QA never creates, edits or deletes a real class.

## Shared right sidebar

sidebar-layout.css defines one clamp(280px,30%,420px) column and shared16px gap for Admin dashboard, staff class lists/details, Student dashboard and course pages. Equal28px outer desktop gutters (14px mobile) make the percentage resolve to identical widths. At≤1110px the layouts stack. Measured at1920px:415px for Admin dashboard/list/detail, QLCL, Teacher and Student.

## Verification

Webpack build and50 Node tests passed. SQL lifecycle suite passed before/after migration, including scope, template/session instantiation, retry, stale edits, no course swap after data, soft-delete history and live-window cleanup. Existing class-overview and Admin reporting SQL suites passed after the can_teach guard change. Security advisor has no new findings (existing private-answer-key no-policy info and leaked-password-protection warning remain).

Browser Admin/QLCL/Teacher/Student: report tabs/list headers, real rows, metadata defaults, edit course lock, delete confirmation, top/sidebar create forms, table edit/delete forms and the shared sidebar menu, assignment catalog, shell continuity and six viewport sizes1920→320 checked without page errors or document overflow. UI forms were cancelled; actual business records were not mutated for QA. No Netlify deployment result is assumed from local checks.

## Report tabs correction — 3 December 2026

Replaced the wide two-tier grouped table with four tabs matching the branch dashboard: Tình hình lớp, Chuyên cần & Bài tập, Chăm sóc học viên, Phản hồi. Class identity and row actions remain in every view. All prior columns retain their values/semantics, distributed among those tabs. Shared ReportTabs supplies styling, selected state, arrow/Home/End keys and accessible panel associations for both pages. This is a client-only display change; no schema, permission, report query or formula changed. Grid mode is unchanged.

Correction verification: production webpack build passed. Browser checked Dashboard/Class shared tab styles, all four class views and column/row alignment, fixed220px identity column, equal table position, keyboard navigation, responsive320–1440px and zero requests on report-tab changes. No page errors or document overflow.
