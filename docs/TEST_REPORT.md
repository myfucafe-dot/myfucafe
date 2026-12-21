# Test report (2026-12-21)
All DB tests ran inside a transaction that was rolled back (nothing persisted).
| ID | Description | Expected | Actual | Result |
|---|---|---|---|---|
| D-01 | Cashier applies 10% discount without manager PIN | Blocked | Blocked | PASS |
| D-02 | Cashier sale at 0% | Saved | Saved | PASS |
| D-03 | Cashier requests void; duplicate request | 2nd blocked | Blocked | PASS |
| D-04 | Cashier approves own request | Blocked | Blocked | PASS |
| D-05 | Manager rejects without reason | Blocked | Blocked | PASS |
| D-06 | Manager approves void | Sale voided, ref MYFU-APR-…-0001 | As expected | PASS |
| K-01 | send_to_kitchen twice | 1 ticket then 0 | 1, 0 | PASS |
| K-02 | Kitchen: accept→preparing→ready→completed; repeat ready | Repeat blocked | Blocked | PASS |
| K-03 | Cashier moves kitchen ticket | Blocked | Blocked | PASS |
| K-04 | Kitchen user creates a sale | Blocked | Blocked | PASS |
| S-01 | Cashier reads audit_log / product_costs / suppliers | 0 rows | 0 rows | PASS |
| S-02 | Cashier updates product price / adjusts stock / sets store status | Blocked/0 rows | Blocked | PASS |
| P-01 | Ingredient add, stock receipt, waste without note | Waste blocked without note | Blocked | PASS |
| P-02 | Manager edits recipe | Blocked (owner/admin only) | Blocked | PASS |
| P-03 | Manager's purchase request self-approved | Blocked | Blocked | PASS |
| P-04 | Owner approves, partial then full receiving | partially_received → received | As expected | PASS |
| P-05 | Sale of 2 drinks with recipe 18 g, kitchen completes ticket | Stock 600 − 36 = 564 | 564 | PASS |
| P-06 | finance_summary, system_health as owner | Return data | OK | PASS |
| A-01 | Attendance events cannot be updated/deleted; direct insert blocked | Blocked | Blocked | PASS |
| A-02 | Invalid sequences (double time-in, break-in first, time-out on break) | Blocked | Blocked | PASS |
| A-03 | Correction: future time, other employee, cashier deciding, manager deciding own, deciding twice | Blocked | Blocked | PASS |
| A-04 | Manager approves correction | Separate correction event added, original kept | 3 events (in, break_out, correction) | PASS |
| H-01 | Shift: second open, cashier open, owner close, cashier close | Blocked | Blocked | PASS |
| H-02 | Close with cash mismatch and no note | Blocked | Blocked | PASS |
| H-03 | Manager closes: expected = opening + cash sales | 1000+79 = 1079, variance 0 | 1079.00 / 0.00 | PASS |
| H-04 | Edit closed shift | Blocked | Blocked | PASS |
| U-03 | Attendance and Shifts screens with mock server (desktop+phone): punch button states, team table, correction approve buttons, close shift → report modal | Works | Works, no JS errors | PASS (frontend only) |
| W-01 | site_content upsert by owner; cashier write | Owner ok, cashier blocked | As expected | PASS |
| U-04 | Report center + Website editor + legal pages with mock server (desktop+phone): search, sort, CSV file content, print window, drill-down to receipt, promos page shows saved text, approvals inbox | Works | Works, no JS errors | PASS (frontend only) |
| U-01 | Page loads (#/ #/menu #/login #/account #/staff/*) in Chromium, no JS errors | No errors | No errors | PASS (static, no backend) |
| NOT TESTED | Real login, employee creation via Edge Function, valid manager PIN, POS/Kitchen UI against live site, print, tablet/phone, refunds, purchase flow, backups | — | — | NOT RUN |
| U-02 | Simulated cashier (mock server, Chromium desktop+phone): login by Employee ID, nav limited to POS/Menu/Alerts, add items, quick cash, charge, receipt, discount → manager PIN → authorized sale | All steps work | As expected, no JS errors | PASS (frontend only; mock server, not real Supabase) |
