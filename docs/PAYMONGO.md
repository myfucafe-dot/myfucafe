# Online payment (PayMongo) - INTERNAL

Status: built, TEST MODE ONLY until the Owner adds the keys and approves live mode. Nothing here has been tested against the real PayMongo service.

## How it works
1. Customer places the order (`place_order`), choosing "Pay now online". The order is created as GCASH/pending.
2. The browser calls `/api/functions/v1/create-payment` with the order token only. The Edge Function reads the order and items from the database, checks the total, and asks PayMongo for a Checkout Session. The amount never comes from the browser.
3. The customer pays on the PayMongo page (GCash, Maya or card). MYFU never sees or stores card details.
4. PayMongo calls the Edge Function `paymongo-webhook`. It verifies the signature, re-fetches the payment from PayMongo, then `apply_online_payment` marks the order paid (idempotent, amount-checked, audited).
5. The track page updates by itself and shows "Payment received".

If the keys are not set, the site hides the online option and orders are paid at the counter.

## Database (already applied, created in a separate session)
`payment_attempts`, `payment_events`, `orders.pay_online`, `orders.online_method`, function `apply_online_payment` (service role only). Staff may mark counter payments with `mark_order_paid` (owner/admin/manager/cashier).

## Owner setup (do not send keys in chat)
Supabase Dashboard > Edge Functions > Secrets, add: `PAYMONGO_SECRET_KEY` (sk_test_...), `PAYMONGO_WEBHOOK_SECRET` (whsk_...), optional `SITE_URL`.
PayMongo Dashboard > Developers > Webhooks: URL `https://mprkveuensckimrldire.supabase.co/functions/v1/paymongo-webhook`, event `checkout_session.payment.paid`.
Test with a PayMongo test payment, check the order shows Paid, then ask for approval before using live keys.

## Worker
The site proxy allows only POST `/functions/v1/create-payment` for this feature. The webhook is never exposed through the site.

## Deployment rule
Edge Function source lives in Supabase; the site is deployed only by pushing to `main`. Do not upload the Worker directly: it replaces the GitHub build.

## Payment check without the webhook (`verify-payment`)
If PayMongo does not deliver webhooks, orders would stay "pending" even after paying. The edge function `verify-payment` takes only the order token, asks PayMongo directly for the checkout status, and records the payment through the same idempotent, amount-checked `apply_online_payment` function. The tracking page calls it automatically on load and has an "I already paid. Check my payment" button. The webhook is still the main path: register it in PayMongo (Developers > Webhooks) at `https://<project>.supabase.co/functions/v1/paymongo-webhook`, event `checkout_session.payment.paid`.
