-- DEVELOPMENT ONLY. Sample menu so you can try the POS. Do NOT run this in production.
-- Edit names and prices to match the real menu (or add products yourself in Supabase > Table Editor).
-- Safe to run twice: existing codes are skipped.

insert into public.categories (name, sort_order) values
  ('Coffee', 1), ('Non-Coffee', 2), ('Bread and Pastry', 3)
on conflict (name) do nothing;

with items (code, name, cat, price, cost, icon, track, stock) as (
  values
    ('C01', 'Espresso',         'Coffee',           90,  25, '☕', false,  0),
    ('C02', 'Americano',        'Coffee',           110, 28, '☕', false,  0),
    ('C03', 'Cappuccino',       'Coffee',           135, 38, '☕', false,  0),
    ('C04', 'Cafe Latte',       'Coffee',           140, 40, '☕', false,  0),
    ('C05', 'Spanish Latte',    'Coffee',           150, 45, '☕', false,  0),
    ('N01', 'Matcha Latte',     'Non-Coffee',       150, 48, '🍵', false,  0),
    ('N02', 'Hot Chocolate',    'Non-Coffee',       130, 40, '🍫', false,  0),
    ('P01', 'Milk Bun',         'Bread and Pastry', 55,  18, '🍞', true,  20),
    ('P02', 'Pandesal (6 pcs)', 'Bread and Pastry', 45,  15, '🥖', true,  20),
    ('P03', 'Ensaymada',        'Bread and Pastry', 75,  26, '🥐', true,  20),
    ('P04', 'Melon Pan',        'Bread and Pastry', 85,  30, '🍈', true,  20),
    ('P05', 'Ube Cheese Bun',   'Bread and Pastry', 80,  28, '🍠', true,  20)
),
new_products as (
  insert into public.products (code, name, category_id, price, icon, track_stock, stock_qty, reorder_level)
  select i.code, i.name, c.id, i.price, i.icon, i.track, i.stock, 5
  from items i
  join public.categories c on c.name = i.cat
  on conflict (code) do nothing
  returning id, code
)
insert into public.product_costs (product_id, cost)
select n.id, i.cost
from new_products n
join items i on i.code = n.code
on conflict (product_id) do nothing;
