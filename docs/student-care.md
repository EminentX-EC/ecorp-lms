# Teacher workspace and immutable student care — 1 December 2026

## Navigation and UI

Teacher Dashboard owns class filtering/listing; the duplicate Classes menu is removed. `/teacher/classes` redirects to `/teacher` and preserves the supported assignments shortcut. Existing class-detail URLs remain valid; Dashboard stays selected inside a class.

`PortalSidebar` is shared by Student/Teacher. It retains the existing 76/240px widths, ECORP branding, Inter and bottom collapse control. It ports the MIT-licensed Lucian #040 rail motion (600ms spring width, staggered labels, 500ms moving selection). A 100ms mouse-intent delay opens a collapsed rail temporarily over the content; leaving closes the preview. Keyboard focus also previews; Tab/Enter and arrow/Home/End navigation work. Clicking the toggle pins expansion and animates the content offset. Resize is not animated. Reduced-motion disables these transitions. Mobile retains the existing bottom navigation; no hover is required. The application currently has no dark-theme mode; no new global theme is introduced.

Teacher Information uses the shared student profile surfaces, role badge, personal-details layout, account controls and illustration. Its overview has two equal gradient cards: lifetime assigned classes and distinct students across those classes, including ended classes. Branch-wide visibility does not contribute to personal teaching totals. Teaching classes retain three-per-page pagination. Dashboard/profile class rows share the same teacher track palette (IELTS pale blue, communication pale green, TOEIC pale red).

The former disabled Care grid below grades becomes Assignment overview. Its submitted/total/pending counts are computed by a small guarded database aggregate, without loading response bodies; totals count active enrollments across opened assignments. The Attendance and Attention grids remain, with spacing below title icons. Quick action Care opens the Care tab. Announcement reading remains in its existing grid.

## Care form and history

Care is available for any enrollment, independently of warnings. A heart/hand icon next to each gradebook name has the tooltip/accessible label “Chăm sóc học viên”. Warning-list links open the class Care tab and a form preselected to that enrollment. The tab also has Add record and a class-student filter.

The native modal uses a sticky blue gradient header, ECORP raised fields/choices, Cancel/Save, keyboard Escape/focus handling and a scrollable 90dvh container. Five required version-1 ratings (3 very satisfied / 2 satisfied / 1 dissatisfied): teaching expertise, delivery, attention, enthusiasm, and **Về ECORP**. Notes are optional, maximum 4000 characters. Never reorder/reinterpret v1 ratings when extending the form; introduce a new version/mapping.

History is read-only, one row per visit: student, caregiver, visit number, Vietnam date/time, five ratings and expandable notes. Student-name filtering and 20-row server pagination remain class-scoped. Rows alternate pale blue/grey; student names stay fixed during horizontal scroll. Saving refreshes only mounted care history, not the entire layout or other class tabs. A refresh control reads newer entries from other caregivers without clearing the selected student filter. A request ID persists while retrying the same form.

## Data and permissions

Migration `20261201111050_immutable_student_care` was generated with CLI migration-new, applied hosted, and the filename matched to the actual migration-history version. It adds `student_care_records`, private guarded helpers and a public invoker RPC. It also augments the existing invoker class-panel wrapper with assignment counts, preserving its attendance/grade contracts.

- Teachers and QLCL use the existing class/branch teaching scope. Teachers read all care records for their assigned classes, including another caregiver's entries; managers read their branches. Admin's existing access is retained.
- Reception/branch staff have no implicit care grant. Delegation UI/permissions remain a future extension and must not grant unrelated teaching/grading powers.
- Actor ID/name and time are server-derived. The RPC validates class/enrollment membership, five ratings, notes and UUID request ID; it serializes visit numbering using an enrollment lock. Same-actor request retries return the same record and reject a different payload.
- Direct authenticated inserts are revoked; writes go through the guarded RPC. RLS controls reads. UPDATE/DELETE/TRUNCATE are revoked, and an ALWAYS statement trigger rejects those operations even in privileged DML tests. There is no edit/delete action or Admin exception. Corrections are new records. Database schema owners can still change schema through future migrations; that is not an application editing path.
- Enrollment/class/author foreign keys restrict deletion; creation adds an audit event. Learner display names come from the roster; stored care answers, author snapshot and visit metadata do not change.

## Verification

- Production webpack build and 13 Node tests pass.
- Eight rollback SQL suites pass on the disposable PostgreSQL database. New `tests/student-care.sql` checks teacher/manager/Admin/shared-author history, other-class/other-branch/student/ungranted-staff/anonymous denial, invalid ratings/membership, nonce retry/reuse, visit numbering/audit, direct insert denial and immutable update/delete/truncate. The care suite also passes hosted in a transaction that rolls back.
- Security advisor before/after: no new findings (existing private answer-key policy info and leaked-password-protection warning unchanged).
- Authenticated Chromium against production Next + hosted Supabase reads: duplicate menu removed, legacy redirect, persistent shell, hover 76→240 with fixed content offset, keyboard preview, reduced motion, gradebook care icon, selected-student deep link, required questions, shortcut/tab, filtering, desktop/mobile.
- Isolated UI fixture with synthetic in-memory actions checks successful save, transport-error retry with unchanged request ID, table refresh, read-only notes, filtering and pagination. This is UI verification, not a claim that a browser save was committed hosted.
- No test care records were committed to the hosted project. Hosted Netlify deployment itself has not been reverified from Cloud. SQL suite verifies persisted writes under rollback; the real browser form was filled/cancelled, not submitted to hosted data.

## UI refinement — 1 December 2026

The Care card has 24px desktop / 16px mobile padding. The care icon is in the gradebook name cell, removed from the roster. Every form entry point receives the full class list and preselects the clicked enrollment. Checked ratings use flat #0c4fb3 with white, normal-weight text; the immutable-record hint is removed from the form, while database restrictions remain unchanged. Dialog text/buttons are isolated from inherited gradebook styles.

Class announcements have no category tabs or send button. Student/teacher dashboard and class sidebar show at most four notices ordered by publication time, with source badges below each title. Current sample content contains three notices.

Production webpack build passes. Authenticated Chromium checks all class students in the gradebook popup, preselection and changing selection, exact checked colors/weight, no roster care icons, card padding at desktop/mobile, no horizontal document overflow, and simplified announcement list. The form is filled and cancelled without writing a hosted record.

## Care-table typography refinement — 1 December 2026

Care history now matches class tables at 13px for header/body, with 12px satisfaction badges preserved. Cells use 12px vertical / 14px horizontal padding, 1.45 line height and middle vertical alignment. Student/caregiver/notes stay left aligned; visit/date/ratings are centered consistently with their headers. Sticky student names, horizontal scrolling and alternating blue/grey rows remain. Production webpack build and an isolated Chromium fixture with populated rows verify desktop/mobile layout, computed font sizes and alignment. No hosted data mutation was needed.
