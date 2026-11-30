# Database implementation — 30 November 2026

## Confirmed scope

Students sign in, read lesson content, submit exercises and follow their own scores. Teachers import learners into assigned classes, add/remove enrollments, edit learner details and manually grade answers. Quality managers import teachers/students and manage classes and people in assigned branches. Admins have all branch capabilities and author content; only admins delegate authoring to teachers or quality managers. This supersedes the older prohibition on teacher authoring.

The student Information menu must show name, email, phone, active/completed/on-hold classes, completed courses and current progress in the approved grid/sidebar UI. Class status belongs to enrollment, not to the student's global profile.

## Implemented in this foundation

Additive migration extends the existing first learning slice with admin assignments, branch staff, explicit authoring grants, phone and enrollment lifecycle, archived classes, audited class/enrollment/profile mutations and normalized duplicate class names within one branch. Admins are supported by the existing grading permissions; direct Lesson score editing remains unavailable. Inactive enrollments cannot submit new answers. Existing historical grades/submissions are retained. Admin bootstrap is a trusted database operation after creating a real Auth account, never public signup metadata.

Class duplicate key: branch + lowercased name with trimmed/collapsed whitespace. Same names across branches are allowed for now. This is an implementation choice to review, not a global uniqueness rule. Curriculum still references course_versions; independent pathway taxonomy is a subsequent migration. Import/invitation requires a privileged server path and must preview validation/duplicates before confirmation; no passwords, answer keys or secret keys may reach the browser.

## Remaining work (do not claim complete)

- Safe CSV/XLSX import with validation preview, account invitation, duplicate handling and scoped teacher assignment.
- Versioned centrally authored content, Part/Task/Question types matching the current Site (not the outdated two-type backend fixture).
- Align the new authenticated /information grid/sidebar page with the latest approved Site; the backend page already reads only the signed-in user through an invoker RPC, but is not yet deployed.
- Branch-scoped management screens, authoring editor and assignment-opening controls.
- Progress and pending/manual-grade rules mapped to the current demo; no fabricated live values.

The deployed Site is still a standalone demo and must not be replaced by the older frontend in this branch. Backend work is isolated until the integration is ready.

## Verification and rollout

Supabase project utcjytgbhrjkbixgnpxc was paused; restored successfully before inspection. Its three existing migrations matched this branch and profiles had zero records. Applied additive migration `20261130010417_class_identity_foundation.sql` (timestamp matches the server migration history). Both SQL suites passed on disposable PostgreSQL 17 and then on Supabase, rolling back all synthetic accounts/fixtures. RLS/grants are explicit on every added exposed table; no direct authenticated mutation grants. Security advisor has no warning/error findings, only the pre-existing INFO for private.answer_keys intentionally having no policies (default deny): https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy .

No real users were invited and no bootstrap administrator was created yet. The caller must supply their intended first Admin email. Do not claim that import, authoring editor or live UI integration is finished. Live demo/public audience is unchanged.
