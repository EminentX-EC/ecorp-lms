# Teacher student enrollment and bulk import

Confirmed 2 December 2026. Teacher class → Danh sách học viên supports single enrollment and Excel/CSV import. Both use the ECORP dialog with a blue gradient header, padded fields, preview and explicit confirmation. Fields: full name, birth year, gender, phone and email. Full name/email are required; phone/year/gender may be unknown. Email is also displayed in the authorized class roster; it is not editable through the existing profile editor.

## Email and account policy

Normalize email by trimming/lowercasing. A new email creates an Auth account through the Supabase Admin API, with the user-requested initial password `123456` and confirmed email. The password is never displayed in the dialog or sent in client inputs. There is no invitation email in this flow.

An existing learner email is accepted and enrolled in the new class. Preview says **Đã có tài khoản — sẽ thêm vào lớp**. Never create another account, reset its password, or overwrite its profile. An existing enrollment says **Đã có trong lớp** and is retained, including its lifecycle status. Do not silently reactivate a completed/on-hold/withdrawn enrollment. Staff accounts cannot be added through this student enrollment flow. Archived classes reject new enrollments.

## Server and permissions

`student_import_preview` is a guarded read-only RPC. It validates all rows and returns only normalized email/status, not the Auth directory or passwords. It requires actual assigned teacher/branch-manager/Admin scope for the active class. The class snapshot adds Auth email only after the existing class authorization check, for roster views only.

`enroll-students` Edge Function verifies the caller token with Auth `getUser` before any operation. The function uses the platform-provided service-role credential internally for Admin account creation; no new Netlify secret is required. Platform legacy JWT verification is disabled because the handler performs its own authentication. SQL helpers for lookup/commit are executable only by service_role and independently verify the authenticated actor's database class assignments on each row; browser users cannot call these privileged helpers.

Import validation runs before Auth writes. Up to three rows process concurrently. Existing account lookup happens before `createUser`; an email-creation race is recovered by looking up the account, never changing its password. Profile insertion uses ON CONFLICT DO NOTHING; enrollment has a unique class/student constraint. Actor/class/request/email/payload/results are recorded in a private idempotency ledger. Replaying the same row returns its original result; changing its payload/class/actor is rejected. Newly added enrollments create one audit event.

Auth account creation and Postgres enrollment cannot be one cross-service transaction. A connection failure can leave an account awaiting enrollment; retry resolves the existing email and completes enrollment without resetting credentials or creating duplicates. Successful rows remain successful when another row fails, and the result table identifies retryable errors. Do not delete existing learner data as compensation.

Class tab snapshots refresh after the result dialog closes, preserving the result display and portal shell. Navigation snapshots for teacher Dashboard/Profile are then invalidated. No grade/submission/attendance/care records are manufactured by adding a learner.

## Files and shared UI

- Download `/templates/hoc-vien-mau.xlsx` or `/templates/hoc-vien-mau.csv`.
- Exact header order: Họ và tên, Năm sinh, Giới tính, Số điện thoại, Email.
- Excel phone column is text, preserving leading zeros; CSV uses UTF-8 BOM.
- At most 100 learners and 1 MB per file. XLSX reads the first worksheet, five columns; formula/object cells are rejected. CSV supports quoted commas, newlines and escaped quotes. Invalid rows, duplicate emails inside the file and wrong headers prevent confirmation; existing database emails remain valid.
- ExcelJS is loaded only for XLSX processing, in a separate browser chunk. Dependency versions are pinned; its uuid dependency is overridden to11.1.1. Production npm audit reports no vulnerabilities at this verification.
- Gradebook, attendance, roster, care and import tables use the same thin blue scrollbar styling. The roster scroller is positioned so absolutely positioned screen-reader headers cannot overflow the mobile document. Tables retain alternating blue/grey rows.

## Applied infrastructure

- `20261202043629_student_roster_enrollment.sql`.
- `20261202043838_roster_validation_normalization.sql` (whitespace-normalized validation).
- Edge Function `enroll-students`, deployed and active; source/config committed in `supabase/functions` and `supabase/config.toml`.

## Verification and limits

- TypeScript and webpack production build passed; 31 Node tests passed. New tests cover CSV normalization/quoting/duplicates, sample XLSX formatting, Edge authentication/scope rejection, default password only for new accounts, existing email reuse and failed Auth creation.
- Hosted rollback `tests/student-roster.sql` checks preview states, cross-class/student denial, service-only RPC grants, reuse across classes, profile preservation, enrollment/audit idempotence and scoped email snapshot. Teacher tab, attendance and immutable care regression suites also passed. Fixtures roll back and do not add real learner accounts.
- Authenticated production Chromium verified actual roster email, existing-in-class preview, real XLSX reading, hidden password, equal scrollbar styles and390px mobile without overflow/page errors. It did not confirm new accounts into real classes.
- Isolated browser fixture exercised successful single/bulk confirmation, existing/new email states, refresh on close, invalid file rejection and mobile layout.
- Live Edge call verified the authenticated service path for an already-enrolled learner and anonymous401 rejection. It created no account or enrollment; its single test ledger row was removed afterward. Live creation of a new Auth account was not exercised; that branch is tested with a mock Admin API and rollback enrollment fixtures.
- Security advisor added no findings. Netlify deployment of this change has not been verified.
