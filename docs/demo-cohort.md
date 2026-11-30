# Latest update — Lesson 1 restored (30 November 2026)

Only Lesson 1 content has been restored, with 31 questions for current classes S12049 and S12050. Accounts and class scopes are unchanged. Both assignments are closed until the teacher opens them; all four learners still have no submissions or grades. See [lesson-one-restoration.md](lesson-one-restoration.md). Older reset notes below are historical; do not run the reset against subsequent learner work.

# Current dataset after reset — 30 November 2026

User explicitly requested all previous demo work removed and learners starting with no completed assignments. The eight existing accounts, names, role scopes, two active classes, memberships and three historical completed-course enrollments per learner are retained as the starting dataset. The owner's original Admin remains unchanged. Credentials are unchanged and remain outside Git.

Removed from the cohort: all assignment questions and answer keys, assignments and opening windows, submissions and responses, Lesson results, Mid/Final/Experience scores, published results and seeded scoring audit events. The unused FOUNDATION-DEMO-01 class and its dependent fixture content/branch were deleted. Its now-unreferenced immutable course version remains internally to respect the version-protection trigger; it is not an active class or learner record.

All four learners now have no submitted work or grades. No missing score is replaced by zero. Historical course completion is enrollment metadata only; it does not claim past homework or a published result. The course/session outline remains available for future real content setup. No sample exercises are pre-opened or expired.

`/demo` redirects into the persisted app. Login and navigation no longer offer the independent sample-data preview. Shared ECORP design components remain in source to preserve the approved styling; the external Sites reference is unchanged. Legacy account and scoring seed scripts now fail explicitly instead of recreating old fixtures. The earlier setup documentation below is historical and superseded by this reset.

Reset: `scripts/reset-demo-learning.sql`, trusted-operator execution only. Its one-time marker prevents a repeat run from deleting subsequent learner work. Validation: transactional local PostgreSQL dry run with rollback, hosted reset and zero-count checks for all assignments/questions/submissions/grades; eight Auth accounts and two active demo classes preserved. Application TypeScript and build checked after removing preview entry points. Previous role/login checks remain applicable because passwords and scopes were not changed.

---

# Demo cohort — 30 November 2026

Eight synthetic Auth identities were provisioned via the server-only Admin API with individual random passwords and confirmed emails; no emails were sent. Their app metadata carries `ecorp_demo_cohort=20261130`. Authorization is stored in the application role/scope tables, never trusted from editable user metadata. The owner's existing Admin is preserved and is separate from this eight-account demo set.

| Demo role | Email | Scope |
| --- | --- | --- |
| Admin | admin.ecorp.demo@example.com | Platform admin |
| QLCL | qlcl.ecorp.demo@example.com | ECORP · DEMO Testing branch |
| Teacher 1 | gv1.ecorp.demo@example.com | IELTS-DEMO-01 |
| Teacher 2 | gv2.ecorp.demo@example.com | IELTS-DEMO-02 |
| Student 1 | hv1.ecorp.demo@example.com | IELTS-DEMO-01 |
| Student 2 | hv2.ecorp.demo@example.com | IELTS-DEMO-01 |
| Student 3 | hv3.ecorp.demo@example.com | IELTS-DEMO-02 |
| Student 4 | hv4.ecorp.demo@example.com | IELTS-DEMO-02 |

The two active classes follow IELTS Foundation with 15 sessions each. Every learner also has completed enrollment in three archived historical classes: Level 0: Starter, Level 1: Elementary and Level 2: Pre-Intermediate. Each historical course has 15 sessions and assignments; historical submissions, teacher grades, required assessments and published results were created through the real protected scoring RPCs. Elementary uses its separate Experience policy. Four learners × three completed courses gives twelve published historical results. History classes are separate records; they are not extra active classes. Existing baseline synthetic records were preserved.

Current assignments: L1 submitted by all four learners (HV1 score 9; HV2/HV3 pending written grading; HV4 below 50% correct with effective zero and raw points retained). L2 is unopened for teachers to open. L3 expired with no submissions. L4 is open for hands-on submission. Windows are exactly 72 hours from initial opening and expire naturally; do not reset or extend them silently. Only L1–L4 have active-class backend exercises so far; sessions 5–15 are curriculum structure. These backend exercises are the supported quiz/written slice, not the full preview Lesson module.

Use `/login` to access persisted data. `/demo` remains the independent sample UI. Staff land on `/teacher`; students land on their own Dashboard. Dashboard tasks and submission progress exclude completed-course history while historical published results remain visible.

`scripts/seed-demo-cohort.sql` is trusted-operator synthetic DML, not a schema migration or browser endpoint. It checks eight pre-provisioned identities and uses a completion marker/advisory lock so reruns do not reset learner work. Temporary helper functions exist only for the provisioning session. Credentials are stored separately in ignored `.ecorp-demo.json` (0600) and exported privately, never committed. The temporary owner-only Edge provisioning endpoint has been replaced by an inert 410 response; it no longer creates accounts or accesses a privileged client.

Verification: SQL seed executed against a disposable PostgreSQL fixture with rollback, then against hosted Supabase. All eight password logins, profiles and role scopes verified via the actual Auth/Data APIs. Teachers see only their own two learners; QLCL sees the demo branch; learners cannot read another learner's enrollments or published results. TypeScript and production Next build passed. Authenticated local HTTP checks passed for all eight identities, staff routing, student Dashboard/Information, active/history task separation, pending grading and the 50%-correct gate. Local Node HTTP tests required the Cloud proxy environment; this is test configuration, not a Netlify requirement. Hosted browser login still requires the Netlify public Supabase variables and live verification. No visual browser QA is claimed for this fixture change.

Security advisor findings are unchanged from the previous baseline: private.answer_keys is intentionally default-deny (INFO), and Auth leaked-password protection remains disabled (WARN). Guidance: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection
