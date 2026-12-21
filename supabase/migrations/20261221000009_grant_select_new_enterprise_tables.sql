-- RLS policies already restrict rows by role; these tables simply lacked the SELECT privilege.
-- NOT granted on purpose: staff_pins (PIN hashes), daily_counters, discount_authorizations.
grant select on public.kitchen_tickets, public.notifications, public.notification_reads, public.discount_policies,
  public.ingredients, public.recipe_items, public.recipe_history, public.inventory_ledger, public.suppliers,
  public.approval_policies, public.purchase_requests, public.purchase_receipts, public.expenses to authenticated;
