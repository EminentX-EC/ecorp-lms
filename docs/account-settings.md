# Shared account settings — 1 December 2026

Student and Teacher Information pages use the same `AccountControls`, `AccountAvatar`, provider, validation and server actions in `src/features/account`. Future role profiles can reuse these components without new Auth/storage logic. Existing attendance controls remain unchanged.

## Avatar

The user chooses JPG/PNG/WebP (up to 10 MB), previews a centered square crop, then saves. Browser canvas re-encodes the image to 512×512 WebP, removing source metadata. The server checks MIME, WebP signature and a 768 KiB limit. Authentication supplies the user ID; no client-selected target ID is accepted.

The private `avatars` Storage bucket permits only WebP up to 768 KiB. RLS scopes insert/select/delete to the authenticated user's own folder; insert requires one folder level and a WebP extension. No overwrite/UPDATE policy is provided. Public access is disabled. Fresh UUID filenames avoid cache collisions. `user_metadata.avatar_path` is display data only, never authorization; URLs are derived only from validated paths belonging to the current user.

Saving uploads a new file, obtains an owner-authorized signed URL, saves the path to Auth metadata, and removes the previous file. A metadata/signing failure removes the new upload and retains the previous path. URL lifetime is one hour; the mounted account provider renews while visible after 40 minutes, including on return to a hidden tab. The provider updates profile/banner avatars immediately without full-page navigation. Reload derives the image from the authenticated account again; failed images fall back to initials.

Migration `20261201120000_shared_account_settings.sql` matches hosted migration history and has been applied. No profile-table/schema authorization or academic data changed.

## Password

Current password, new password and confirmation are required. Shared client/server validation rejects mismatch, reuse, fewer than eight characters and more than 72 UTF-8 bytes. The server obtains the current account email from `auth.getUser`, verifies the existing password in an isolated non-persistent Auth client, then updates the existing portal user's password with `current_password`. The isolated verification session is revoked locally in `finally`; portal cookies are not replaced by the verifier. Supabase continues to enforce its password policy, rate limits and any reauthentication requirements. Passwords are never persisted by application code, logged or returned to the client.

Dialogs retain ECORP blue gradient headers and shared controls, pending/error/success states, accessible labels, Escape/close handling, password visibility toggle, and mobile scrolling. Fields reset on closing/success.

## Profile spacing

Teacher overview now uses two equal gradient lifetime-stat cards in the right half, matching the account card height, with roughly 20px below account controls as in Student Information. Enabled account buttons retain the same bold text/style as the previously disabled presentation.

## Verification

- Production webpack build and 23 Node tests pass. Account action tests use isolated client doubles to cover successful password/metadata updates, wrong password denial, identity binding, failed upload/signing/metadata cleanup, and temporary verification-session cleanup. Validation tests cover path isolation and password byte limits.
- Hosted rollback `tests/account-storage.sql` checks owner read/insert, cross-user/anonymous denial, extension restriction, no overwrite and private bucket configuration. Storage's direct-delete guard prevents SQL deletion tests; file deletion is exercised through the Storage API.
- Authenticated Chromium checks shared Student/Teacher dialogs, mismatch validation, desktop/mobile layout and profile spacing. Actual hosted image uploads/replacement work for both roles: immediate shared-avatar updates, persistence on reload and old-file removal verified. Test images were removed and original avatar metadata restored. Actual Auth rejects a wrong current password. Hosted password-success mutation is deliberately not performed on existing accounts; successful update/error/session-cleanup paths are verified with isolated client doubles, and existing passwords remain unchanged.
- Supabase security advisor has no new findings; the prior answer-key policy informational item and leaked-password-protection setting are unchanged.
