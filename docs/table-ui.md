# Shared table UI

The authenticated portal opts tables into `src/features/portal/table-system.css`, imported once by PortalShell after legacy styles. Its top token block is the place to adjust header/background/text colors, name width, header/row heights and panel padding together.

Applied to staff class gradebook, attendance, student roster, immutable care history, enrollment import preview, Admin's four report tabs, and the Learner dashboard gradebook. QLCL/Admin class management reuses the same staff components. Worksheet exercises and static reference mockups are not restyled.

## Contract

- Header #0c4fb3, white text13px/600; body Inter13px/400; student names and branch names700. Table headings15.5px/700. Care satisfaction badges retain their requested12px semantic styles.
- Alternating #edf4ff / #f7f8fa rows, common #dce6f7 borders,12px frame corners,52px header,44px minimum body row. Wrapped roster/contact details may naturally increase row height; split grade/attendance rows stay exactly synchronized.
- Named entity first columns are220px desktop and160px on narrow screens/containers. This is the actual name column, excluding the separate64px absence column (52px narrow) in the gradebook. Attendance uses the same name width. Name columns remain fixed while scrolling.
- The Learner gradebook also uses that same first-column width. On narrow containers, fixed summary columns move into the same expandable Điểm tổng hợp pattern as Teacher, preserving readable headers and space for horizontally scrolled Lessons. Scores still come from the existing published result; no extra values are inferred.

- Staff table cards share16px padding (14px mobile) and a40px toolbar plus12px separation. Roster add/import actions now sit with the heading; care filter and actions share the same toolbar. On desktop, all four class table headers start at the same x/y position. Controls reflow naturally on narrow screens.
- Fixed grade totals fall back to the existing expandable summary based on available container width, not just viewport width. No scores or scoring logic change.
- Red backgrounds remain cell-only for absent/missing/failed homework. Satisfaction chips preserve rating meaning. Shared native thin blue scrollbars and keyboard-focusable scroll regions remain in use.

No database/schema, role, grade, attendance, care record or exercise behavior changes. Screens use existing authorized data. Build and browser verification is recorded in START-HERE.md.
