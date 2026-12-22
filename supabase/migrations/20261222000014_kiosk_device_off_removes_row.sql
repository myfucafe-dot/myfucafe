-- Turning a kiosk account off now removes its kiosk row (previously the account could never be enrolled again).
-- Also revokes any face consent of an account that becomes a kiosk, and removes its templates.
create or replace function public.set_kiosk_device(p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_role text;
begin
  if coalesce(public.app_role(),'') <> 'owner' then raise exception 'only the Owner can set up a kiosk' using errcode='42501'; end if;
  select role into v_role from public.profiles where id = p_user and active;
  if v_role is null or v_role not in ('kitchen','cashier') then raise exception 'use a separate Kitchen or Cashier account for the kiosk'; end if;
  if p_on then
    delete from public.face_templates where user_id = p_user;
    update public.face_consents set withdrawn_at = now() where user_id = p_user and withdrawn_at is null;
    insert into public.kiosk_devices (user_id, created_by) values (p_user, (select auth.uid()))
      on conflict (user_id) do update set active = true;
  else
    delete from public.kiosk_devices where user_id = p_user;
  end if;
  perform public.log_event('KIOSK_DEVICE_' || case when p_on then 'ON' else 'OFF' end, (select username from public.profiles where id = p_user));
end $$;
