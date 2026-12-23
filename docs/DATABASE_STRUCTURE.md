# MYFU Café: Database Structure

Source: live database, checked 2026-12-23. All 51 tables in `public` have RLS enabled.

## Access pattern
- Signed-in staff can mostly only SELECT. Every write goes through a function (RPC) that checks the role.
- Anonymous visitors can only call `place_order`, `track_order`, `find_order`, `app_role`, and read public menu/content tables.
- Tables with RLS and **no policy** are locked: nobody can read them from the browser, only functions and the service role: `attendance_photos`, `face_attempts`, `face_templates`, `kiosk_devices`, `payment_events`.

## Tables by area (SELECT policy name in brackets)
- **Menu / site:** categories, products (owner/admin can write), site_content (owner/admin write), settings (owner/admin update), store_status
- **Orders (online):** orders, order_items, order_events, payment_attempts, payment_events (locked)
- **POS / sales:** sales, sale_items, sale_item_costs (owner only), shifts, cash_entries, daily_counters, discount_authorizations, discount_policies, approval_policies, approval_requests, product_costs (owner only)
- **Kitchen:** kitchen_tickets
- **Inventory:** ingredients, inventory_ledger, stock_movements, recipe_items, recipe_history, suppliers, purchase_requests, purchase_receipts, expenses
- **People:** profiles, staff_pins (no read access at all)
- **Attendance:** attendance_events (immutable), attendance_corrections, attendance_photos (locked), time_entries, face_consents, face_templates (locked), face_attempts (locked), kiosk_devices (locked), leave_applications
- **Communication:** announcements, announcement_acks, conversations, conversation_members, messages, notifications, notification_reads, support_conversations, support_messages
- **Audit:** audit_log (immutable by trigger)

Migrations are in `supabase/migrations/` in order and are the exact definition.
