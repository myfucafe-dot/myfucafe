-- Work schedules: one shift per staff member per day. Read: own row, or owner/admin/manager/hr. Write: only via set_schedule (owner/admin/manager/hr), audited.
create table public.work_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  work_date date not null,
  start_time time not null,
  end_time time not null,
  note text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (user_id, work_date),
  check (end_time <> start_time),
  check (length(coalesce(note,'')) <= 200)
);
alter table public.work_schedules enable row level security;
create policy sched_read on public.work_schedules for select to authenticated using (
  (user_id = (select auth.uid()) and (select public.app_role()) <> 'customer')
  or (select public.app_role()) in ('owner','admin','manager','hr'));
revoke all on public.work_schedules from anon, authenticated;
grant select on public.work_schedules to authenticated;
-- set_schedule(p_user,p_date,p_start,p_end,p_note): date window today-7 .. today+120, staff only, null start/end clears the day.
-- (function body as applied to the database)
