-- Six separate roles: customer, cashier, kitchen, manager, admin, owner.
-- Enforced in the database (RLS + functions), not only in the screens.
alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('customer','cashier','kitchen','manager','admin','owner'));

-- Function role checks (patched in place so the rest of each function is unchanged)
do $$
declare d text;
begin
  select pg_get_functiondef('public.complete_sale(jsonb,numeric,text,numeric,text,text,text)'::regprocedure) into d;
  d := replace(d, $q$not in ('owner', 'cashier')$q$, $q$not in ('owner', 'admin', 'manager', 'cashier')$q$);
  execute d;
  select pg_get_functiondef('public.void_sale(uuid)'::regprocedure) into d;
  d := replace(d, $q$public.app_role() is distinct from 'owner'$q$, $q$coalesce(public.app_role(), '') not in ('owner', 'admin', 'manager')$q$);
  execute d;
  select pg_get_functiondef('public.adjust_stock(uuid,text,integer,text)'::regprocedure) into d;
  d := replace(d, $q$public.app_role() is distinct from 'owner'$q$, $q$coalesce(public.app_role(), '') not in ('owner', 'admin', 'manager')$q$);
  execute d;
  select pg_get_functiondef('public.clock_in()'::regprocedure) into d;
  d := replace(d, $q$not in ('owner', 'cashier', 'kitchen')$q$, $q$not in ('owner', 'admin', 'manager', 'cashier', 'kitchen')$q$);
  execute d;
  select pg_get_functiondef('public.clock_out()'::regprocedure) into d;
  d := replace(d, $q$not in ('owner', 'cashier', 'kitchen')$q$, $q$not in ('owner', 'admin', 'manager', 'cashier', 'kitchen')$q$);
  execute d;
end $$;

-- Staff management through functions only (no direct profile writes)
create or replace function public.set_staff_role(p_user_id uuid, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me text := public.app_role(); v_target text;
begin
  if v_me not in ('owner','admin') or v_me is null then raise exception 'not allowed' using errcode='42501'; end if;
  if p_role not in ('customer','cashier','kitchen','manager','admin','owner') then raise exception 'invalid role'; end if;
  if p_user_id = (select auth.uid()) then raise exception 'you cannot change your own role'; end if;
  select role into v_target from public.profiles where id = p_user_id;
  if not found then raise exception 'user not found'; end if;
  if v_me = 'admin' and (v_target in ('admin','owner') or p_role in ('admin','owner')) then
    raise exception 'only the owner can manage admin and owner roles' using errcode='42501';
  end if;
  update public.profiles set role = p_role where id = p_user_id;
  perform public.log_event('ROLE CHANGE', p_user_id::text || ' ' || v_target || ' -> ' || p_role);
end $$;

create or replace function public.set_staff_active(p_user_id uuid, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me text := public.app_role(); v_target text;
begin
  if v_me not in ('owner','admin') or v_me is null then raise exception 'not allowed' using errcode='42501'; end if;
  if p_user_id = (select auth.uid()) then raise exception 'you cannot deactivate yourself'; end if;
  select role into v_target from public.profiles where id = p_user_id;
  if not found then raise exception 'user not found'; end if;
  if v_me = 'admin' and v_target in ('admin','owner') then raise exception 'only the owner can manage admin and owner accounts' using errcode='42501'; end if;
  update public.profiles set active = p_active where id = p_user_id;
  perform public.log_event('ACCOUNT ' || case when p_active then 'ENABLED' else 'DISABLED' end, p_user_id::text);
end $$;
revoke execute on function public.set_staff_role(uuid,text), public.set_staff_active(uuid,boolean) from public, anon;
grant execute on function public.set_staff_role(uuid,text), public.set_staff_active(uuid,boolean) to authenticated;

-- Policies
drop policy categories_owner_delete on public.categories; drop policy categories_owner_insert on public.categories;
drop policy categories_owner_update on public.categories; drop policy categories_select on public.categories;
create policy categories_select on public.categories for select to anon, authenticated using (active or (select app_role()) in ('owner','admin','manager'));
create policy categories_write_ins on public.categories for insert to authenticated with check ((select app_role()) in ('owner','admin'));
create policy categories_write_upd on public.categories for update to authenticated using ((select app_role()) in ('owner','admin')) with check ((select app_role()) in ('owner','admin'));
create policy categories_write_del on public.categories for delete to authenticated using ((select app_role()) in ('owner','admin'));

drop policy products_owner_delete on public.products; drop policy products_owner_insert on public.products;
drop policy products_owner_update on public.products; drop policy products_select on public.products;
create policy products_select on public.products for select to anon, authenticated using (active or (select app_role()) in ('owner','admin','manager'));
create policy products_write_ins on public.products for insert to authenticated with check ((select app_role()) in ('owner','admin'));
create policy products_write_upd on public.products for update to authenticated using ((select app_role()) in ('owner','admin')) with check ((select app_role()) in ('owner','admin'));
create policy products_write_del on public.products for delete to authenticated using ((select app_role()) = 'owner');

drop policy profiles_select on public.profiles; drop policy profiles_owner_update on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (id = (select auth.uid()) or (select app_role()) in ('owner','admin'));

drop policy sales_select on public.sales;
create policy sales_select on public.sales for select to authenticated using (
  (select app_role()) in ('owner','admin','manager')
  or ((select app_role()) = 'cashier' and cashier_id = (select auth.uid()) and business_date = (now() at time zone 'Asia/Manila')::date)
  or ((select app_role()) = 'kitchen' and business_date = (now() at time zone 'Asia/Manila')::date));

drop policy stock_movements_owner_select on public.stock_movements;
create policy stock_movements_select on public.stock_movements for select to authenticated using ((select app_role()) in ('owner','admin','manager'));

drop policy audit_owner_select on public.audit_log;
create policy audit_select on public.audit_log for select to authenticated using ((select app_role()) in ('owner','admin'));

drop policy cash_entries_owner on public.cash_entries;
create policy cash_entries_manage on public.cash_entries for all to authenticated using ((select app_role()) in ('owner','admin','manager')) with check ((select app_role()) in ('owner','admin','manager'));

drop policy time_entries_select on public.time_entries;
create policy time_entries_select on public.time_entries for select to authenticated using (user_id = (select auth.uid()) or (select app_role()) in ('owner','admin','manager'));

drop policy settings_owner_update on public.settings;
create policy settings_update on public.settings for update to authenticated using ((select app_role()) in ('owner','admin')) with check ((select app_role()) in ('owner','admin'));

-- Table privileges needed for the policies above to be usable (RLS still decides who)
grant insert, update, delete on public.categories, public.products to authenticated;
grant insert, update on public.product_costs to authenticated;
grant insert, update on public.cash_entries to authenticated;
grant update on public.settings to authenticated;
