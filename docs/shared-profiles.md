# Shared profiles — 3 December 2026

`ProfileIdentity` and `ProfilePersonal` are shared across Learner, Teacher, QLCL and Admin. Avatar/password controls retain their existing authenticated implementation. Learner self-attendance remains inside the shared account actions. A visible Chức danh row and identity label derive from persisted role relationships via the display-only profileRole helper: Admin, QLCL, Teacher, Học viên. Admin takes precedence over branch management, then teaching assignments. This does not add, change or grant permissions, and it does not invent a receptionist role.

StaffProfile is the shared teacher/management page. `/admin/information` requires platform-admin authorization; the Admin Hồ sơ menu is now enabled and opens this own-account profile. Old `/teacher/information` admin links redirect to it. This is not a user directory. QLCL and Teacher continue using `/teacher/information`; learners use `/information`.

Management profiles use all classes within the existing server-authorized workspace scope. Their two 50/50 statistic cards show current unarchived class count and distinct active students of those current classes. Ended classes and inactive enrollment statuses are excluded from these two counts. Labels say Lớp đang chạy and Học viên đang học. Teacher lifetime statistics remain unchanged and restricted to their own teaching assignments.

The management middle card replaces Lớp đang dạy with Chăm sóc & Điểm danh. It lists three current scoped classes per page and links each to the existing care and attendance tabs. It creates no new care/check-in records or new staff check-in permission. Management shortcuts no longer describe them as teachers or advertise a personal grading workload.

Profiles respond to available container width, including an expanded sidebar: below680px of content width, bottom cards stack instead of forcing narrow columns. Personal data, account actions, Inter typography, course-track colors, artwork and existing card surfaces remain shared.

Dashboard update in the same change: Admin uses the existing large HomeBanner and shared home background. Main content keeps12px top clearance; no extra visible report heading. Sidebar order is Care, Feedback, Notices. Dashboard statistic values increase25→28px, while card vertical padding shrinks16→12px. Other roles' statistic sizes are preserved.

Validation: webpack production build,45 Node tests including role-title precedence, and browser checks recorded in START-HERE.md. No schema migrations, role changes or business-data writes.

Supplemental browser checks confirmed the management care shortcut reaches the persisted class care tab and QLCL/learners receive404 at the Admin profile route. One initial fresh-login attempt returned to login; a single retry completed these checks. The authentication implementation was not changed.
