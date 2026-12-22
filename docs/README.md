# MYFU Café — project documents

**INTERNAL. For the Owner and the people who maintain the system. Do not publish, share, or link these from the public website.**

| Document | What it is |
|---|---|
| FACE_ATTENDANCE.md | How the attendance kiosk works, safeguards, limits |
| SYSTEM_TASKS.md | What is built and what is not built yet |
| TEST_REPORT.md | What was tested and how (and what was not) |
| CHANGELOG.md | History of changes |
| INFRASTRUCTURE.md, ENVIRONMENT_REPORT.md, DEVELOPMENT_STATUS.md, PROJECT_AUDIT_REPORT.md | Setup and audit notes |
| *_smoke_test.js | Browser test scripts (use a fake server, never real data) |

Public pages (Privacy Policy, Terms & Conditions, How ordering works) are written for customers and contain no staff or internal information. They live in `apps/site/public/index.html`.

Staff sign-in is at `/#/stafflogin` and is not linked from the public website. The attendance kiosk is at `/#/kiosk`.

**Keep this repository PRIVATE.** It currently contains internal notes and database design. Only the Owner can change this in GitHub → Settings → General → Danger Zone → Change visibility.
