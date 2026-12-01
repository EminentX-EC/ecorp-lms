# Shared UI theme — 1 December 2026

The root layout loads `typography-fonts.css` and `ui-theme.css` once and opts in through `body.lms-theme`. The active theme uses Inter for headings, table headers, content, menus, forms and buttons. Earlier Be Vietnam Pro assets remain available for rollback. Grid titles use weight 700. Teacher class titles use 15px/700 with a 25px minimum height; right sidebar grids use 15.5px/700 titles, 13px/600 content titles, and 12px/400 details. Top stats use 25px. Selectable controls use 600 inactive and 700 active. Menu/logout/collapse rows share 50px height, 12px 18px padding and 10px gaps across both roles. `portal-standards.css` owns these shared scales. Quotes retain their italic styling with the new content font.

Fonts are self-hosted WOFF2, with `font-display: swap`. Sources are the official Google Fonts repository (`google/fonts`, `ofl/inter` and `ofl/bevietnampro`); OFL licenses are stored beside the assets in `public/fonts`. The subsets retain Latin, Vietnamese, combining marks and punctuation. Inter is variable (100–900); only its font face is loaded by the active stylesheet. Be Vietnam Pro normal/italic 400–800 files are retained but unused. Font files load only when used, without runtime requests to Google Fonts. All original SVN-Poppins assets and face declarations remain intact.

`ui-theme.css` owns shared control gradients, pill radii, focus rings and selected states. `Button` exposes `.lms-button` and `data-lms-variant` for this shared styling. Existing page selectors map onto the same tokens; route IDs, ARIA associations, event handlers and data loaders are unchanged. Large cards, answer fields and table rows retain their layout. Selected controls use blue/white; unlocked assignments remain green and warning colors remain unchanged. Exercise UI is explicitly excluded from the control theme (including answer choices, matching, question navigation and submission controls); only Next/Previous opt in through `.lms-exercise-navigation`. Font changes still apply inside exercises. No new correctness icons are added.

Dashboard/class-sidebar notifications show a title and sender badge using the shared `.notice-source` style; sender metadata comes from the existing sample notification definitions. `NoticeSource` centralizes ECORP (blue), Academic Dept (teal) and Teacher (purple). Notification authoring remains a future feature.

Filter bars use a white surface. Labelled filter/status/tab controls have 14px horizontal padding and 8px gaps; the class toolbar leaves 10px above its divider. IELTS class cards are more visibly blue. Class issue backgrounds/borders follow the learning path; warning issues remain red.

Outer grid shadows remain in `grid-surfaces.css`; the typography/control theme does not add more shadow to nested content cards.

## Rollback

Remove `className="lms-theme"` from the root body to disable the new control styling and font tokens; existing SVN-Poppins family declarations fall back to their original assets. To restore the complete pre-theme source, revert this theme commit (the baseline is `48bba0a`). Keep the earlier grid shadow commit unless its rollback is also requested.

## Verification

`npm run build:netlify` passes. Local Chromium checks used the production CSS and actual React components with isolated, synthetic UI fixtures: teacher dashboard/class tabs/profile, student profile/course, login form and Lesson exercises at desktop and 390px widths. The active stylesheet now loads Inter only. See `portal-navigation.md` for authenticated checks of the current revision. Teacher tabs still switch in place; the login password visibility toggle still works. Computed styles match the previous exercise UI for selected answer choices, matching, the question navigator and submit button when the new theme is toggled; Next/Previous receive the pill gradient. Mobile menu selection is blue/white. These fixtures perform no database writes. The production Next login route also renders locally (without local Supabase variables it displays the expected setup message). Hosted Netlify/authenticated browser behavior has not been reverified for this visual change.
