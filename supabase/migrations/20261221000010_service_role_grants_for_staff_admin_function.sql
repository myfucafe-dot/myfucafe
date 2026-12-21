-- The Edge Function staff-admin runs with the service role and needs these (it was getting 403 on profiles).
grant select, update on public.profiles to service_role;
grant insert on public.audit_log to service_role;
grant execute on function public.next_employee_id() to service_role;
