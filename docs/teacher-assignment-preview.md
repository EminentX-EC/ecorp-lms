# Teacher assignment preview — 1 December 2026

Class → Assignments has an orange **Preview** link beside Unlock/Unlocked for every existing assignment. Lessons without an assignment retain the existing unavailable controls. Preview works independently of opening/deadlines and does not open the assignment for students. Archived classes remain previewable by authorized teachers/managers/Admin.

`/teacher/assignments/[id]/preview` checks actual class assignment/branch management/Admin scope before loading questions. It uses the same `ExerciseTypesDemo` as the persisted student Lesson 1 player; generic questions share `QuestionFields` with the student form. The portal uses the compact banner and temporarily collapses the sidebar for this exercise route, restoring normal behavior on navigation. Orange controls appear only in assignment management, without restyling worksheet answers.

Preview state is memory-only: it neither reads nor writes student drafts. **Check answers** checks all responses; results show per-question Đúng / Sai, with no score. **Review answers** uses the existing read-only worksheet; **Try again** retains the teacher's answers for another check. No call to student submission/grading/recalculation actions is made. Generic preview hides question point labels.

Reading questions with private answer keys return correctness booleans. Current Listening and Writing are configured as teacher-graded written responses; these return null and display **Tự đánh giá**. Preview does not invent automatic grading for these questions or expose correct options.

Migration `20261201164820_teacher_assignment_preview` matches hosted history and is applied. A guarded private definer helper reads private answer keys; the public wrapper is STABLE SECURITY INVOKER with an empty search path and authenticated-only EXECUTE. Both entry points enforce `auth.uid()` and `private.can_teach(class_id)`. Students, anonymous callers and unrelated teachers cannot use it. Validate JSON shape/size, all question IDs, completeness and choice bounds before returning only question ID/position/correctness. No new table, mutation, score output, audit write or service key is introduced. Existing student RLS, opening window and grading rules remain unchanged.

Verification:

- Production webpack build and 24 existing Node tests pass.
- Hosted rollback `tests/teacher-preview.sql` verifies correct/incorrect/manual feedback, teacher scope, manager/Admin access, student/anonymous denial, invalid/missing/foreign answers and absence of submissions/lesson/assessment/published results. The test is included in the disposable database runner.
- Authenticated Chromium completes all seven worksheet sections / 31 questions against the hosted read-only RPC, receives 20 automatic checks and 11 manual statuses, retries, verifies no preview localStorage draft, aligned orange button, compact banner, collapsed sidebar and mobile without horizontal overflow.
- Browser denies Student 1 and Teacher 2 access to Teacher 1's preview. Next's streamed not-found response can have HTTP 200; the rendered not-found boundary contains no worksheet. Database RPC tests independently enforce denial.
- Security advisor has no new findings; existing private-answer-key informational policy finding and leaked-password-protection setting are unchanged. Browser testing records no submissions/grades. Netlify deployment itself is not reverified from Cloud.

## Responsive controls — 2 December 2026

Unlock/Unlocked and Preview share a two-column row at every viewport. Desktop uses compact 36px controls; at ≤750px both labels hide, leaving 44px circular lock/eye targets with aria-label/title. Lessons without an assignment show both unavailable controls disabled. Production build and authenticated Chromium verify 12 widths from 320px to 1600px, equal button heights, one row per pair and no document overflow.

## Shared assignment loading and layout — 2 December 2026

Both student and teacher routes use `assignment-data.ts` for the same RLS-protected assignment header and ordered questions, template identity, course title and class sessions. Callers establish enrollment ownership or teacher/manager/Admin scope before material loading. Independent reads run in parallel; React cache is request-local only. Student submissions/progress/reset identity are still loaded only in the student route, and teacher correctness remains a separate read-only RPC.

`AssignmentNavigation` and `.assignment-player` CSS now serve both roles, including the compact breadcrumb, lesson list, worksheet dimensions and outer portal padding. The older teacher title/card/notice block is removed; the preview notice appears below the worksheet. Lesson labels use persisted session data. Teacher lesson links stay within teacher preview routes; unavailable exercises and the teacher content route are disabled rather than linking to student pages. Student content navigation remains unchanged.

Verification for this update: webpack production build and all 25 Node tests pass. Authenticated Chromium against hosted read-only data completed the 31-question preview (20 automatic correctness results, 11 manual), retried without local drafts, verified student denial at the rendered not-found boundary and teacher-only lesson links. The same assignment has matching breadcrumbs and worksheet geometry for both roles (desktop top141px), with no horizontal overflow at390px and no page errors. No hosted student submissions or grades were changed. Netlify deployment has not been checked.
