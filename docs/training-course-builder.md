# Đào tạo / tạo khóa học — 3 December 2026

## Delivered

The existing `/admin/training/assignments` route now opens the shared curriculum workspace: Learning path → Course → Lesson containing separate Lesson content and Exercise modules. Existing records load from the central catalog, with a read-only fallback to existing class session definitions for legacy versions. There are no class rosters, results or answer keys in this snapshot. Content editor/add/reorder/edit controls are not implemented in this slice; visible authoring buttons remain disabled without placeholder copy.

Admin always has access. QLCL and registered Teachers require an explicit existing `authoring_grants` record, validated by `private.can_author()` on every read/write. Their menu item appears only with that permission. Role membership alone grants nothing. The route retains its existing URL so saved links and Admin shortcuts work. No new delegation UI or automatic grants were added.

## Batch creation

Choose a path, then open Tạo khóa học. One row is shown initially; + Thêm khóa học adds another, up to 20. Each row has name, total sessions (1–200, including Vlog), every N sessions a Vlog, and maximum Vlog count. Zero disables Vlog; the effective maximum is zero when interval is zero. Preview chips identify each generated Vlog before saving. For 25 /3 /4, Vlogs are L3,L6,L9,L12 and 21 teaching sessions. A cap exceeding available slots is rejected rather than silently reduced on save.

The server validates the entire batch and saves it atomically. Names are trimmed/whitespace-normalized and must be unique within their path, including duplicates in the batch. Per-path locking serializes creation. A client batch UUID and private actor-bound payload ledger make unchanged retries safe after a lost response. Input edits generate a new batch identity. Successful creation refreshes the catalog without replacing the portal shell.

Each new course creates a course version, catalog association, numbered curriculum lesson skeletons, central session plan and audit entry. Versions use the established `standard-v1` grading policy. Grading-policy configuration is outside this slice; existing course policies and results are untouched. The later guard migration rejects nonstandard policy injection through this creation endpoint. Final/Midterm structures remain deferred.

Creating a class from a new version reads this central plan even when that course has no previous classes. Legacy versions retain the previous agreed-class-plan fallback. Existing classes are not rescheduled or rewritten. Lesson skeletons contain no authored content or automatically published exercises. No student submissions, grades, attendance or feedback are copied.

## Persistence/security

Applied migrations: `20261203091740_training_course_builder.sql` and `20261203095517_training_standard_policy_guard.sql`. Public RPCs use invoker wrappers; private definers check actual authoring authorization and use an empty search_path. Browser roles cannot insert central plans or read/write the retry ledger directly. RLS is enabled on both new tables. The private ledger intentionally has no policy and no browser grants, producing an informational [RLS-with-no-policy advisory](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy), like the pre-existing private answer-key table. Existing leaked-password-protection warning is unchanged.

## Verification

- 52 Node tests passed, including capped/zero Vlog schedules, duplicate normalized names and impossible configurations.
- SQL fixture `tests/training-courses.sql` passed and rolled back: two-course create, no-Vlog, exact retry identities, atomic duplicate failure, invalid cap, central-plan-to-class25/4 generation, teacher without grant rejected, explicitly delegated Teacher allowed, student/anonymous denied, no direct insert rights.
- Browser Admin catalog, three path tabs, existing courses/Lessons, multi-row dialog, generated Vlog chips, desktop/mobile320–1440px, and direct-route denial for non-delegated Teacher/QLCL passed. Forms were cancelled; no real course records were created for browser QA.
- TypeScript and production webpack build passed. No Netlify deployment result is inferred from local checks.

## Lesson deletion and denser layout — 3 December 2026

Each Lesson has an accessible delete icon and selection checkbox; the toolbar supports mixed/select-all states and bulk deletion. Both paths open the same ECORP confirmation dialog listing exact selected Lessons. Changing course/path clears selection. Errors retain the selection and dialog for retry. Desktop uses two Lesson cards per row, with content/exercise buttons sharing one row within each card (latest correction); narrower layouts use one card per row.

Applied migration `20261203120123_training_lesson_deletion.sql`: author-only guarded RPC archives `(course_version_id, number)` with actor/time and audit. Existing curriculum records, class sessions, assignments, submissions, scores and feedback are not deleted or renumbered. The central catalog and future class creation omit archived Lesson numbers. Existing class snapshots retain their original Lessons. Repeated deletion is safe, and invalid mixed selections fail atomically. Version row locks serialize deletion with new-class plan generation. Template-copying skips source Lessons absent from the new class, preventing orphan questions. No restore UI is added in this slice.

SQL fixture `tests/training-lesson-deletion.sql` passed locally on PostgreSQL17 and through the connected database, then rolled back: batch/single/retry, invalid selection, catalog hiding, all-hidden fallback, existing class preservation, future class plan, legacy template deletion and staff/student permissions. All schema migrations replayed successfully in an isolated PostgreSQL17 container with minimal Auth/Storage stubs; this local check does not claim to emulate Supabase Auth/Storage services. The container was used only for database tests. Security advisor has no new findings.

Deletion UI verification: production build and input-validation tests passed. Browser confirmed single/bulk dialogs (cancelled), select-all/mixed states, two desktop columns, narrow-screen single column and no overflow/page errors at320–1920px. No real Lesson was removed during browser QA. The temporary database container was removed after verification. Netlify deployment remains unverified.

Latest UI correction: Bài học and Bài tập are two direct buttons in a shared row at every viewport. Duplicate Biên soạn text was removed; icons, exercise count and disabled-editor state remain.
