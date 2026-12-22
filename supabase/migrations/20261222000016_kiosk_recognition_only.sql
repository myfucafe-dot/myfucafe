-- The kiosk is for recognition only: no name list, no manual requests from the kiosk.
-- Manual corrections stay in Attendance (employee login), approved by a Manager.
create or replace function public.kiosk_ready() returns boolean
language sql stable security definer set search_path = '' as $$ select public._is_kiosk() $$;
revoke all on function public.kiosk_ready() from public, anon;
grant execute on function public.kiosk_ready() to authenticated;
revoke execute on function public.kiosk_roster() from authenticated;
revoke execute on function public.kiosk_request_manual(uuid,text,text,text) from authenticated;
