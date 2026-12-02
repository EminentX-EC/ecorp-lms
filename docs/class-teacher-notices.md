# Thông báo lớp và tinh chỉnh giao diện — 2 December 2026

Teacher class quick action Thông báo opens a native ECORP dialog with title/body. Sender, class label and created_at are stamped by an invoker trigger from the authenticated database identity; the client can insert only id/class_id/title/body. Teachers/managers need existing can_teach scope; archived classes reject creation. Read access uses existing class membership/can_teach through RLS. No notification edit/delete UI or grants. Bodies render as escaped React text with preserved newlines. No email/push delivery.

Saved records appear only in the existing notification menu for students/teachers, under Teacher. There is no class notification tab. The course link and class-sidebar Teacher links point to that menu with source=Teacher and the class ID; old class-notification URLs redirect there. Existing ECORP/Academic Dept sample notices remain UI illustrations; read/unread state remains session UI state. Class sidebar shows the four newest class/system notices. Lists load at most200 records, newest first, using a request-local cache only. Insert UUID is retained across retries; duplicates count as success only for the same actor/class/title/body. Route revalidation refreshes both audiences; no shared authenticated server cache.

New optional classes.starts_on is ready for future quality-manager class setup. Only S12049/S12050 are seeded30/11/2026 per user instruction; do not infer other dates from schedules. No change to class_sessions dates.

Assignment cards reserve a two-line title and equal metadata row; action pairs sit at the bottom of equal-height cards. Unlock and Unlocked use ECORP blue; unavailable controls remain disabled. Learner-name table cells use700, including roster/import result/attendance/care/gradebook. Popup is portaled into the themed root so shortcut-grid button rules cannot affect dialog buttons.

Validation:38 Node tests passed; SQL class-notices fixture rolls back sender stamping, teaching scope, member read, cross-class denial, spoof/update prevention. Migration20261202140608 applied to hosted project; advisor adds no new security issue. Browser1680/1440/1024/390 verifies button alignment, title clamp, blue buttons, roster weight700, date, popup, class Teacher tab and student source filter. No notification was sent to real accounts during QA; persisted notice count remains0. Final build recorded separately in chat.

## Compact notification menu — 2 December 2026

Source and all/unread/read filters share one desktop toolbar; mobile wraps naturally. Removed the Không gian giáo viên/học viên/học tập eyebrow from shared page headings, course headings and login. Kept the global20px/16px topbar clearance. No changes to DB, permissions, sender stamping or compose popup. Read state remains browser component state, as before; the new read filter does not imply persisted read receipts.

## Audience feeds — 2 December 2026

Dashboard and menu now share loadNoticeFeed/noticeFeed. Students merge all their enrollment-scoped Teacher records with ECORP/Academic Dept broadcasts, sorted newest first; dashboard shows four. Teacher dashboard/general notification menu shows only broadcasts and hides Teacher source. Explicit class context can include that class's Teacher notices, with teacher/manager/admin authorization before reading; the existing RLS remains in force. System broadcast authoring remains outside this change; current ECORP/Academic Dept UI data is unchanged.

Verification:42 Node tests passed, including student merged ordering, teacher general exclusion, and class-context isolation. Read-only browser check using an existing Teacher notice confirms the same notice in student dashboard/menu, teacher general exclusion and explicit class filter, plus390px without overflow. No persisted message or schema changed.
