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
| U-01 | Page loads (#/ #/menu #/login #/account #/staff/*) in Chromium, no JS errors | No errors | No errors | PASS (static, no backend) |
| NOT TESTED | Real login, employee creation via Edge Function, valid manager PIN, POS/Kitchen UI against live site, print, tablet/phone, refunds, purchase flow, backups | — | — | NOT RUN |
