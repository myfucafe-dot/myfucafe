-- Attendance (immutable events + approved corrections) and Shifts (Manager closes, sealed report). Additive.

create or replace function public.protect_immutable() returns trigger language plpgsql set search_path = '' as $$
begin raise exception '% records cannot be changed or deleted', tg_table_name; end $$;

-- ---------- attendance events ----------
create table if not exists public.attendance_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  event_type text not null check (event_type in ('time_in','break_out','break_in','time_out')),
  occurred_at timestamptz not null default now(),
  business_date date not null default ((now() at time zone 'Asia/Manila')::date),
  source text not null default 'punch' check (source in ('punch','correction')),
  correction_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists attendance_events_user_time on public.attendance_events (user_id, occurred_at);
drop trigger if exists attendance_events_immutable on public.attendance_events;
create trigger attendance_events_immutable before update or delete on public.attendance_events for each row execute function public.protect_immutable();
alter table public.attendance_events enable row level security;
drop policy if exists attendance_events_select on public.attendance_events;
create policy attendance_events_select on public.attendance_events for select to authenticated
  using (user_id = (select auth.uid()) or (select public.app_role()) in ('owner','admin','manager'));
revoke all on public.attendance_events from anon, authenticated;
grant select on public.attendance_events to authenticated;

create or replace function public.attendance_punch(p_event text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_t text; v_at timestamptz; v_ok boolean; v_now timestamptz := now();
begin
  if coalesce(public.app_role(),'') not in ('owner','admin','manager','cashier','kitchen') then raise exception 'not allowed' using errcode='42501'; end if;
  if p_event not in ('time_in','break_out','break_in','time_out') then raise exception 'invalid attendance event'; end if;
  perform pg_advisory_xact_lock(hashtext('att' || v_uid::text));
  select event_type, occurred_at into v_t, v_at from public.attendance_events where user_id = v_uid order by occurred_at desc, created_at desc limit 1;
  v_ok := case p_event
    when 'time_in'   then v_t is null or v_t = 'time_out'
    when 'break_out' then v_t in ('time_in','break_in')
    when 'break_in'  then v_t = 'break_out'
    when 'time_out'  then v_t in ('time_in','break_in') end;
  if not coalesce(v_ok,false) then raise exception 'You cannot % now (last record: %)', replace(p_event,'_',' '), coalesce(v_t,'none'); end if;
  if v_at is not null and v_now - v_at < interval '5 seconds' then raise exception 'Please wait a few seconds'; end if;
  insert into public.attendance_events (user_id, event_type, occurred_at) values (v_uid, p_event, v_now);
  perform public.log_event('ATTENDANCE_' || upper(p_event), '');
  return v_now;
end $$;
revoke execute on function public.attendance_punch(text) from public, anon;
grant execute on function public.attendance_punch(text) to authenticated;

-- ---------- attendance corrections (separate adjustment; original stays) ----------
create table if not exists public.attendance_corrections (
  id uuid primary key default gen_random_uuid(),
  ref_no text unique not null,
  user_id uuid not null references public.profiles(id),
  requested_by uuid not null references public.profiles(id),
  event_type text not null check (event_type in ('time_in','break_out','break_in','time_out')),
  proposed_at timestamptz not null,
  reason text not null check (char_length(btrim(reason)) between 3 and 300),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid references public.profiles(id), decided_at timestamptz,
  decision_note text not null default '', adjustment_event_id uuid,
  created_at timestamptz not null default now()
);
create or replace function public.corrections_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' or old.status <> 'pending' then raise exception 'decided corrections cannot be changed'; end if;
  return new;
end $$;
drop trigger if exists attendance_corrections_guard on public.attendance_corrections;
create trigger attendance_corrections_guard before update or delete on public.attendance_corrections for each row execute function public.corrections_guard();
alter table public.attendance_corrections enable row level security;
drop policy if exists attendance_corrections_select on public.attendance_corrections;
create policy attendance_corrections_select on public.attendance_corrections for select to authenticated
  using (user_id = (select auth.uid()) or requested_by = (select auth.uid()) or (select public.app_role()) in ('owner','admin','manager'));
revoke all on public.attendance_corrections from anon, authenticated;
grant select on public.attendance_corrections to authenticated;

create or replace function public.request_attendance_correction(p_user uuid, p_event text, p_at timestamptz, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_role text := public.app_role(); v_id uuid; v_n int; v_ref text;
begin
  if coalesce(v_role,'') not in ('owner','admin','manager','cashier','kitchen') then raise exception 'not allowed' using errcode='42501'; end if;
  if p_user is distinct from v_uid and v_role not in ('owner','admin','manager') then raise exception 'you can only request for yourself' using errcode='42501'; end if;
  if not exists (select 1 from public.profiles where id = p_user and active and role <> 'customer') then raise exception 'unknown employee'; end if;
  if p_event not in ('time_in','break_out','break_in','time_out') then raise exception 'invalid attendance event'; end if;
  if p_at is null or p_at >= now() or p_at < now() - interval '14 days' then raise exception 'time must be in the past 14 days'; end if;
  if char_length(btrim(coalesce(p_reason,''))) < 3 then raise exception 'a reason is required'; end if;
  perform pg_advisory_xact_lock(70012);
  select count(*) + 1 into v_n from public.attendance_corrections where (created_at at time zone 'Asia/Manila')::date = (now() at time zone 'Asia/Manila')::date;
  v_ref := 'MYFU-ATT-' || to_char(now() at time zone 'Asia/Manila','YYYYMMDD') || '-' || lpad(v_n::text,4,'0');
  insert into public.attendance_corrections (ref_no, user_id, requested_by, event_type, proposed_at, reason)
  values (v_ref, p_user, v_uid, p_event, p_at, btrim(p_reason)) returning id into v_id;
  perform public.log_event('ATTENDANCE_CORRECTION_REQUEST', v_ref);
  perform public.notify(array['owner','manager'], 'attendance_correction', 'Attendance correction ' || v_ref, left(btrim(p_reason),120), '#/staff/attendance');
  return v_id;
end $$;
revoke execute on function public.request_attendance_correction(uuid,text,timestamptz,text) from public, anon;
grant execute on function public.request_attendance_correction(uuid,text,timestamptz,text) to authenticated;

create or replace function public.decide_attendance_correction(p_id uuid, p_approve boolean, p_note text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare c public.attendance_corrections%rowtype; v_uid uuid := (select auth.uid()); v_role text := public.app_role(); v_ev uuid;
begin
  if coalesce(v_role,'') not in ('owner','manager') then raise exception 'only a Manager or the Owner can decide corrections' using errcode='42501'; end if;
  select * into c from public.attendance_corrections where id = p_id and status = 'pending' for update;
  if not found then raise exception 'request not found or already decided'; end if;
  if v_role <> 'owner' and (c.requested_by = v_uid or c.user_id = v_uid) then raise exception 'you cannot decide a correction about yourself' using errcode='42501'; end if;
  if not p_approve and char_length(btrim(coalesce(p_note,''))) < 3 then raise exception 'a reason is required to reject'; end if;
  if p_approve then
    insert into public.attendance_events (user_id, event_type, occurred_at, business_date, source, correction_id)
    values (c.user_id, c.event_type, c.proposed_at, (c.proposed_at at time zone 'Asia/Manila')::date, 'correction', c.id) returning id into v_ev;
  end if;
  update public.attendance_corrections set status = case when p_approve then 'approved' else 'rejected' end,
    decided_by = v_uid, decided_at = now(), decision_note = left(btrim(coalesce(p_note,'')),300), adjustment_event_id = v_ev where id = p_id;
  perform public.log_event('ATTENDANCE_CORRECTION_' || case when p_approve then 'APPROVED' else 'REJECTED' end, c.ref_no);
end $$;
revoke execute on function public.decide_attendance_correction(uuid,boolean,text) from public, anon;
grant execute on function public.decide_attendance_correction(uuid,boolean,text) to authenticated;

create or replace function public.attendance_summary(p_from date, p_to date) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if public.app_role() not in ('owner','admin','manager') then raise exception 'not allowed' using errcode='42501'; end if;
  return (select coalesce(jsonb_agg(x order by x->>'name'),'[]') from (
    select jsonb_build_object('name', coalesce(p.full_name, p.username), 'role', p.role,
      'days', count(distinct e.business_date) filter (where e.event_type = 'time_in'),
      'worked_hours', round(coalesce(sum(extract(epoch from e.occurred_at - e.prev_at)) filter (where e.event_type in ('break_out','time_out') and e.prev_t in ('time_in','break_in')),0)/3600.0, 2),
      'break_minutes', round(coalesce(sum(extract(epoch from e.occurred_at - e.prev_at)) filter (where e.event_type = 'break_in' and e.prev_t = 'break_out'),0)/60.0, 1),
      'open_sessions', count(*) filter (where e.event_type = 'time_in') - count(*) filter (where e.event_type = 'time_out'),
      'corrections', count(*) filter (where e.source = 'correction')) x
    from (select ev.*, lag(ev.event_type) over w prev_t, lag(ev.occurred_at) over w prev_at
          from public.attendance_events ev where ev.business_date between p_from and p_to
          window w as (partition by ev.user_id order by ev.occurred_at, ev.created_at)) e
    join public.profiles p on p.id = e.user_id group by p.id, p.full_name, p.username, p.role) q);
end $$;
revoke execute on function public.attendance_summary(date,date) from public, anon;
grant execute on function public.attendance_summary(date,date) to authenticated;

-- ---------- shifts ----------
create table if not exists public.shifts (
  id uuid primary key default gen_random_uuid(),
  ref_no text unique not null,
  business_date date not null,
  opened_by uuid not null references public.profiles(id),
  opened_at timestamptz not null default now(),
  opening_cash numeric(12,2) not null check (opening_cash >= 0),
  status text not null default 'open' check (status in ('open','closed')),
  closed_by uuid references public.profiles(id), closed_at timestamptz,
  expected_cash numeric(12,2), actual_cash numeric(12,2), variance numeric(12,2),
  notes text not null default '', report jsonb
);
create unique index if not exists shifts_one_open on public.shifts ((true)) where status = 'open';
create or replace function public.shifts_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' or old.status = 'closed' then raise exception 'shift records cannot be changed or deleted once closed'; end if;
  return new;
end $$;
drop trigger if exists shifts_guard_trg on public.shifts;
create trigger shifts_guard_trg before update or delete on public.shifts for each row execute function public.shifts_guard();
alter table public.shifts enable row level security;
drop policy if exists shifts_select on public.shifts;
create policy shifts_select on public.shifts for select to authenticated using ((select public.app_role()) in ('owner','admin','manager'));
revoke all on public.shifts from anon, authenticated;
grant select on public.shifts to authenticated;

create or replace function public.open_shift(p_opening_cash numeric) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := gen_random_uuid(); v_n int; v_ref text; v_d date := (now() at time zone 'Asia/Manila')::date;
begin
  if coalesce(public.app_role(),'') not in ('owner','admin','manager') then raise exception 'not allowed' using errcode='42501'; end if;
  if p_opening_cash is null or p_opening_cash < 0 then raise exception 'opening cash must be 0 or more'; end if;
  if exists (select 1 from public.shifts where status = 'open') then raise exception 'a shift is already open'; end if;
  perform pg_advisory_xact_lock(70013);
  select count(*) + 1 into v_n from public.shifts where business_date = v_d;
  v_ref := 'SHF-' || to_char(v_d,'YYYYMMDD') || '-' || lpad(v_n::text,2,'0');
  insert into public.shifts (id, ref_no, business_date, opened_by, opening_cash) values (v_id, v_ref, v_d, (select auth.uid()), round(p_opening_cash,2));
  perform public.log_event('SHIFT_OPEN', v_ref || ' cash ' || p_opening_cash::text);
  return v_id;
end $$;
revoke execute on function public.open_shift(numeric) from public, anon;
grant execute on function public.open_shift(numeric) to authenticated;

create or replace function public.close_shift(p_actual_cash numeric, p_notes text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.shifts%rowtype; v_now timestamptz := now(); v_cash numeric := 0; v_in numeric := 0; v_out numeric := 0; v_refund numeric := 0;
  v_exp numeric; v_var numeric; v_rep jsonb; v_name text;
begin
  if coalesce(public.app_role(),'') <> 'manager' then raise exception 'only a Manager can close a shift' using errcode='42501'; end if;
  if p_actual_cash is null or p_actual_cash < 0 then raise exception 'enter the counted cash'; end if;
  select * into s from public.shifts where status = 'open' for update;
  if not found then raise exception 'no open shift'; end if;
  select coalesce(sum(total),0) into v_cash from public.sales where status = 'completed' and payment_method = 'CASH' and created_at >= s.opened_at and created_at <= v_now;
  select coalesce(sum(total),0) into v_refund from public.sales where status = 'voided' and payment_method = 'CASH' and voided_at >= s.opened_at and voided_at <= v_now and created_at < s.opened_at;
  select coalesce(sum(amount) filter (where entry_type = 'IN'),0), coalesce(sum(amount) filter (where entry_type = 'OUT'),0) into v_in, v_out
    from public.cash_entries where not voided and created_at >= s.opened_at and created_at <= v_now;
  v_exp := s.opening_cash + v_cash + v_in - v_out - v_refund;
  v_var := round(p_actual_cash,2) - v_exp;
  if v_var <> 0 and char_length(btrim(coalesce(p_notes,''))) < 3 then raise exception 'a note is required when the cash does not match'; end if;
  select coalesce(full_name, username) into v_name from public.profiles where id = (select auth.uid());
  v_rep := jsonb_build_object(
    'shift', s.ref_no, 'business_date', s.business_date, 'opened_at', s.opened_at, 'closed_at', v_now,
    'opened_by', (select coalesce(full_name, username) from public.profiles where id = s.opened_by), 'closed_by', v_name,
    'opening_cash', s.opening_cash,
    'sales', (select jsonb_build_object('count', count(*), 'total', coalesce(sum(total),0), 'discounts', coalesce(sum(discount_amount),0))
              from public.sales where status = 'completed' and created_at >= s.opened_at and created_at <= v_now),
    'by_payment', (select coalesce(jsonb_object_agg(payment_method, t),'{}') from (select payment_method, sum(total) t from public.sales where status = 'completed' and created_at >= s.opened_at and created_at <= v_now group by payment_method) z),
    'by_cashier', (select coalesce(jsonb_agg(jsonb_build_object('name', n, 'count', c, 'total', t) order by t desc),'[]') from (select coalesce(p.full_name, p.username, 'unknown') n, count(*) c, sum(s2.total) t from public.sales s2 left join public.profiles p on p.id = s2.cashier_id where s2.status = 'completed' and s2.created_at >= s.opened_at and s2.created_at <= v_now group by 1) z),
    'voids', (select jsonb_build_object('count', count(*), 'total', coalesce(sum(total),0)) from public.sales where status = 'voided' and voided_at >= s.opened_at and voided_at <= v_now),
    'cash_in', v_in, 'cash_out', v_out, 'cash_sales', v_cash, 'cash_refunds_prior_sales', v_refund,
    'expected_cash', v_exp, 'actual_cash', round(p_actual_cash,2), 'variance', v_var,
    'open_kitchen_tickets', (select count(*) from public.kitchen_tickets where status <> 'completed'),
    'pending_approvals', (select count(*) from public.approval_requests where status = 'pending'),
    'notes', left(btrim(coalesce(p_notes,'')),500),
    'basis', 'Sales are counted by their server timestamp between shift open and close. Expected cash = opening cash + cash sales + cash-in - cash-out - cash refunds of earlier sales. Calculated from records, not an audited statement.');
  update public.shifts set status = 'closed', closed_by = (select auth.uid()), closed_at = v_now, expected_cash = v_exp, actual_cash = round(p_actual_cash,2),
    variance = v_var, notes = left(btrim(coalesce(p_notes,'')),500), report = v_rep where id = s.id;
  perform public.log_event('SHIFT_CLOSE', s.ref_no || ' variance ' || v_var::text);
  return v_rep;
end $$;
revoke execute on function public.close_shift(numeric,text) from public, anon;
grant execute on function public.close_shift(numeric,text) to authenticated;
