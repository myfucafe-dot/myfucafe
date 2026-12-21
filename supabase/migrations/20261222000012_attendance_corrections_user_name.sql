alter table public.attendance_corrections add column if not exists user_name text not null default '';
create or replace function public.corrections_set_name() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select coalesce(full_name, username, '') into new.user_name from public.profiles where id = new.user_id;
  return new;
end $$;
drop trigger if exists attendance_corrections_name on public.attendance_corrections;
create trigger attendance_corrections_name before insert on public.attendance_corrections for each row execute function public.corrections_set_name();
