# MYFU Café: Security Audit

Checked 2026-12-23 with the Supabase security advisor and manual review. This is an internal review, not an independent audit or legal compliance certificate.

## Good
- RLS on all 51 public tables; unneeded TRUNCATE/TRIGGER/REFERENCES privileges revoked (migration 17).
- Browser holds only the publishable key. Service-role and PayMongo keys live in Supabase secrets.
- Worker allows only listed API paths; strict CSP; camera only for this site.
- Payment is confirmed only from PayMongo (signed webhook or direct lookup), amount-checked and idempotent. Card data never enters this system.
- Audit log cannot be altered. Staff are deactivated, not deleted. PINs are hashed and unreadable.

## Open findings
| # | Severity | Finding | Owner action |
|---|---|---|---|
| 1 | High | A PayMongo test secret key and webhook secret were pasted in chat. They are test-mode but must be rotated. | Regenerate in PayMongo, re-enter in Supabase secrets |
| 2 | High | GitHub repository is public. | Make it private |
| 3 | Medium | Leaked-password protection is off. | Supabase Auth settings |
| 4 | Medium | Auth Site URL / redirect URLs not confirmed, affects reset and confirmation emails. | Set in Supabase Auth |
| 5 | Info | Advisor lists SECURITY DEFINER functions callable by signed-in users. This is intentional; each checks the caller's role inside. Not every function has had an individual negative test. | Test plan in KNOWN_ISSUES |
| 6 | Info | Locked tables with no policy are intentional. | None |
| 7 | Medium | `/api/functions/v1/verify-payment` and `create-payment` are public by design (order token required). No CAPTCHA yet; create-payment is limited to 6 per hour per order. | Consider Turnstile |

## Not tested
Real-device kiosk, real PayMongo payment, real email flows, load, penetration testing.
