# ECORP LMS

Read START-HERE.md first when continuing on another device. It records the latest accepted product/UI decisions, published Sites source identity, current limitations, and recovery workflow. Recent explicit user decisions recorded there supersede older proposed defaults below.


## Product and approved stack
- Build a class-centered LMS for ECORP. A course supplies reusable curriculum; a class owns its sessions, enrollments, assignments, attendance, scores, and feedback.
- Use Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, and Supabase (Postgres, Auth, Storage).
- User-facing language: Vietnamese. Display dates and times in Asia/Ho_Chi_Minh; store timestamps with time zone.
- Build complete vertical slices backed by persisted data. Do not build all role dashboards before implementing business logic.
- See docs/product-requirements.md for confirmed rules and unresolved decisions. Do not invent answers to unresolved rules.

## Confirmed course hierarchy — 30 November 2026
- Learning path → Course → Class. Paths are IELTS, Giao tiếp and TOEIC; IELTS Foundation is a course; codes such as S12049 identify classes. Preserve course-version snapshots internally. Never use a course title as a class identity or infer a grading policy from a title.
- Lesson 1's approved three-Part/31-Question UI is connected to persisted class-specific submissions. Demo restoration restores exercise content only, never precompleted student work or published scores. Teachers still open each class's assignment for 72 hours. Reading is auto-graded; Listening text responses and guided Writing currently require teacher grading. Guided Writing is one scored Question with four required text sections.

## Confirmed domain rules
- Assignment authoring belongs to admins and may be explicitly delegated by an admin to quality managers OR teachers (confirmed 30 November 2026). Branch-manager or teacher status alone does not grant authoring.
- Course assignments are centrally authored and shared across students following that curriculum. Teachers open the prescribed Lesson assignment for their whole assigned class, not separately per student. Publication of content does not automatically open it to students. Class opening, submissions, and grades remain class/enrollment-specific.
- Assignments contain ordered exercise sections with shared text/image/audio and individually scored questions. Support single-choice, multiple-choice, passage gap-fill, matching, ordering, teacher-graded Speaking recordings, listening combined with questions, and previously confirmed written responses. Detailed partial-credit and answer-matching rules remain to be defined.
- One Lesson (L) represents one actual class session. Reusable curriculum content is a separate entity.
- Students mark their own attendance, complete assignments to earn Lesson scores, submit private feedback, and only view scores.
- Teachers open a session's time-limited attendance window; students may self-check in only during that window. Validate membership and time on the server.
- Initial exercise types are automatically graded multiple-choice questions and teacher-graded written responses. A pending written grade is not a zero or a completed Lesson score.
- An assignment may mix automatically graded quiz questions and teacher-graded written questions. Configure maximum points per question when creating the assignment; assignment maximum points equal their sum. Example: seven quiz questions worth one point each plus a written question worth three points total ten. This is an example, not a mandatory 70/30 split.
- Store earned points separately from maximum points. Confirmed Lesson score = sum of earned points across its counted assignments / sum of their maximum points * 10. Do not average normalized assignment scores equally when their maximum points differ. Count one eligible attempt per assignment; the first version allows exactly one submission per assignment. Do not finalize a Lesson with required written grading outstanding.
- Lesson scores derive from assignment results. Teachers and branch quality managers must not manually edit Lesson scores, including through server endpoints or direct user-authorized database requests.
- Teachers may grade written submissions; the protected calculation path then derives the Lesson score. This does not grant direct Lesson-score editing. Audit written-grade changes and resulting recalculations.
- Teachers create student accounts, enroll students in assigned classes, enter Experience/Mid/Final scores, and mark their classes ended.
- Branch quality managers create/delete classes and have teacher capabilities across classes in their assigned branches.
- Admins create branches and learning content. Other admin powers require explicit definition; do not infer a manual Lesson-score override.
- Standard final score = (average Lesson score + Mid + Final) / 3. Do not use the previous 20/30/50 weighting.
- Only Giao tiếp - Level 1: Elementary uses four Experience scores: average Experience = (Exp1 + Exp2 + Exp3 + Exp4) / 4; its final score = (average Lesson score + average Experience + Mid + Final) / 4.
- Encode the grading-policy choice on the course version and snapshot/reference its immutable version for each class. Do not select formulas by display-name string matching. Do not apply Experience weighting to other courses.
- Missing scores are null, not zero. For the first version, missing scores block publication; Mid/Final/Experience use 0–10; preserve calculation precision and display one decimal. Publish only after every session with assignments is fully graded and required components exist. Exclude sessions without assignments from the Lesson average. Source-score changes withdraw publication until republished.

## Data and authorization
- Scope teacher access by class assignment and quality-manager access by branch assignment. Support multiple assignments per person.
- Use Supabase RLS and server-side authorization. Hiding UI controls is not authorization.
- Scores and attendance reference an enrollment, preserving student class history.
- Keep curriculum lessons distinct from class sessions. Keep assignment templates distinct from class-specific assignment instances and submissions.
- Persist grading-policy versions, assignment attempts, and audit trails for score changes, account/enrollment changes, and class lifecycle changes.
- Restrict private feedback access explicitly; recipients and anonymity policy are unresolved. Do not expose feedback to teachers by default.
- Treat class deletion as an unresolved lifecycle requirement; do not implement cascading destruction of learning records.
- Account creation is a privileged server operation. Never ship Supabase secret/service-role keys to browsers or commit credentials. Prefer an invitation/activation flow; exact flow remains unresolved.
- Store schema changes as versioned migrations. Use synthetic students in development.

## Design
- Canonical learning-path palette (latest user correction, 1 December 2026): IELTS = pale blue; Giao tiếp/Communication = pale green; TOEIC = pale red. Always derive colors from the stored learning path, never course level/title/status. Share `src/features/portal/track-colors.css` tokens across Student, Teacher and future roles; do not introduce separate role-specific track palettes. This supersedes earlier green IELTS / purple TOEIC experiments.
- Follow the supplied ECORP mockups: blue sidebar, pale background, white cards, restrained shadows, rounded corners, professional iOS-inspired web UI.
- Proposed tokens: primary #0C4FB3; sidebar #003DA6; background #F3F7FF; surface #FFFFFF; text #101449; border #E2EAF8. Validate against brand assets before treating as official brand colors.
- Keep student names visible while horizontally scrolling the gradebook. Use labels/icons as well as color for statuses.
- Responsive web first. Prioritize mobile attendance/assignment flows and desktop teacher gradebook workflows.

## Conventions and structure
- TypeScript identifiers: camelCase; React components/types: PascalCase; SQL tables/columns: snake_case; filenames: kebab-case except framework-required conventions.
- Suggested structure: src/app for routes, src/features for domain modules, src/components/ui for shared primitives, src/lib for shared clients/utilities, supabase/migrations for schema, docs for business/design decisions.
- Validate input on the server. Keep score calculation and authorization rules centralized rather than duplicating them in dashboards.
- Verify meaningful flows: grading formula, missing scores, forbidden Lesson edits, class/branch access boundaries, assignment-to-grade persistence, and prevention of repeated unauthorized submissions/attendance.
- Run appropriate checks once implementation exists; document actual commands in this file. Do not claim unrun checks passed.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Implemented checks and setup
- The shared claymorphism surfaces are enabled across the authenticated portal. `npm run build:netlify` and `node --test tests/*.test.mjs` passed. Local Chromium checks with synthetic data covered 26 pages and tabs across five roles at 375, 768, and 1440 px, plus computed styles for four exercise views compared with the prior build.
- `npm run typecheck` and `npm run build` passed for the first learning slice.
- `npm test` runs `tests/learning-slice.sql` against a disposable development Supabase database using `DATABASE_URL` (postgres role); fixtures roll back. The SQL suite was also executed successfully through the Supabase connector.
- `tests/teacher-tab-snapshot.sql` checks the class-scoped read-only tab RPC, deadline/pending scoring and access boundaries; it is included in the disposable database runner.
- `node --test tests/lesson-one.test.mjs` validates persisted 31-question response mapping; SQL suite includes `tests/course-catalog.sql`. `tests/lesson-one-cohort.sql` is an operator-only rollback test after restoring the dedicated cohort.
- See docs/implementation.md for synthetic data setup, applied migrations, actual verification and remaining browser/network limits. Do not claim full browser QA until those limits are resolved.

## Confirmed update — 30 November 2026

Teachers open each assignment class-wide for exactly 72 hours. Repeated opening does not extend its deadline. Students cannot submit before opening. As confirmed on 2 December, the 72-hour deadline only flags missing work; late submissions remain accepted for active learners in an unarchived class. Missing submissions after expiry and fully graded work with fewer than 50% correct Questions count as not completed with effective assignment score zero. Correctness ratio is by number of Questions, not weighted earned points. Existing two-type backend treats a Question as correct when earned points equal its maximum; partial credit does not count as a fully correct Question. Pending teacher grading stays pending, not zero. Teachers may override machine-graded answer points with a mandatory reason and audit trail; Lesson grades remain computed and cannot be edited directly. Preserve raw answer scores even when effective score is zero.

## Confirmed teacher attendance — 1 December 2026

Teacher attendance uses a persisted three-hour class/session window with roster-at-open snapshots, no simultaneous live windows per class, idempotent same-session opening, no expiry extension, server-only validation and audit. Closing a mistaken live window cancels absence generation while preserving check-ins. Vlog sessions require no check-in and never count as absence; course-version Vlog configuration is copied to session flags at creation. Do not edit immutable course versions to configure existing classes. Student attendance UI and mandatory two-rating check-in are implemented as confirmed on 2 December (see below); legacy check_in cannot create a new attendance record without ratings. `tests/teacher-attendance.sql` is included in the rollback database runner. Teacher class tables use alternating blue/grey rows and cell-only red warnings. Test tab is presentation-only, without examination content/scoring UI yet.

## Confirmed student care — 1 December 2026

Teacher/quality-manager care logs are distinct from the earlier unresolved private student-feedback feature. They may record care for any enrollment in their assigned class/branch; teachers read all care records for their classes regardless of author. Reception/staff care permissions are deferred and must be granted separately, never inferred from branch_staff alone. Five version-1 satisfaction questions and optional notes are stored per visit, with server-derived actor/name/time and enrollment-scoped visit numbering. Saved care records cannot be updated, deleted or truncated through any application role, including Admin; a correction is a new record. Keep version-1 question order immutable. SQL append-only triggers, RLS, guarded RPC, idempotent request IDs and audit are implemented in immutable_student_care. `tests/student-care.sql` is a rollback suite for scope/validation/retries/shared history and immutability; included in scripts/test-database.mjs.

## Teacher assignment preview — 1 December 2026

Teacher Preview reuses the student worksheet without student submissions, persisted drafts or scores. Keep `check_teacher_preview` read-only/STABLE and class-scoped through `private.can_teach`; do not expose private answer keys or grant students access. Return only correctness booleans/null, never scores. Current written Listening/Writing have no automatic correctness rule: display Tự đánh giá rather than invent a correct/incorrect result. Preview must remain independent of Unlock/72-hour windows. See docs/teacher-assignment-preview.md and tests/teacher-preview.sql.

## Student attendance and homework — confirmed 2 December 2026

Latest policy supersedes older strict-deadline/UI-deferred notes. Profile classes are active-first; completed/archived classes have no entry link. Student check-in requires both previous-session teacher and ECORP ratings (Đạt / Hài lòng / Không hài lòng); attendance and immutable feedback save atomically once per enrollment/session in the existing three-hour window. Vlog is exempt. Students read only their own responses; scoped teachers/quality managers/Admin can read attendance feedback through the ✓ popup. This explicit permission covers these two attendance ratings only, not the separate unresolved private-feedback feature.

L1/L2/L3… gradebook cells display the normalized Lesson score out of 10. Homework completion remains a separate status: after 72h missing work is 0; complete submission with at least 50% correct Questions becomes 1 even when late. Pending grading stays null. Every required assignment in a Lesson must resolve; all completed gives 1, any failure gives 0. Preserve separate raw scores, weighted Lesson normalization and final-score formulas. Never derive binary completion from raw points >0.

Clicking a Lesson cell offers Reset Homework with confirmation. Authorized class staff reset only that enrollment/session, archive submissions/answers/grades and actor/time immutably, withdraw publication and recalculate. A nonce makes retries safe for newly submitted work; the latest reset ID also namespaces student device drafts. Reset does not close/reopen the class assignment. Refresh only grades/assignment tab snapshots, preserving the portal shell. Details and actual verification: docs/student-attendance-and-homework.md.

## Continuous portal navigation — 2 December 2026

Keep the shared PortalShell and PortalHeader mounted. The portal retains the current page until the next server page is ready. PortalLink prefetches only after sustained mouse hover or keyboard focus, and a pending line appears after 180ms. Explicit prefetch props and native link behavior remain respected. next.config.ts bounds fully prefetched browser snapshots to 30 seconds, with ordinary dynamic staleTime 0. Class panels read on demand and cache visited tabs locally until invalidated. Server authorization and mutation revalidation remain authoritative. See docs/portal-navigation.md for shared design tokens and verification.

## Student enrollment — confirmed 2 December 2026

Teacher/quality-manager/Admin scoped class enrollment supports single and XLSX/CSV import. Email (trimmed/lowercased) identifies the account. Existing learner accounts may join another authorized class: preserve their password/profile; existing enrollments are not duplicated or silently reactivated. Staff accounts and archived classes are rejected. New accounts use the explicitly requested initial password123456, never shown in UI. This supersedes the earlier proposed invitation/activation default for this enrollment flow only. Keep Auth Admin API credentials in the Edge Function, never browser/Netlify public variables. The handler verifies getUser and service-only SQL helpers recheck actor/class scope per row. Preserve the idempotency ledger, enrollment uniqueness and audit; failed cross-service enrollment is retried by email without password resets. Details and actual verification: docs/student-roster-import.md. Keep shared scrollbar tokens for all class tables.

## Teacher class overview — confirmed 2 December 2026

Default class tab is overview; explicit existing tab links remain valid. Use the single authorized read-only teacher_class_panel overview snapshot, not an RPC per card/learner or grade-writing assignment_progress. Missing homework combines overdue unsubmitted and fully graded not-passed outcomes; pending/open/locked are excluded. Keep care satisfaction separate from attendance feedback; count dissatisfied care once per form. Total enrollments are not an initial-cohort snapshot. Planned teaching/Vlog counts are distinct; elapsed calendar dates alone are not proof of teaching and unknown completed Vlog stays null. Preserve15.5/13/12px title/body/detail and25px statistic scale, equal desktop cards and mobile learner cards. See docs/teacher-class-overview.md for scope and verification.

## Shared topbar clearance — 2 December 2026

Always keep space between a compact topbar and the entire content region, including right sidebars. Use the shared `--portal-content-top-gap` token (20px desktop,16px mobile) in portal-standards.css. Do not remove this gap to compact a page or add duplicate per-card top margins.

## Student workspace on test2 (14 December 2026)
- Student uses the V2 dashboard frame and the existing student routes. Class statistics use published scores and closed attendance windows. Aggregate values require at least three observations. Support requests and notice reads belong to the signed-in learner.
- Checks run from the repository root: `node --test tests/*.test.mjs`, `(cd v2 && node --test tests/*.test.mjs && npm run build)`. Ran `tests/student-workspace.sql` as a rollback transaction on Supabase. Browser smoke checks used local fixtures at 1440 and 390 px.
- `node_modules/.bin/tsc --noEmit --incremental false` at the repository root reports the same diagnostics as 10a2109. Use the V2 build for the deployed app.

For imported course exercises, use Foundation Lesson 1 as the learner and author-preview UI reference. Keep Part content on the left (empty if absent), optional Task and questions on the right, a draggable 30–70% desktop divider, Reading size and highlight controls, and Questions navigation. Matching tasks with up to six pairs use two visible columns with click or drag pairing. Use the same distinct color on each connection and both endpoints, including Answer Key view. For seven or more pairs, keep one Task and show a draggable or tappable response bank above numbered drop slots, with four bank items per row when space permits. Check listening references per Part and flag missing audio before approval.

## LMS test2 review follow-up

- Keep the Admin profile out of the menu for now. The avatar and direct profile URL still work. Retain the sample notice feed.
- For imported exercises, scope local drafts to the learner, assignment, reset attempt and question version. Clear only on a successful submission. Keep the learner's weighted score separate from homework completion. Recheck submission ownership before reading cached Writing feedback.
- Checks run from the repository root included `node --test tests/*.test.mjs` and `(cd v2 && node --test tests/*.test.mjs && npm run build)`. Chromium exercised demo accounts against the local V2 production build, including drawer navigation, profile, retry after a simulated statistics failure and gradebook dialog mounting. Imported worksheets, reset attempts, care staff and AI cache behavior used fixtures. Compared the class summary RPC against the previous per-class reads with the demo teacher.
