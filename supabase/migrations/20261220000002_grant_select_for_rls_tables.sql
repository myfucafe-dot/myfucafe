-- Table privileges were missing, so RLS policies could never run.
-- Read-only grants; RLS still decides which rows are visible.
-- (Already applied to the myfu-development project.)
grant select on public.categories, public.products, public.settings to anon, authenticated;
grant select on public.profiles, public.sales, public.sale_items, public.time_entries,
  public.product_costs, public.sale_item_costs, public.stock_movements, public.audit_log, public.cash_entries to authenticated;
