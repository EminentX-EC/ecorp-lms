# ECORP LMS — requirements baseline

Status: this file includes the earlier implemented first-slice baseline. Read [START-HERE.md](../START-HERE.md) first for the latest accepted UI/product decisions and the authoritative current Sites source. The current work is reviewing the synthetic student/Lesson UI before further backend integration.

## Confirmed path / course / class identity — 30 November 2026

The hierarchy is **Lộ trình → Khóa → Lớp**. Paths: IELTS, Giao tiếp, TOEIC. Example course: IELTS Foundation. Example class: S12049. Several classes may follow the same course/version; enrollments, opening windows, submissions and grades remain class-specific. The immutable grading-policy snapshot still belongs to the course version.

The user requested restoration of the entire approved Lesson 1 exercise set only: 3 Parts, 31 Questions (20 Reading, 10 Listening responses and one guided Writing response with four mandatory sections). No student submissions, scores or old dashboard sample data are restored. In this first persisted implementation, Reading auto-grades while Listening and Writing are teacher-graded. See START-HERE.md and docs/lesson-one-restoration.md for deployment and verification details.

## Immutable student care — 1 December 2026

Care is proactive for any class enrollment, with warning lists as an optional entry point. Teachers and QLCL record the learner's answers to five satisfaction questions (expertise, delivery, attention, enthusiasm, and Về ECORP), plus optional notes. Teachers read all care history for their assigned classes regardless of author; QLCL reads managed branches. Reception permissions will be explicitly delegated later. Saved care records cannot be edited/deleted by any application user including Admin; corrections are new records. Actor/time and per-enrollment visit number are server-derived. These teacher/staff-recorded care logs are separate from the earlier unresolved private student-feedback feature. See [student-care.md](student-care.md).

## Notification authors and presentation — 1 December 2026

The three confirmed notification authors are **Teacher**, **Academic Dept (quality management)** and **ECORP**. Present the notification title and a separate sender label, with distinct blue/teal/purple gradient badges. Sender identity is separate from the notification category. The current UI illustrations support these three sender kinds; creating, delivering and authorizing notifications is a future feature and is not implemented by the current visual refinement.

## Current student learning experience — continuation notes

The accepted student-facing hierarchy is Lesson → Bài tập → Exercise (also described as “Câu”, a shared exercise section) → Quiz (an individually answered/scored item). Text, image, audio/video instructions belong to the Exercise and can be shared by its Quiz items. Lesson review/“Ôn luyện” summarizes the lesson; reading it is optional and does not itself produce a score.

After submission, students should see earned points from automatically graded items immediately. Teacher-graded items remain pending, not zero; later grading adds their earned points. Distinguish this partial earned-points display from a finalized normalized Lesson or published overall result. Do not normalize only the already-graded subset as though it were the complete Lesson. Detailed scoring/partial-credit and production publication policies still require the confirmations listed in START-HERE.md.

Course/lesson UI takes Tutor LMS as an interaction reference while preserving ECORP branding. Only the main system sidebar collapses to an icon rail; students can expand it again. Course/Lesson navigation is separate. Hide Dashboard side information in the learning view. Newer accepted mobile/header/authoring details and the four prioritized exercise types are recorded in START-HERE.md and take precedence over older defaults below.

The current published UI includes Lesson 1 “Who are you?” and is stored in the private Sites source repository, not in the older frontend snapshot on this GitHub branch. Use that current source for subsequent UI changes; do not rebuild or overwrite the accepted Dashboard from the original independent practice mockup.


## Confirmed requirements

The class is the operational center. Each class belongs to a branch and follows a reusable course/program. Each actual class session is a Lesson, shown as L1, L2, and so on in its gradebook.

| Role | Confirmed actions | Scope |
| --- | --- | --- |
| Student | Self attendance, assignments producing Lesson scores, private feedback, read-only score viewing | Own enrollments and personal records |
| Teacher | Create student accounts, enroll students, open attendance windows, grade written responses, enter applicable Experience/Mid/Final, mark class ended | Assigned classes |
| Branch quality manager | Create/delete classes and all teacher actions | All classes in assigned branches |
| Admin | Create branches and learning content | System scope; remaining capabilities to define |

Lesson grades cannot be manually edited by teachers or quality managers. Their source is assignment results: multiple-choice is automatically graded and written responses are graded by teachers. Teachers grade the underlying responses; the system calculates the resulting Lesson score. Record grading changes and resulting recalculations in the audit trail.

Teachers open a time-limited attendance window for each session. Students self-check in during that window. Validate the window against server time and ensure the student's enrollment is eligible. The duration is three hours; see the confirmed 2 December update below for mandatory feedback and immutable check-in. Separate late/excused statuses and correction authority remain unresolved.

Private feedback and Experience scores remain separate data concepts; no relationship has been specified.

## Grading

Standard courses:

Overall score = (average Lesson score + Mid test score + Final test score) / 3.

Only **Giao tiếp - Level 1: Elementary**:

Average Experience = (Exp1 + Exp2 + Exp3 + Exp4) / 4.

Overall score = (average Lesson score + average Experience + Mid test score + Final test score) / 4.

Teachers enter the four Experience scores. Store them individually instead of accepting only a manually entered average. Configure the formula by a stable grading-policy identifier on the course version and preserve it for the class; never infer it by matching the displayed course name.

The earlier weighted 20%/30%/50% proposal is superseded. Do not extend the Elementary exception to other communication courses. Keep the Final test score distinct from the computed overall score in data and UI labels.

One assignment can contain both quiz questions and written-response questions. Configure maximum points for each question when creating the assignment. Assignment maximum points equal the sum of question maximum points; earned points equal the sum of graded question scores. Store these separately.

Example: an assignment worth 10 points contains seven quiz questions worth 1 point each and one written-response question worth 3 points. If a student earns 5 quiz points and 2 written points, the assignment result is 7/10. The 7+3 distribution is illustrative and must not be hardcoded for all assignments.

Confirmed Lesson score = (sum of earned points across counted assignments / sum of their maximum points) * 10.

For a single 10-point assignment, its completed score is already the Lesson score. For assignments with different maximum points, add earned points and maximum points before normalizing; do not take an unweighted mean of their normalized scores. Use one eligible attempt per assignment. For the first version, each assignment permits exactly one submission (confirmed 2026-11-10). Required written answers must be graded before the Lesson score is finalized. A zero total maximum is invalid for a graded Lesson.

Confirmed 2026-11-10 for the first version: Mid/Final/Experience use 0–10; preserve calculation precision and display one decimal; missing scores remain null and block publication. Each assignment permits one submission. Publish only when every Lesson with assignments is fully graded and all required components exist. Sessions with no assignment are excluded from the Lesson average. Lesson scores are normalized to 0–10. Never silently replace a missing score with zero. Regrading or changing inputs withdraws publication until the teacher republishes.

## Proposed first vertical slice

Use one synthetic branch/class and seeded curriculum, teacher, and students. Implement:

1. Sign in with real authentication and enforce class membership.
2. Student opens a session assignment and submits multiple-choice and written responses; the system persists the attempt and automatically grades multiple-choice responses.
3. Teacher grades the written responses. While any required grading is outstanding, show the attempt as awaiting grading rather than a completed Lesson result. The system then derives the Lesson score using the agreed aggregation policy; the teacher sees the read-only Lesson result.
4. Teacher enters Mid/Final and, only for the Elementary exception, Exp1 through Exp4.
5. System computes the final result when required inputs are available.
6. Teacher publishes eligible scores; student sees only their own published scores, consistent with the previously accepted publication workflow.

Assignment types, mixed-question assignments, configurable question points, and Lesson normalization are confirmed. First-version attempt and publication rules were confirmed on 2026-11-10, as described above. Build attendance and private feedback as subsequent complete flows. Do not substitute manual Lesson editing for assignment-derived scores. Verify both the standard three-component formula and the Elementary four-component formula.

## Initial relational model

| Tables | Purpose |
| --- | --- |
| branches, profiles, role_assignments | Organization, user profiles, scoped roles |
| courses, course_versions, curriculum_lessons, learning_resources | ECORP-authored reusable/versioned content |
| classes, class_teachers, enrollments | Class operation and memberships |
| class_sessions | Actual class sessions, each corresponding to an L column; attendance window opening/closing timestamps |
| session_content | Curriculum content used in each actual session |
| attendance_records | One attendance record per eligible enrollment/session |
| assignment_templates, class_assignments | Reusable exercises and their assignment to a class/session |
| assignment_questions, question_options | Ordered quiz/written questions with individual maximum points; quiz options and protected answer keys |
| submissions, submission_answers | Attempts, multiple-choice/written responses, auto-grades, teacher grades, grading status |
| grading_policies, grade_items, grade_entries | Versioned standard/Elementary rules, Lesson/Mid/Final and four individual Experience score items |
| feedback_entries | Private feedback; access policy pending |
| notifications, notification_recipients | Targeted notifications and read status |
| audit_logs | Important changes and actors |

Do not implement this table list verbatim without resolving policy details. Scope cross-table references so that a submission, attendance record, or grade cannot link an enrollment from another class. Derived Lesson grades must have a protected computation path; ordinary user writes must not override them.

## Decisions still required

### Needed for the first slice
No blocking first-slice scoring decisions remain for the single-submission version. Rules for future repeat-attempt support remain unresolved.

### Needed before the related features
- Self attendance: the 3-hour window and Vlog exemption are confirmed below. Distinct late/excused statuses and historical correction authority remain unresolved.
- Feedback: recipient, anonymity, frequency, visibility to teachers/managers/admins.
- Student provisioning: invitation/activation, login identifier, existing-account matching, and reset process. No shared default passwords.
- Class deletion: archive versus permanent deletion, especially when grades or submissions already exist.
- Class ended: prerequisite checks, effect on attendance/submissions/score edits, and who can reopen.
- Admin's remaining powers, including curriculum publishing and system role management.
- Enrollment transfers, withdrawal, preservation of prior attendance and scores.

## Recommended defaults, not yet confirmed

- Use 0–10 for Mid/Final/Experience as well as the confirmed Lesson scale; round only the displayed overall score to one decimal.
- Archive classes with learning records instead of deleting history.
- Restrict private feedback to authorized quality managers/admins until visibility is agreed.
- Activate student accounts through invitations rather than distributing passwords.

## Design references

Root reference files: Bang diem lop hoc.png; Dashboard Giao vien.png; Dashboard hoc vien.png; logo ecorp psd.png.

Use the mockups as visual references. Their sample values, percentages, and implied permissions do not override confirmed business rules.

### Student demo navigation — confirmed 11 November 2026

Desktop and mobile navigation contain exactly Dashboard, Bài học, Thông báo, Tài liệu, Hỗ trợ. The three supporting pages follow the approved Dashboard branding and shared navigation typography. Supporting-page interactions are UI demonstrations; notification read state, document previews and support forms do not imply persisted backend features. Current published source and recovery instructions are recorded in START-HERE.md.

### Course navigation demo — confirmed 11 November 2026

Bài học opens My Courses, then the selected course curriculum, then a Lesson player. The approved UI demonstration uses fifteen already-open Lessons, with working content/exercises only for Lesson 1. Lessons 2–15 show curriculum structure without lesson implementation. This all-open fixture does not replace the production teacher-opening rule. Course thumbnails use branded blue text treatments matching the supplied reference, including Dashboard current/completed courses. Course progress remains sample data until the backend slice is connected.

## Confirmed implementation scope — 30 November 2026

Admin can delegate assignment authoring to either quality managers or teachers. This supersedes the older teacher-authoring restriction. Teachers manage enrollment and learner details in their own classes; quality managers manage classes, teachers and learners in assigned branches; admins have cross-branch access. Removing a learner is implemented as withdrawing enrollment, retaining submissions and grades. A new student Information page displays own identity/contact and active/completed/on-hold classes, completed courses and progress. Details and rollout limits: docs/database-foundation.md.

## Teacher workspace — confirmed 30 November 2026

Teacher navigation: Dashboard, Lớp học, Thông báo, Thông tin. Match the approved teacher demo; existing capabilities show persisted values and remain usable, unimplemented controls are disabled without implementation-status labels. Assignment opening belongs in the class Bài tập tab. Teacher profile lists three current classes per page.

A current class needs attention when strictly more than 35% of active enrollments have at least one not-completed assignment, or at least 35% have missed at least two sessions. Count a learner once across assignments. After the 72-hour submission window, unsubmitted work is not completed; fully graded work with more than 50% incorrect Questions is also not completed. Unopened, still-open and pending-grading work are not failures. Attendance alerts await persisted attendance; never manufacture absences. Implementation and verification: docs/teacher-workspace.md.

## Teacher UI and attendance — confirmed 1 December 2026

Teacher names use declared gender (Ms./Mr. + display name), never infer gender generally. Demo teachers Lan Anh=female and Minh Khoa=male. All live class tables use alternating pale blue/very light grey rows, with red only on problematic cells. Roster fields: full name, phone, gender, birth year, enrollment status; per-row edit dialog. Test tab contains disabled Midterm/Final presentation cards only; remove the old component-score forms beneath the gradebook. Sidebar notices show titles only, detail pages retain body text.

Teachers open one attendance window per class for exactly three hours. Opening the same active session is idempotent, never extends the deadline. Reject a different concurrent session, Vlog, ended class and unauthorized class. Manual close cancels a mistaken live window while retaining check-ins; cancelled windows do not create absences and can be replaced. Naturally expired windows cannot be extended/reopened. Snapshot eligible active enrollments at opening so later joiners are not retroactively absent. Check-in is restricted to the authenticated eligible active learner within the server-validated window, once per enrollment/session. Student check-in UI and mandatory attendance feedback are implemented in the 2 December update below.

Attendance table: fixed name column, horizontally scrolling L columns with dates; ✓ present, ✕ only after an eligible non-cancelled window expires, — pending. Vlog excludes attendance and absence totals. Course versions can declare ordered Vlog numbers at creation; session flags snapshot this configuration. Typical 25-session pattern is L3/6/9/12/15/18/21/24, configurable rather than inferred at display time. Current immutable versions are not rewritten.

Dashboard card issues count learners with >=2 absences and/or any not-completed homework. Class attention thresholds remain strictly >35% homework or >=35% attendance. The same attendance source feeds the gradebook absence total, attendance tab and Dashboard. Missing homework fails after72h, fully graded work fails with >50% incorrect Questions, pending teacher grading is not failure.

## Student attendance and Lesson completion — confirmed 2 December 2026

The latest accepted policy is implemented in docs/student-attendance-and-homework.md and supersedes earlier strict submission cutoffs. The 72-hour deadline flags missing work but accepts late submissions. A full submission with at least 50% correct Questions counts as completed. Pending manual grading remains pending. L1/L2/L3… cells show 0/1 completion (not a separate HW column), aggregating every required assignment in that Lesson. Raw weighted Lesson scores and final-score formulas remain separate and unchanged.

A scoped teacher can reset one learner's Lesson homework through its gradebook cell. Require confirmation, archive the old attempt and grades with actor/time, and use idempotent requests. Reset gives a fresh attempt without reopening the class assignment or changing its deadline.

Student attendance requires both previous-session teacher and ECORP ratings: Đạt / Hài lòng / Không hài lòng. Save once atomically with check-in within the existing three-hour eligibility window; Vlog is exempt. Reopening shows immutable saved answers and disabled Đã điểm danh. Scoped teachers/quality managers/Admin may view these two ratings from the attendance ✓; students see their own. Dissatisfaction never changes present status. This permission does not resolve the separate private-feedback feature. Completed/archived Profile classes are read-only, active classes come first. Exercises use a compact navigation and footer status to maximize worksheet space.
