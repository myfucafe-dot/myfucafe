-- Lets a customer find their own order with the order number AND the phone number used.
-- Returns only the private tracking token (the same one in the order link). A wrong guess
-- returns nothing and is slowed down, and the order number has a random part.
create or replace function public.find_order(p_order_no text, p_phone text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid; n text := right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 10);
begin
  if char_length(coalesce(p_order_no,'')) not between 6 and 30 or char_length(n) < 7 then
    perform pg_sleep(0.5); return null;
  end if;
  select o.token into v from public.orders o
   where upper(o.order_no) = upper(trim(p_order_no))
     and right(regexp_replace(o.phone, '\D', '', 'g'), 10) = n
   limit 1;
  if v is null then perform pg_sleep(0.5); end if;
  return v;
end $$;
revoke all on function public.find_order(text, text) from public;
grant execute on function public.find_order(text, text) to anon, authenticated;
