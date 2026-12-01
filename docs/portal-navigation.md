# Shared portal shell and navigation — 1 December 2026

## Rendering boundaries

- `app/(portal)/layout.tsx` authenticates the initial portal visit and owns `PortalShell`. The shell stays mounted across internal routes.
- The main sidebar shares row geometry and tracks the current URL. It opens on destinations other than `/assignments/*`; students can still toggle it while on a page. Reading content and teacher class management do not auto-collapse it.
- HomeBanner and CompactHeader are memoized. Navigations using the same header variant preserve its DOM/timer; switching between the large and compact variants is an intentional layout change.
- `main#portal-content` receives route content. The existing `(portal)/loading.tsx` skeleton is limited to this slot. Context-specific right-hand grids remain page content, with a common typography scale.
- `PortalLink` wraps Next Link for all portal route links. It defaults to `prefetch={false}` to avoid eagerly querying every class/card and displays a thin pending line without shifting layout. Native keyboard, modifier-key and new-tab link behavior is retained.
- `ClassTabLink` intentionally remains a native anchor with its existing guarded click handler. Teacher class tabs use cached in-place panels and native history, preserving edits while switching tabs. Their data invalidation and permission checks are unchanged.

The previous full-document anchor workaround is superseded by this implementation. External Netlify protection/redirects are outside these rendering boundaries.

## Data boundaries

Student course detail and reading pass the requested class ID into `loadStudentDashboard`. Classes, enrollment, assignment metadata and session metadata are scoped to that class. Dashboard/catalog/profile still load their required overview. Navigation metadata no longer fetches submission response bodies or per-answer earned points. It selects only submission identity/assignment/enrollment and the necessary class/session fields.

RLS, `portalViewer`, membership filtering and assignment-progress RPCs remain in place. There is no cross-user server cache, client-side authorization replacement, schema change or grading change. Backend latency still affects the content slot; preserving the shell does not make remote data instant.

## Verification

- `npm run build:netlify` passes; `node --test tests/*.test.mjs`: 13 pass.
- Chromium against the production Next build on Cloud localhost with the existing synthetic Teacher 1 and Student 1 accounts and real Supabase reads. The Cloud process used its environment proxy; no application proxy/auth changes were made.
- Teacher: Dashboard → Classes → class detail → Assignments/Roster → Information; Student: Dashboard → catalog → course → reading → Information → Dashboard → assignment → Information.
- A document sentinel and the exact sidebar DOM node survived these clicks and Back/Forward. No new `document` requests occurred after login; routes used client transitions. The teacher banner DOM was also retained between Dashboard and Classes.
- Reading/class pages remained expanded; assignment auto-collapsed, and leaving it expanded the menu. No assignment opening, grading, submission or attendance actions were performed.
- Desktop and 390px screenshots inspected; mobile width equals viewport. No browser page errors. Computed styles confirm Inter, class titles 15px/700, sidebar grid titles 15.5px/700, stats 25px, and equal menu rows (50px, padding 12px 18px).
- Observed local content reads still took roughly 0.8–2.6s in the final sample. This is not a Netlify benchmark or a guaranteed latency. The current hosted Netlify deployment has not been reverified from this Cloud environment.
