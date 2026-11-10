# First learning slice

Implemented on 2026-11-10 using Next.js App Router, TypeScript, Tailwind, a shadcn-style Button primitive, Supabase Auth/Postgres and generated database types.

## Confirmed during implementation

- One submission per assignment in this first version, enforced by a unique database constraint. Repeat attempts are outside this version.
- Mid, Final and each Experience component use 0–10. Missing values stay null.
- Publish only after every session with assignments has a finalized Lesson result and all required assessment components exist. Sessions without assignments are excluded from the Lesson average.
- Keep calculation precision; display one decimal using Vietnamese formatting.
- Regrading or changing assessment inputs withdraws the previous publication. A teacher must publish again.

The course-version policy is immutable. Standard and Elementary formulas use policy identifiers, never display-name matching. All questions in this version are required. Submission timestamps use timestamptz; the UI displays Asia/Ho_Chi_Minh.

## Implemented routes

- `/login`: Supabase email/password sign-in for existing accounts; server-validated session and cookie refresh.
- `/`: own enrollments, sessions, assignments, submission status and published score snapshots.
- `/assignments/[id]`: mixed quiz/written assignment, submit once, automatic quiz grading and persisted written answers. No answer keys in browser data.
- `/teacher`: assigned classes or assigned branches for quality managers; sticky student-name gradebook; written grading, component entry and publication.

Attendance, private feedback, student provisioning for production, admin workflows and class lifecycle are deferred as specified in the baseline. The synthetic setup script is not a production provisioning policy.

## Database boundaries

Every exposed table enables RLS. Authenticated clients have scoped SELECT only, no direct INSERT/UPDATE/DELETE. Students cannot SELECT unpublished Lesson/component scores. They can read their own submission answers and quiz points; published score snapshots contain only their own results.

Public mutation RPCs are SECURITY INVOKER wrappers. Private SECURITY DEFINER implementations check auth.uid() and enrollment/class/branch authorization, fix search_path, and are executable only by authenticated callers. The internal Lesson recalculation function is not callable by authenticated users. Answer keys live in a non-exposed, default-deny private table. The security advisor reports one informational `rls_enabled_no_policy` finding for that intentional default-deny table; no warning/error findings were reported.

Enrollment locks serialize submission, grading, assessment changes and publication for each student. Composite foreign keys prevent cross-class references. Scores snapshot earned/max points. Written-grade changes, Lesson recalculations, assessments and publication are audited in the same transaction. Source changes remove a published result atomically.

## Setup

1. `npm ci` (in the managed sandbox, use `npm ci --cache /tmp/ecorp-npm` if the default npm cache is not writable).
2. Copy `.env.example` to `.env.local` and supply the project's public URL and publishable key. No secret/service-role key is needed to run the application.
3. Apply `supabase/migrations` to a Supabase development project. All three checked-in migrations have already been applied to the connected `ecorp-lms` project (`utcjytgbhrjkbixgnpxc`). Migration filenames match the deployed Supabase migration history. The second migration creates one synthetic branch/class/session and a 2+3+5-point exercise, but no Auth accounts.
4. To create synthetic Auth users, supply a **server-only** `SUPABASE_SECRET_KEY` via the process environment, then run `ECORP_DEMO=true npm run demo:setup`. This creates one teacher and two students, enrolls/assigns them to the demo class and writes unique random credentials to ignored `.ecorp-demo.json` with mode 0600. Never commit that file or reuse these users for real students. A partial setup stops and retains created identities for inspection; do not delete them automatically.
5. `npm run dev`; open `http://localhost:3000`. In managed Cloud with a proxy, use `NODE_USE_ENV_PROXY=1 npm run dev` on Node 24+.

No production signup/invitation flow or shared default password is introduced. Use the synthetic accounts only for development. For existing Auth accounts, trusted development setup must create a profile and class/branch assignments; ordinary users cannot assign themselves roles.

## Verification

- `npm run typecheck`: passed.
- `npm run build`: passed.
- `tests/learning-slice.sql`: executed successfully through the Supabase connector in one rollback-only transaction. Tests cover auto-grading, pending written grades, variable assignment maximums, standard/Elementary formulas, null eligibility, class isolation, forbidden direct Lesson writes, forbidden Lesson RPC overrides, duplicate submissions, publication invalidation and audits. No test identities/records remain.
- For repeatable CLI verification: set `DATABASE_URL` to a disposable Supabase development database with the postgres role and run `npm test`. The script rolls back fixtures on both success and failure. Do not use a production database.
- Supabase security advisor: no warnings/errors; one intentional informational default-deny answer-key finding.
- Shared Chrome: login page rendered correctly on desktop.

Remaining verification limit: the managed Cloud network currently denies the project Supabase host and the supplied hosted design. Browser sign-in → submit → grade → publish was not run. Add `utcjytgbhrjkbixgnpxc.supabase.co`, `supabase.com`, and `ecorp-student-practice-20261110.flatkitten2.chatgpt.site` to Allowed hosts, then refresh readiness and run full browser QA. No network restriction was bypassed. The supplied reference PNG and AGENTS.md tokens guided the UI; the hosted interactive design still needs comparison.

## UI-first demo

The owner requested a synthetic UI preview before official integration. `/demo` is explicitly outside the Supabase proxy/auth flow and imports only a browser component with in-memory sample data. Production routes still require authentication and RLS. No demo submit/support action calls a server or sends messages. Reset or reload restores the sample state.

`node scripts/build-demo.mjs` builds a standalone static preview in ignored `demo-dist/`. The same component powers the private hosted demo. This is for visual review, not a claim that the production flow has completed browser QA. Dashboard, navigation, notifications and a 3/3-correct quiz submission were checked in shared Chrome.

Private hosted demo: https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site
Sites project ID: `appgprj_6af308f5d76881919b69100a864827a4`. Reuse this Site when updating the demo; do not create a replacement. The current Site checkout is `/workspace/sites/ecorp-lms-demo` with its retained `.openai/hosting.json` and source Git remote. The repository source for the preview is `src/features/demo/demo-app.tsx`; rebuild the static demo with `scripts/build-demo.mjs` after UI changes, synchronize the matching Site source, and follow Sites publication workflow.

### Reference fidelity pass

The demo Dashboard now follows `references/Dashboard hoc vien.png`: 256/1280 sidebar/content proportion at 1536px, a 198px greeting/banner header, left-side course/progress/statistics/gradebook/history blocks, and right-side assignment/notification blocks. The extra demo toolbar is a small bottom control instead of shifting the reference layout. Desktop sizes scale together; narrow layouts stack cards and keep the gradebook horizontally scrollable with the row-label column pinned.

The logo is the actual supplied `references/logo ecorp psd.png`, trimmed to its transparent bounds and rendered white on blue (no traced or typeset imitation). The supplied logo's slogan is “BE A BETTER VERSION”, while the mockup has an older “ECORP English” lockup; the supplied asset takes precedence. The banner uses `references/ec-banner-bg.png` at its original aspect ratio, with a CSS fade into the canvas. Avatar and course thumbnail assets are extracted from the supplied mockup, not substituted stock imagery. `public/images` contains the prepared assets; their original references remain intact.

The sample Final Test is 8.2 so the shown standard overall score 7.8 agrees with (7.7 + 7.5 + 8.2) / 3; the mockup's 8.0/7.8 arithmetic is not treated as a business rule. Attendance and class-average rows are synthetic visual samples only. No attendance or peer-score access was added to the authenticated data flows.

Shared Chrome verification: desktop reference layout and a narrow browser window; header/menu, assignment navigation and written-only form were inspected. TypeScript and production build are rechecked for this update. Browser DevTools is organization-blocked, so native window resizing was used for the narrow-layout check.

### Home-only layout refinement

The approved home refinement caps the complete shell at 1440px, centers it with side gutters, uses a 240px square-corner sidebar on full desktop, and sets card titles to 17px. The course/progress cards share the left-column width equally. Home task rows use document icons in pale blue icon tiles and every call-to-action label says “Check ngay”. These overrides are scoped to `.reference-home`; other demo views retain their existing structure and fonts.

SVN-Poppins is served from the full TTF files uploaded under `references/fonts` (regular 400, medium 500, semibold 600 and bold 700). The supplied smaller WOFF2 subsets omit Vietnamese glyphs, so they are deliberately not used. Fonts are local static assets and require no external font service.

The home gradebook has fixed attendance/row-label and summary sections with matching header/row heights, plus a separate keyboard-focusable horizontal scroll region containing L1–L25. Later unscored lessons show an em dash, not zero. Only this middle region has a scrollbar. The standalone build copies the local fonts along with the original brand assets.

Verification: shared Chrome showed the centered capped shell at an effective viewport wider than 1440px, equal course/progress cards, SVN-Poppins Vietnamese text, narrow layout, and scrolling to L25 while both fixed sections stayed in place. TypeScript and production build were run for the final source.

### Full-canvas home and live Vietnam banner

The final approved home shell now fills the viewport: a fixed 240px square-corner sidebar at the left edge and the remaining full-width work canvas, with no top gap or outer corner rounding. Only the card content and banner inner content are capped at 1440px, share 28px desktop side padding, and center inside the work canvas. Desktop columns favor the gradebook at approximately 70/30, with narrower responsive layouts stacking when necessary. The original course/progress card heights and typography remain; the current-course card has a subtle blue-to-white gradient.

Home banner search/bell controls are replaced with a framed live date. The greeting uses Asia/Ho_Chi_Minh time: morning 05:00–11:59, afternoon 12:00–17:59, evening otherwise. It refreshes every 30 seconds and on visibility changes. Client-only initialization avoids server/browser timezone or hydration mismatches. Other demo views retain their previous header. Home grade-column headings are 11px, right-column task/notification titles are 12px, and card headings stay 17px.

Verification: `node --test tests/home-banner.test.mjs` passes morning/noon/evening boundaries and Vietnam-midnight date rollover. `npm run typecheck` and `npm run build` pass. Shared Chrome was used to inspect full-canvas desktop layout, actual-size typography, evening greeting and framed Vietnamese date. The home-only CSS continues to preserve the middle-only L1–L25 scroll region and the “Check ngay” task labels.

### Final home typography and absence-count pass

The approved final polish increases stat captions to 11.5px, notification item titles to 13.5px, and previous-course titles to 14px. Previous-course dates are removed from the home data/rendering. Notification and previous-course “view all” actions use the same circular chevron button as the gradebook. The date frame is lowered to align with the banner motto, and the current-course blue gradient is more pronounced.

The home gradebook now labels the attendance column “Nghỉ” and shows a simple synthetic absence count of 3 instead of 22/25 and percentages. The class-average absence cell is left unavailable (em dash), rather than defining an unapproved aggregation rule. The row label is “TB Lớp”; row labels are 13px. Header labels are 12px with 1.25 line height: “Lesson” stays one line and Mid/Test, Final/Test, Tổng/kết use explicit two-line labels. Matching header heights preserve alignment across fixed sections and the L1–L25 scroller. This changes the synthetic home presentation only, not attendance rules or database records.

Verification: TypeScript and production build passed. Shared Chrome inspection covered the stronger course gradient, date/motto alignment, synchronized gradebook rows and two-line headers, absence count, larger notification text, circular navigation actions, and course history with no dates.

### Responsive cleanup and new course artwork

Home CSS is now a consolidated stylesheet rather than accumulated override passes. The card grids use intrinsic `auto-fit`/`minmax` sizing; course/progress cards share a row when the left column has enough room and stack otherwise. The main/right split is used only when usable viewport space supports it; right-hand cards can share a row on intermediate layouts. Stat cards and text rows grow with wrapped content, avoiding clipped captions or reduced type. Narrow gradebook fixed-column sizing uses the actual left-column container width. The 240px desktop sidebar, 1440px content cap and home-only scope remain.

Task names are explicitly 13.5px, matching notification titles. Current-course styling returns to an almost-white pale-blue gradient with a restrained border/shadow. Its custom generated blue open-book illustration is served as `public/images/course-blue-book.webp` at 768×432 (16:9). The image is always visible, keeps intrinsic 16:9 proportions, and adapts with the text layout rather than being stretched or hidden on phones. Historical-course thumbnails remain unchanged.

Verification: shared Chrome was checked at wide, laptop, narrow and zoom-adjusted approximately 320px/390px CSS viewport widths. The image stayed 16:9, overview/stat/right-column cards reflowed, task text and “Check ngay” remained distinct, and narrow gradebook fixed sections stayed visible. `npm run typecheck` and `npm run build` passed for this source. Only the independent synthetic home demo presentation and its build assets were changed.

### Current-course card final adjustment

Only the home current-course card was adjusted: a pale-blue-to-white gradient (`#e3efff` → `#f3f8ff` → white), 8px more space after the heading to lower the entire course-information/image cluster, and a new 4:3 IELTS Foundation thumbnail. `public/images/course-ielts-foundation.webp` is 768×576 and illustrates listening, speaking, reading and writing; intrinsic dimensions and responsive CSS both use 4:3. Historical-course assets and other page structures remain unchanged. Shared Chrome checks covered narrow and desktop layouts; TypeScript and production build passed.
