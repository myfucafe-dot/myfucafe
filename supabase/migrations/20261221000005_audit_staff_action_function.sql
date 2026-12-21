create or replace function public.audit_staff_action(p_event text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(public.app_role(), '') not in ('owner','admin','manager') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform public.log_event(left(p_event, 60), left(coalesce(p_note, ''), 300));
end $$;
revoke execute on function public.audit_staff_action(text, text) from public, anon;
grant execute on function public.audit_staff_action(text, text) to authenticated;
