-- MYFU Cafe foundation schema (development)
-- Design rules:
--  * Every table has Row Level Security enabled.
--  * Sales, stock, audit and time-clock writes go ONLY through server-side functions,
--    so totals, stock and receipt numbers cannot be forged from a browser.
--  * Product cost and sale costs are owner-only.
--  * New sign-ups are always 'customer'. Staff roles are granted by an owner.

-- ============ tables ============

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username ~ '^[a-z0-9._-]{3,20}$'),
  full_name text not null default '',
  role text not null default 'customer' check (role in ('owner','cashier','kitchen','customer')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null default 0,
  active boolean not null default true
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  category_id uuid references public.categories(id) on delete set null,
  price numeric(10,2) not null check (price >= 0),
  icon text not null default '☕',
  track_stock boolean not null default false,
  stock_qty int not null default 0 check (stock_qty >= 0),
  reorder_level int not null default 5 check (reorder_level >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.product_costs (
  product_id uuid primary key references public.products(id) on delete cascade,
  cost numeric(10,2) not null default 0 check (cost >= 0)
);

create table public.daily_counters (
  business_date date primary key,
  n int not null default 0
);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  receipt_no text not null unique,
  queue_no int not null,
  business_date date not null,
  cashier_id uuid not null references public.profiles(id),
  source text not null default 'pos' check (source in ('pos','online')),
  order_type text not null check (order_type in ('DINE-IN','TAKE-OUT','PICK-UP')),
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  discount_pct numeric(5,2) not null default 0 check (discount_pct between 0 and 100),
  discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0),
  total numeric(12,2) not null default 0 check (total >= 0),
  payment_method text not null check (payment_method in ('CASH','GCASH','CARD')),
  amount_received numeric(12,2) not null default 0 check (amount_received >= 0),
  change_given numeric(12,2) not null default 0 check (change_given >= 0),
  table_name text not null default '',
  remarks text not null default '',
  status text not null default 'completed' check (status in ('completed','voided')),
  voided_by uuid references public.profiles(id),
  voided_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete restrict,
  product_id uuid references public.products(id) on delete set null,
  code text not null,
  name text not null,
  unit_price numeric(10,2) not null check (unit_price >= 0),
  qty int not null check (qty > 0),
  line_total numeric(12,2) not null check (line_total >= 0)
);

create table public.sale_item_costs (
  sale_item_id uuid primary key references public.sale_items(id) on delete cascade,
  unit_cost numeric(10,2) not null default 0 check (unit_cost >= 0)
);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  movement_type text not null check (movement_type in ('sale','void_return','receive','remove','count')),
  qty_change int not null,
  qty_after int not null,
  note text not null default '',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.cash_entries (
  id uuid primary key default gen_random_uuid(),
  business_date date not null default ((now() at time zone 'Asia/Manila')::date),
  entry_type text not null check (entry_type in ('IN','OUT')),
  category text not null,
  amount numeric(12,2) not null check (amount > 0),
  note text not null default '',
  voided boolean not null default false,
  created_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  clock_in timestamptz not null default now(),
  clock_out timestamptz
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id),
  event text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table public.settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'MYFU FOOD AND BEVERAGE STALL',
  address text not null default 'City of Calamba, Laguna',
  receipt_footer text not null default 'Thank you! Please come again.',
  currency text not null default '₱',
  low_stock_default int not null default 5
);
insert into public.settings (id) values (1);

-- indexes on foreign keys and common filters
create index on public.products (category_id);
create index on public.sales (business_date);
create index on public.sales (cashier_id);
create index on public.sales (voided_by);
create index on public.sale_items (sale_id);
create index on public.sale_items (product_id);
create index on public.stock_movements (product_id);
create index on public.stock_movements (created_by);
create index on public.cash_entries (business_date);
create index on public.cash_entries (created_by);
create index on public.time_entries (user_id);
create index on public.audit_log (created_at);
create index on public.audit_log (user_id);

-- ============ helper functions ============

create function public.app_role()
returns text
language sql stable security definer set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid()) and active
$$;

create function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), 'customer');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.log_event(p_event text, p_note text)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.audit_log (user_id, event, note) values ((select auth.uid()), p_event, coalesce(p_note, ''))
$$;

-- ============ business functions ============

create function public.complete_sale(
  p_items jsonb,
  p_discount_pct numeric,
  p_method text,
  p_received numeric,
  p_order_type text,
  p_table text,
  p_remarks text
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_role text := public.app_role();
  v_uid uuid := (select auth.uid());
  v_date date := (now() at time zone 'Asia/Manila')::date;
  v_pct numeric := least(100, greatest(0, coalesce(p_discount_pct, 0)));
  v_queue int;
  v_no text;
  v_sale_id uuid := gen_random_uuid();
  v_sub numeric(12,2) := 0;
  v_disc numeric(12,2);
  v_total numeric(12,2);
  v_item jsonb;
  v_prod public.products%rowtype;
  v_qty int;
  v_item_id uuid;
  v_new_stock int;
begin
  if coalesce(v_role, '') not in ('owner', 'cashier') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_method is null or p_method not in ('CASH', 'GCASH', 'CARD') then
    raise exception 'invalid payment method';
  end if;
  if p_order_type is null or p_order_type not in ('DINE-IN', 'TAKE-OUT', 'PICK-UP') then
    raise exception 'invalid order type';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty order';
  end if;

  insert into public.daily_counters (business_date, n) values (v_date, 1)
  on conflict (business_date) do update set n = public.daily_counters.n + 1
  returning n into v_queue;

  v_no := 'MF' || to_char(v_date, 'YYMMDD') || '-' || lpad(v_queue::text, 3, '0') || '-' || upper(substr(md5(random()::text), 1, 3));

  insert into public.sales (id, receipt_no, queue_no, business_date, cashier_id, order_type,
                            payment_method, amount_received, table_name, remarks)
  values (v_sale_id, v_no, v_queue, v_date, v_uid, p_order_type,
          p_method, greatest(0, coalesce(p_received, 0)), coalesce(p_table, ''), coalesce(p_remarks, ''));

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'qty')::int;
    if v_qty is null or v_qty <= 0 then
      raise exception 'invalid quantity';
    end if;

    select * into v_prod from public.products
    where code = (v_item->>'code') and active for update;
    if not found then
      raise exception 'unknown or inactive product: %', v_item->>'code';
    end if;
    if v_prod.track_stock and v_prod.stock_qty < v_qty then
      raise exception 'not enough stock for %', v_prod.name;
    end if;

    insert into public.sale_items (sale_id, product_id, code, name, unit_price, qty, line_total)
    values (v_sale_id, v_prod.id, v_prod.code, v_prod.name, v_prod.price, v_qty, round(v_prod.price * v_qty, 2))
    returning id into v_item_id;

    insert into public.sale_item_costs (sale_item_id, unit_cost)
    values (v_item_id, coalesce((select c.cost from public.product_costs c where c.product_id = v_prod.id), 0));

    v_sub := v_sub + round(v_prod.price * v_qty, 2);

    if v_prod.track_stock then
      update public.products set stock_qty = stock_qty - v_qty
      where id = v_prod.id returning stock_qty into v_new_stock;
      insert into public.stock_movements (product_id, movement_type, qty_change, qty_after, note, created_by)
      values (v_prod.id, 'sale', -v_qty, v_new_stock, v_no, v_uid);
    end if;
  end loop;

  v_disc := round(v_sub * v_pct / 100, 2);
  v_total := v_sub - v_disc;

  if coalesce(p_received, 0) < v_total then
    raise exception 'amount received is less than the total';
  end if;

  update public.sales
  set subtotal = v_sub, discount_pct = v_pct, discount_amount = v_disc, total = v_total,
      amount_received = p_received, change_given = round(p_received - v_total, 2)
  where id = v_sale_id;

  perform public.log_event('SALE', v_no || ' ' || v_total::text);
  return v_sale_id;
end;
$$;

create function public.void_sale(p_sale_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_sale public.sales%rowtype;
  v_row record;
  v_new int;
begin
  if public.app_role() is distinct from 'owner' then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select * into v_sale from public.sales where id = p_sale_id for update;
  if not found then
    raise exception 'sale not found';
  end if;
  if v_sale.status = 'voided' then
    raise exception 'sale already voided';
  end if;

  update public.sales set status = 'voided', voided_by = v_uid, voided_at = now() where id = p_sale_id;

  for v_row in
    select si.product_id, si.qty
    from public.sale_items si
    join public.products p on p.id = si.product_id
    where si.sale_id = p_sale_id and p.track_stock
  loop
    update public.products set stock_qty = stock_qty + v_row.qty
    where id = v_row.product_id returning stock_qty into v_new;
    insert into public.stock_movements (product_id, movement_type, qty_change, qty_after, note, created_by)
    values (v_row.product_id, 'void_return', v_row.qty, v_new, v_sale.receipt_no, v_uid);
  end loop;

  perform public.log_event('VOID SALE', v_sale.receipt_no);
end;
$$;

create function public.adjust_stock(p_product_id uuid, p_action text, p_qty int, p_note text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_old int;
  v_new int;
begin
  if public.app_role() is distinct from 'owner' then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_qty is null or p_qty < 0 then
    raise exception 'invalid quantity';
  end if;

  select stock_qty into v_old from public.products
  where id = p_product_id and track_stock for update;
  if not found then
    raise exception 'product not found or stock is not tracked';
  end if;

  if p_action = 'receive' then
    v_new := v_old + p_qty;
  elsif p_action = 'remove' then
    if p_qty > v_old then
      raise exception 'stock cannot go below zero';
    end if;
    v_new := v_old - p_qty;
  elsif p_action = 'count' then
    v_new := p_qty;
  else
    raise exception 'invalid action';
  end if;

  update public.products set stock_qty = v_new where id = p_product_id;
  insert into public.stock_movements (product_id, movement_type, qty_change, qty_after, note, created_by)
  values (p_product_id, p_action, v_new - v_old, v_new, coalesce(p_note, ''), v_uid);

  perform public.log_event('STOCK ' || upper(p_action), p_product_id::text || ' ' || v_old::text || ' -> ' || v_new::text);
end;
$$;

create function public.clock_in()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if coalesce(public.app_role(), '') not in ('owner', 'cashier', 'kitchen') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if exists (select 1 from public.time_entries where user_id = v_uid and clock_out is null) then
    raise exception 'already timed in';
  end if;
  insert into public.time_entries (user_id) values (v_uid);
  perform public.log_event('TIME IN', '');
end;
$$;

create function public.clock_out()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if coalesce(public.app_role(), '') not in ('owner', 'cashier', 'kitchen') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.time_entries set clock_out = now() where user_id = v_uid and clock_out is null;
  if not found then
    raise exception 'not timed in';
  end if;
  perform public.log_event('TIME OUT', '');
end;
$$;

-- ============ function privileges ============

revoke all on function public.app_role() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.log_event(text, text) from public, anon, authenticated;
revoke all on function public.complete_sale(jsonb, numeric, text, numeric, text, text, text) from public, anon, authenticated;
revoke all on function public.void_sale(uuid) from public, anon, authenticated;
revoke all on function public.adjust_stock(uuid, text, int, text) from public, anon, authenticated;
revoke all on function public.clock_in() from public, anon, authenticated;
revoke all on function public.clock_out() from public, anon, authenticated;

-- app_role() is evaluated inside RLS policies, so both roles need it
grant execute on function public.app_role() to anon, authenticated;
grant execute on function public.complete_sale(jsonb, numeric, text, numeric, text, text, text) to authenticated;
grant execute on function public.void_sale(uuid) to authenticated;
grant execute on function public.adjust_stock(uuid, text, int, text) to authenticated;
grant execute on function public.clock_in() to authenticated;
grant execute on function public.clock_out() to authenticated;

-- ============ Row Level Security ============

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_costs enable row level security;
alter table public.daily_counters enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.sale_item_costs enable row level security;
alter table public.stock_movements enable row level security;
alter table public.cash_entries enable row level security;
alter table public.time_entries enable row level security;
alter table public.audit_log enable row level security;
alter table public.settings enable row level security;

-- profiles: see your own row; owner sees and edits all. No client inserts/deletes.
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.app_role()) = 'owner');
create policy profiles_owner_update on public.profiles for update to authenticated
  using ((select public.app_role()) = 'owner')
  with check ((select public.app_role()) = 'owner');

-- menu: public can read active items (no cost); owner manages
create policy categories_select on public.categories for select to anon, authenticated
  using (active or (select public.app_role()) = 'owner');
create policy categories_owner_insert on public.categories for insert to authenticated
  with check ((select public.app_role()) = 'owner');
create policy categories_owner_update on public.categories for update to authenticated
  using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');
create policy categories_owner_delete on public.categories for delete to authenticated
  using ((select public.app_role()) = 'owner');

create policy products_select on public.products for select to anon, authenticated
  using (active or (select public.app_role()) = 'owner');
create policy products_owner_insert on public.products for insert to authenticated
  with check ((select public.app_role()) = 'owner');
create policy products_owner_update on public.products for update to authenticated
  using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');
create policy products_owner_delete on public.products for delete to authenticated
  using ((select public.app_role()) = 'owner');

-- costs: owner only
create policy product_costs_owner on public.product_costs for all to authenticated
  using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');
create policy sale_item_costs_owner_select on public.sale_item_costs for select to authenticated
  using ((select public.app_role()) = 'owner');

-- sales (read only; writes happen via complete_sale / void_sale)
create policy sales_select on public.sales for select to authenticated
  using (
    (select public.app_role()) = 'owner'
    or ((select public.app_role()) = 'cashier' and cashier_id = (select auth.uid())
        and business_date = (now() at time zone 'Asia/Manila')::date)
    or ((select public.app_role()) = 'kitchen'
        and business_date = (now() at time zone 'Asia/Manila')::date)
  );
create policy sale_items_select on public.sale_items for select to authenticated
  using (exists (select 1 from public.sales s where s.id = sale_id));

-- owner-only records
create policy stock_movements_owner_select on public.stock_movements for select to authenticated
  using ((select public.app_role()) = 'owner');
create policy cash_entries_owner on public.cash_entries for all to authenticated
  using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');
create policy audit_owner_select on public.audit_log for select to authenticated
  using ((select public.app_role()) = 'owner');

-- time clock: see your own entries; owner sees all (writes via clock_in / clock_out)
create policy time_entries_select on public.time_entries for select to authenticated
  using (user_id = (select auth.uid()) or (select public.app_role()) = 'owner');

-- settings: public read (store name for receipts and website); owner updates
create policy settings_select on public.settings for select to anon, authenticated using (true);
create policy settings_owner_update on public.settings for update to authenticated
  using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');

-- daily_counters has RLS on and no policies: only the server functions can touch it.
