# Admin dashboard

Route `/admin`; login through `/` redirects platform admins here. Access is checked in both the server loader/action and guarded aggregate RPC. Teacher and learner requests are rejected, including direct calls to the private helper. No service key is used in this page.

The dashboard shares PortalShell, HomeBanner/CompactHeader, PortalSidebar, pill tabs, card surfaces and scrollbar tokens with the existing portal. The primary column contains filters, four equal statistic cards and the report table; a right sidebar contains care totals, attendance feedback and the shared NoticePanel, in that order. Sidebar stacks below reports on tablet/mobile. Tables match the class gradebook: blue header, blue/grey alternating rows, fixed first column and thin blue horizontal scrollbar. The canonical sidebar background resets all background properties for every role. Branch and tab changes use loaded data locally; month changes call a single server action without replacing the shell. Branch filtering narrows the existing report; branch rows are read-only and do not open detail panels. No branch-count chart, export button or care/feedback report shortcuts.

Menus: Dashboard, Lớp học (existing authorized class view), Hồ sơ, Đào tạo, Thông báo, Quản trị. Đào tạo and Quản trị remain disabled. Hồ sơ now opens the shared own-account profile at /admin/information; this is not a people directory. This does not implement authoring, fine-grained permission management or broadcast notifications.

## Data semantics

- Reporting month uses Asia/Ho_Chi_Minh, inclusive first instant and exclusive next-month boundary.
- Classes overlap the selected month based on starts_on/archived_at. Unknown start dates are included; new-class counts require a known start in the month.
- Sĩ số is enrollment seats, not deduplicated people or a starting-cohort snapshot. Enrollment status is current; the database does not yet contain historical monthly roster snapshots. Nghỉ / BL combines withdrawn and on_hold seats.
- Attendance and homework follow sessions dated in the reporting month. Actual closed, noncancelled windows establish taught non-Vlog sessions; calendar dates alone do not. Roster-at-open determines absences. Homework uses the existing authoritative outcome helper: overdue unsubmitted and fully graded failed work count as missing; pending/open/locked do not.
- Attention is active enrollments with at least two absences or missing homework in the month, counted once per class enrollment.
- % HV nghỉ and % HV thiếu BTVN follow the supplied sheet: class occurrences / (current active roster × recorded taught sessions), multiplied by100. Branch percentages average valid class percentages, and company percentages average valid branch percentages. Undefined denominators remain null. These are occurrence rates, not unique-student percentages.
- Care visits use record creation time. Attendance dissatisfaction uses corresponding check-in time. Independent aggregates avoid join multiplication.
- Original `<4`, QLCL CSHV, CSHV, TG CSHV and processed/noted feedback fields remain null: source semantics, actor-role snapshots or workflow storage are not available. Do not reinterpret satisfaction ratings or infer historic actor roles. Null renders —; it is not zero. Care total is labeled separately as Phiếu ghi nhận.
- The RPC returns aggregate counts and class codes/IDs only, without student names, contact details, answers or care notes.

Migration: `20261203040131_admin_dashboard_report.sql`, applied to development project. Rollback SQL test covers counts, no fanout, periods, empty branches, sheet ratios, unknown values, privacy and Admin/Teacher/Student/anon boundaries. Node tests cover company averages, null handling, month validation and Vietnam month boundary.

Verification: production webpack build and44 Node tests passed; SQL rollback suite passed before and after migration. Security advisor has no new findings (existing private answer-key no-policy info and leaked-password-protection warning remain). Browser results are recorded in START-HERE.md after final QA; Netlify deployment is not assumed from local checks.


## Layout revision — 3 December 2026

Applied installed UI UX Pro Max guidance for fluid/reflow layout, table-contained scrolling, touch spacing and inherited typography. All branch drilldown buttons/panels and obsolete styles are removed. Report tabs support arrow keys/Home/End and preserve the portal shell. Existing unknown metrics stay null, with no database or formula changes.

TeacherHome receives a server-derived management flag for platform admins and branch quality managers. Its sidebar displays only the shared NoticePanel in management mode; teacher schedules/care lists remain visible to teachers. Management class labels say Đang hoạt động rather than Đang dạy; personal teaching titles are not applied to manager/admin greetings. NoticePanel reuses the existing authorized feed, source chips and maximum-four newest policy; system authoring remains unchanged.

Latest dashboard/profile update: see shared-profiles.md. Admin uses the shared large banner and compact content spacing; visible report-title strip has been removed, while semantic headings remain available to screen readers.
