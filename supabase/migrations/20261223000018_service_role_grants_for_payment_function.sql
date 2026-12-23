-- create-payment (Edge Function, service role) needs to read the order and its items,
-- flag the order as paid online, and record the checkout attempt. Nothing more.
grant select on public.orders, public.order_items to service_role;
grant update (pay_online) on public.orders to service_role;
grant select, insert on public.payment_attempts to service_role;
