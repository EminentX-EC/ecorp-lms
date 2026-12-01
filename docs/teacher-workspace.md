# Teacher workspace

Implemented 30 November 2026 on develop. Reuses the approved `features/demo` teacher Dashboard, class-page and staff-theme CSS. No new schema or privilege grants.

## Routes and behavior

- `/teacher` and `/teacher/classes`: real scoped classes, filters, current/ended tabs, grid/list, attention, upcoming sessions and care list. Reference ECORP announcements remain static.
- `/teacher/classes/[id]`: pinned student names/absence placeholders and summary columns, horizontally scrolling Lessons; roster editing; assignment opening and grading. Missing grades show —. Lesson results remain computed on 0–10; averages wait for all required sessions. No direct Lesson editing.
- `/teacher/information`: own identity/contact, current-class/student/pending-work counts and three current classes per page. Legacy teacher `/information` redirects here.
- `/teacher/notifications`: reference announcement presentation; no new persistence/send flow.

Opening uses existing `open_assignment` RPC, one immutable 72-hour window. Grading and machine overrides use existing audited actions; Mid/Final/Experience and publication retain database validation. Roster edits use protected `update_profile`/`set_enrollment`, preserving enrollment identity/history. Account creation/import, attendance, care logs, sending notices and profile authentication/media changes remain disabled.

`loadTeacherWorkspace` is request cached, with explicit role scope plus RLS. Opened assignments obtain canonical `assignment_progress` outcomes in batches of eight; derived Lesson/publication data is refreshed after this evaluation. The per-enrollment/assignment calls may need a scoped batch RPC for much larger datasets; no unverified pagination or cache was added. Browser clients receive only presentation summaries, not submission answers outside authorized server-rendered class grading.

Attention is based on unique active enrollments with any not-completed assignment (>35%). Pending grading/open/locked work is excluded. Attendance helper supports >=35% with >=2 absences but is not supplied invented records. Upcoming schedule uses actual future sessions in Asia/Ho_Chi_Minh, not sample dates.

## Verification

- `npm run build:netlify` (Next webpack production build): passed.
- `node --test tests/teacher-attention.test.mjs tests/lesson-one.test.mjs tests/portal-presentation.test.mjs`: nine passing tests.
- Disposable Docker Postgres with existing migrations: learning-slice, class-identity, assignment-policy, course-catalog and teacher-workspace SQL passed. Each fixture rolls back. New suite checks own/cross-class visibility and mutations, reversible enrollment and 72-hour opening idempotence; included in `npm test` runner.
- Local production HTTP with Supabase: both teachers, Admin and QLCL load their permitted workspace; student is redirected; cross-class class pages contain no roster/grades. Two existing assignments remained unopened with no submissions or published results.
- Browser component fixtures: desktop/mobile Dashboard, track filtering, pinned gradebook, assignments opening control, teacher profile and three-item pagination. Six synthetic classes used only in isolated local fixtures to test pagination; no hosted cohort changes.
- Netlify live deployment could not be verified through the Cloud proxy. Browser checks used fixtures, not a live authenticated submission/grading end-to-end session.

## In-place class tabs — 1 December 2026

ClassTabs keeps the class shell mounted, uses native history for the tab URL and handles popstate. Initial tab content is rendered on the server; the first visit to another tab loads server-rendered content through `loadClassPanel`, repeating scope/RLS authorization. Visited panels remain mounted and hidden, retaining in-progress forms. Server revalidation invalidates visited content; pending pre-invalidation results cannot overwrite refreshed data. Sidebar assignment shortcuts share the same tab controller; other portal navigation retains native links. Loading errors offer retry. Attendance remains disabled.

Validation: production webpack build; local fixture browser switching/Back/input retention; actual Next Server Action HTTP tests with both teachers and a cross-class denied read. These checks do not claim hosted Netlify browser verification.

## Class-scoped reads and tab warming — 1 December 2026

The class page and `loadClassPanel` now use a single class/tab snapshot RPC, not the Dashboard workspace loader. Migration `20261201024112_teacher_class_tab_snapshot.sql` is applied to the connected project. This is an additive read-only API: explicit `can_teach` scope, enrollment-to-class checks, fixed search_path, anonymous execution revoked, private definer plus public invoker wrapper. Existing authoring and score mutations are unchanged.

Grades project canonical `assignment_outcome` values without enrollment locks, per-student HTTP requests, recalculation writes or audit noise. Stored publication is displayed only if its lesson snapshot and assessment components match the current read projection. Roster omits questions/submissions; assignment cards omit prompts/options/response text. Reviewing a student's work is separately lazy and scoped to that enrollment. Gradebook internal computation still scales with the number of assignments/enrollments in the selected class, but network requests no longer multiply by that product. Dashboard/profile-wide loaders remain a separate optimization opportunity.

Idle prefetch warms roster/assignment panels, sharing in-flight requests with clicks. Full reviews remain on demand. POST Server Actions no longer repeat the proxy's cookie-refresh getUser; server actions still call authenticated, and the DB repeats scope authorization. GET refresh remains unchanged. No shared authenticated cache was introduced.

Validation: production webpack build; 9 Node tests; 6 rollback SQL suites including snapshot no-write/expired-zero/pending-null/valid-publication/stale-publication-hidden/scoped-review/denied-student/denied-anonymous cases; authenticated Supabase RPC and actual Next HTTP Server Actions for both teachers, cross-class denial, student denial and anonymous login redirect. Existing opened_at values unchanged by tests. Sample uncached Next action durations from Cloud: 0.50–1.20s, payload snapshots about5–9KB; earlier read-only workspace pipeline measured3.21s before progress RPCs. Measurements are different layers, not a precise end-to-end percentage claim. Browser fixture verifies warmed hidden panels and on-demand review; hosted Netlify latency remains unmeasured.
