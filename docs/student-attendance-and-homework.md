# Student attendance and Lesson completion

Confirmed and implemented 2 December 2026. This policy supersedes older strict-deadline and deferred student-attendance notes.

## Student attendance

The existing teacher window lasts three hours, snapshots the eligible roster and excludes Vlog. Check-in validates authenticated ownership, active enrollment, class/session membership, unarchived class and server time. Both previous-session teacher and ECORP ratings are required: 2 = Đạt, 3 = Hài lòng, 1 = Không hài lòng.

`check_in_with_feedback` saves attendance, both ratings and audit in one transaction. Enrollment/window locks serialize duplicate requests. Repeating a successful request returns the original attendance without changing its answers, including after the window closes. The legacy `check_in` cannot create a new record without ratings. Feedback is append-only: application roles cannot update, delete or truncate it. RLS allows the learner's own records and class-scoped `can_teach` staff; this includes scoped quality managers and Admin. No permissions are inferred for future reception roles or the separate private-feedback feature.

Profile opens the ECORP dialog. Saved answers and check-in time remain visible, with disabled **Đã điểm danh**. Teacher Chuyên cần retains ✓/✕; ✓ opens read-only feedback, with an orange dot when either rating is dissatisfied. Dissatisfaction does not change attendance status. Attendance polling pauses while a dialog is open.

## Late homework and Lesson cells

Opening still sets the original 72-hour deadline without extension. Before opening, submission is forbidden. After opening, active learners may submit after the deadline while the class remains unarchived. Existing complete-response validation, unique current submission and grading authorization remain in force.

- Missing after 72 hours: `not_completed`, displayed 0.
- Full submission, at least 50% correct Questions: `completed`, displayed 1 even when submitted late.
- Required manual grading outstanding: `pending_grading`, displayed — rather than 0.
- Locked, still-open unsubmitted or no assignments: no resolved completion, displayed —.

The threshold counts correct Questions, not weighted points; existing partial-credit correctness rules remain. **L1/L2/L3… columns** carry the 0/1 display, not a separate HW column. Every required assignment in a Lesson must resolve; all completed gives 1, otherwise 0. The teacher tab RPC calculates this in the same snapshot, without a request per cell. Student display uses the corresponding assignment outcomes. Raw points, weighted normalized Lesson results, Mid/Final/Experience and final-score formulas remain separate and unchanged.

## Reset Homework

Click an available Lesson cell to open the state and **Reset Homework** button, then confirm. The guarded RPC verifies enrollment/session/class scope and active lifecycle, locks the enrollment and existing answer rows, archives every current submission and answer/grade in that Lesson with actor/time, removes the active attempts, withdraws publication and recalculates results. The immutable archive is readable only by the owning learner and scoped class staff.

A request UUID makes retries safe: the same request cannot erase a later fresh attempt. The assignment remains open with its original deadline. The latest reset ID namespaces student device drafts, so old local answers cannot prefill a fresh attempt. Reset invalidates only grades/assignment tab snapshots, preserving navigation and other cached tabs. No direct Lesson score editing is introduced.

## Layout

Profile lists active classes first; completed/archived classes have no entry link. Student exercises use compact breadcrumbs, content/exercise navigation and a lesson-list drawer. Large outer title/score/count/deadline blocks are removed; answered/submitted status sits in the footer. The worksheet keeps its existing answer design and responsive split layout.

## Applied migrations

1. `20261202031538_student_attendance_feedback.sql`: atomic mandatory ratings, immutable table/RLS, options RPC, teacher attendance snapshot.
2. `20261202033724_late_homework_and_lesson_reset.sql`: late submission policy, immutable reset history, guarded state/reset RPCs.
3. `20261202034026_lesson_completion_snapshot_and_reset_lock.sql`: answer-row locks and multi-assignment binary Lesson snapshot.

All versions match hosted migration history. Mutations use guarded private definer helpers and public invoker wrappers; no service-role key is sent to clients.

## Verification

- `npm run build:netlify` and `node --test tests/*.test.mjs`: successful, 25 Node tests.
- Eleven database suites passed with rollback fixtures: learning-slice, class-identity, assignment-policy, course-catalog, teacher-workspace, teacher-tab-snapshot, teacher-attendance, student-care, teacher-preview, attendance-feedback and late-homework-reset. The last two cover atomic ratings, immutable data, role isolation, late submissions, pending grading, multi-assignment outcomes, reset archive and retry protection. Existing assignment/attendance tests now follow the latest policy. Care test totals are restricted to fixture classes because real care records already exist.
- Production Next server against hosted Supabase: Profile ordering/links, attendance options, worksheet/navigation, Lesson cells and reset dialog, with no test writes to hosted user data. Worksheet starts at 141px in the tested desktop viewport; 390px mobile has no horizontal overflow.
- Isolated browser fixture: mandatory answers, single save/read-only reopen, closed window, teacher feedback popup, reset confirmation/request/event and reset draft isolation. No page errors in the exercised flows. This tests component mutations without submitting/resetting real hosted learner work.
- Security advisor: no new findings; the prior private answer-key/no-policy INFO and leaked-password-protection WARN remain unchanged.

The new Netlify deployment itself has not been checked. Local browser measurements are not Netlify performance guarantees.
