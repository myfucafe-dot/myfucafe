# MYFU Café: Known Issues and Not-Yet-Built

## Needs Owner action
PayMongo webhook registration; rotate exposed keys; make repo private; Supabase Auth URLs and leaked-password protection; opening hours; create Manager account; add ingredients, recipes, suppliers; enroll staff faces on the kiosk; lawyer review of Terms, Privacy and face notice.

## Not tested against the real thing
Real online payment end to end; real tablet camera and staff faces (thresholds need calibration); PWA install on phones; printing on a real receipt printer; staff creation through the edge function; Supabase email flows; screens in `portal.js` (leave, messages, customer chat, announcements): they load without errors in mocks but were added by another session and not exercised against the real database.

## Not built
Customer chat widget on the public site (staff side exists), internal messenger attachments, Facebook/Meta publishing, Turnstile, Excel export, work schedules, backups dashboard, dark mode, native store apps (need paid developer accounts), QRPH direct provider (PayMongo handles GCash/Maya/card in test mode), separate subdomains per portal, per-role permission editor.

## Rule for two sessions
Only push to GitHub `main`. Never upload directly to the Worker, it overwrites the other session's work.
