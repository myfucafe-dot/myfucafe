-- Face attendance kiosk (Owner-approved design, 2026-12-22)
-- * Server-side matching: browsers send a 128-number descriptor; the DATABASE decides who it is.
-- * Templates are numbers only and are NOT readable by any client (RLS on, no policies, no grants).
-- * A photo is stored with every kiosk punch (Owner decision) and is deleted after a retention period.
-- * Not recognised -> employee asks for a Manager-approved manual punch (existing correction flow).

alter table public.attendance_events drop constraint attendance_events_source_check;
alter table public.attendance_events add constraint attendance_events_source_check check (source in ('punch','correction','kiosk'));

alter table public.settings add column if not exists face_retention_days int not null default 60 check (face_retention_days between 7 and 365);

create table public.face_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  descriptor float8[] not null check (array_length(descriptor,1) = 128),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index on public.face_templates(user_id);
alter table public.face_templates enable row level security;

create table public.face_consents (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  notice_version text not null,
  consented_at timestamptz not null default now(),
  recorded_by uuid references public.profiles(id),
  withdrawn_at timestamptz
);
alter table public.face_consents enable row level security;
create policy face_consents_read on public.face_consents for select to authenticated
  using (user_id = (select auth.uid()) or public.app_role() in ('owner','admin','manager'));
grant select on public.face_consents to authenticated;

create table public.kiosk_devices (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  label text not null default 'Attendance kiosk',
  active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.kiosk_devices enable row level security;

create table public.attendance_photos (
  event_id uuid primary key references public.attendance_events(id) on delete cascade,
  image text not null check (left(image,23) = 'data:image/jpeg;base64,' and length(image) <= 80000),
  match_distance numeric,
  created_at timestamptz not null default now()
);
create index on public.attendance_photos(created_at);
alter table public.attendance_photos enable row level security;

create table public.face_attempts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('not_recognised','manual_request')),
  kiosk_user uuid references public.profiles(id),
  claimed_user uuid references public.profiles(id),
  best_distance numeric,
  correction_id uuid references public.attendance_corrections(id) on delete set null,
  image text not null check (left(image,23) = 'data:image/jpeg;base64,' and length(image) <= 80000),
  created_at timestamptz not null default now()
);
create index on public.face_attempts(created_at);
alter table public.face_attempts enable row level security;

-- no direct table access for clients at all; everything goes through the functions below
revoke all on public.face_templates, public.kiosk_devices, public.attendance_photos, public.face_attempts from anon, authenticated;

-- ---------- helpers (not callable by clients) ----------
create or replace function public._face_vec(p jsonb) returns float8[]
language plpgsql immutable set search_path = '' as $$
declare v float8[];
begin
  if p is null or jsonb_typeof(p) <> 'array' or jsonb_array_length(p) <> 128 then raise exception 'invalid face data'; end if;
  select array_agg(e::float8 order by o) into v from jsonb_array_elements_text(p) with ordinality as t(e,o);
  if exists (select 1 from unnest(v) x where x is null or x = 'NaN'::float8 or abs(x) > 10) then raise exception 'invalid face data'; end if;
  return v;
end $$;

create or replace function public._is_kiosk() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.kiosk_devices k join public.profiles p on p.id = k.user_id
                 where k.user_id = (select auth.uid()) and k.active and p.active)
$$;

-- best and second-best employee for a descriptor
create or replace function public._face_match(p_desc jsonb)
returns table(user_id uuid, dist float8, margin float8)
language plpgsql stable security definer set search_path = '' as $$
declare v float8[] := public._face_vec(p_desc);
begin
  return query
  with per as (
    select t.user_id as uid, min((select sqrt(sum(power(u.x - u.y, 2))) from unnest(t.descriptor, v) as u(x,y))) as d
    from public.face_templates t
    join public.face_consents c on c.user_id = t.user_id and c.withdrawn_at is null
    join public.profiles p on p.id = t.user_id and p.active and p.role <> 'customer'
    group by t.user_id
  ), r as (select uid, d, row_number() over (order by d) as rn from per)
  select a.uid, a.d, (select b.d from r b where b.rn = 2) - a.d from r a where a.rn = 1;
end $$;

create or replace function public._next_events(p_user uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select case (select event_type from public.attendance_events where user_id = p_user order by occurred_at desc, created_at desc limit 1)
    when null then array['time_in'] when 'time_out' then array['time_in']
    when 'time_in' then array['break_out','time_out'] when 'break_in' then array['break_out','time_out']
    when 'break_out' then array['break_in'] end
$$;

create or replace function public._face_purge() returns void
language plpgsql security definer set search_path = '' as $$
declare d int := (select face_retention_days from public.settings limit 1);
begin
  delete from public.attendance_photos where created_at < now() - make_interval(days => d);
  delete from public.face_attempts where created_at < now() - make_interval(days => d);
end $$;

-- ---------- enrolment / consent (Owner, Admin, Manager) ----------
create or replace function public.enroll_face(p_user uuid, p_descriptors jsonb, p_notice text)
returns int language plpgsql security definer set search_path = '' as $$
declare v_role text := public.app_role(); v_n int; v_vec float8[]; v_i int; v_other record;
begin
  if coalesce(v_role,'') not in ('owner','admin','manager') then raise exception 'not allowed' using errcode='42501'; end if;
  if not exists (select 1 from public.profiles where id = p_user and active and role <> 'customer') then raise exception 'unknown employee'; end if;
  if exists (select 1 from public.kiosk_devices where user_id = p_user) then raise exception 'a kiosk device account cannot be enrolled'; end if;
  if coalesce(btrim(p_notice),'') = '' then raise exception 'the employee must accept the privacy notice first'; end if;
  if jsonb_typeof(p_descriptors) <> 'array' then raise exception 'invalid face data'; end if;
  v_n := jsonb_array_length(p_descriptors);
  if v_n < 3 or v_n > 5 then raise exception 'capture 3 to 5 samples'; end if;
  for v_i in 0 .. v_n - 1 loop
    v_vec := public._face_vec(p_descriptors -> v_i);
    select p.user_id, p.d into v_other from (
      select t.user_id, (select sqrt(sum(power(u.x - u.y, 2))) from unnest(t.descriptor, v_vec) as u(x,y)) as d
      from public.face_templates t join public.face_consents c on c.user_id = t.user_id and c.withdrawn_at is null
      where t.user_id <> p_user) p order by p.d limit 1;
    if v_other.d is not null and v_other.d < 0.4 then raise exception 'This face looks like another enrolled employee. Enrolment stopped.'; end if;
  end loop;
  delete from public.face_templates where user_id = p_user;
  for v_i in 0 .. v_n - 1 loop
    insert into public.face_templates (user_id, descriptor, created_by) values (p_user, public._face_vec(p_descriptors -> v_i), (select auth.uid()));
  end loop;
  insert into public.face_consents (user_id, notice_version, consented_at, recorded_by, withdrawn_at)
    values (p_user, left(btrim(p_notice), 40), now(), (select auth.uid()), null)
    on conflict (user_id) do update set notice_version = excluded.notice_version, consented_at = now(), recorded_by = excluded.recorded_by, withdrawn_at = null;
  perform public.log_event('FACE_ENROLLED', (select coalesce(username, full_name) from public.profiles where id = p_user));
  return v_n;
end $$;

create or replace function public.remove_face(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(public.app_role(),'') not in ('owner','admin','manager') then raise exception 'not allowed' using errcode='42501'; end if;
  delete from public.face_templates where user_id = p_user;
  update public.face_consents set withdrawn_at = now() where user_id = p_user and withdrawn_at is null;
  perform public.log_event('FACE_REMOVED', (select coalesce(username, full_name) from public.profiles where id = p_user));
end $$;

create or replace function public.face_roster() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(public.app_role(),'') not in ('owner','admin','manager') then raise exception 'not allowed' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'name', p.full_name, 'username', p.username, 'role', p.role,
      'samples', (select count(*) from public.face_templates t where t.user_id = p.id),
      'consented_at', c.consented_at, 'withdrawn_at', c.withdrawn_at,
      'kiosk', exists (select 1 from public.kiosk_devices k where k.user_id = p.id and k.active)) order by p.full_name)
    from public.profiles p left join public.face_consents c on c.user_id = p.id
    where p.active and p.role <> 'customer'), '[]'::jsonb);
end $$;

create or replace function public.set_kiosk_device(p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_role text;
begin
  if coalesce(public.app_role(),'') <> 'owner' then raise exception 'only the Owner can set up a kiosk' using errcode='42501'; end if;
  select role into v_role from public.profiles where id = p_user and active;
  if v_role is null or v_role not in ('kitchen','cashier') then raise exception 'use a separate Kitchen or Cashier account for the kiosk'; end if;
  if p_on then
    delete from public.face_templates where user_id = p_user;
    insert into public.kiosk_devices (user_id, created_by) values (p_user, (select auth.uid()))
      on conflict (user_id) do update set active = true;
  else
    update public.kiosk_devices set active = false where user_id = p_user;
  end if;
  perform public.log_event('KIOSK_DEVICE_' || case when p_on then 'ON' else 'OFF' end, (select username from public.profiles where id = p_user));
end $$;

create or replace function public.set_face_retention(p_days int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(public.app_role(),'') <> 'owner' then raise exception 'only the Owner can change this' using errcode='42501'; end if;
  if p_days < 7 or p_days > 365 then raise exception 'choose 7 to 365 days'; end if;
  update public.settings set face_retention_days = p_days;
  perform public._face_purge();
  perform public.log_event('FACE_RETENTION_SET', p_days::text);
end $$;

-- ---------- kiosk (runs under the kiosk device account only) ----------
create or replace function public.kiosk_identify(p_desc jsonb, p_photo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m record; v_kiosk uuid := (select auth.uid());
begin
  if not public._is_kiosk() then raise exception 'not a kiosk device' using errcode='42501'; end if;
  select * into m from public._face_match(p_desc);
  if m.user_id is not null and m.dist <= 0.45 and (m.margin is null or m.margin >= 0.06) then
    return jsonb_build_object('matched', true, 'user_id', m.user_id,
      'name', (select full_name from public.profiles where id = m.user_id),
      'next', to_jsonb(public._next_events(m.user_id)), 'distance', round(m.dist::numeric, 3));
  end if;
  if p_photo is not null and not exists (select 1 from public.face_attempts where kiosk_user = v_kiosk and kind = 'not_recognised' and created_at > now() - interval '10 seconds') then
    insert into public.face_attempts (kind, kiosk_user, best_distance, image) values ('not_recognised', v_kiosk, round(m.dist::numeric, 3), p_photo);
  end if;
  return jsonb_build_object('matched', false);
end $$;

create or replace function public.kiosk_punch(p_desc jsonb, p_event text, p_photo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m record; v_uid uuid; v_name text; v_t text; v_at timestamptz; v_ok boolean; v_now timestamptz := now(); v_id uuid;
begin
  if not public._is_kiosk() then raise exception 'not a kiosk device' using errcode='42501'; end if;
  if p_event not in ('time_in','break_out','break_in','time_out') then raise exception 'invalid attendance event'; end if;
  if p_photo is null or left(p_photo,23) <> 'data:image/jpeg;base64,' or length(p_photo) > 80000 then raise exception 'a photo is required'; end if;
  select * into m from public._face_match(p_desc);
  if m.user_id is null or m.dist > 0.45 or (m.margin is not null and m.margin < 0.06) then raise exception 'Face not recognised'; end if;
  v_uid := m.user_id;
  select full_name into v_name from public.profiles where id = v_uid;
  perform pg_advisory_xact_lock(hashtext('att' || v_uid::text));
  select event_type, occurred_at into v_t, v_at from public.attendance_events where user_id = v_uid order by occurred_at desc, created_at desc limit 1;
  v_ok := p_event = any (public._next_events(v_uid));
  if not coalesce(v_ok, false) then raise exception '% cannot % now (last record: %)', v_name, replace(p_event,'_',' '), coalesce(v_t,'none'); end if;
  if v_at is not null and v_now - v_at < interval '5 seconds' then raise exception 'Please wait a few seconds'; end if;
  insert into public.attendance_events (user_id, event_type, occurred_at, source) values (v_uid, p_event, v_now, 'kiosk') returning id into v_id;
  insert into public.attendance_photos (event_id, image, match_distance) values (v_id, p_photo, round(m.dist::numeric, 3));
  perform public.log_event('ATTENDANCE_KIOSK_' || upper(p_event), coalesce((select username from public.profiles where id = v_uid), v_name));
  perform public._face_purge();
  return jsonb_build_object('name', v_name, 'event', p_event, 'at', v_now);
end $$;

create or replace function public.kiosk_roster() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._is_kiosk() then raise exception 'not a kiosk device' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.full_name) order by p.full_name)
    from public.profiles p where p.active and p.role <> 'customer'
      and not exists (select 1 from public.kiosk_devices k where k.user_id = p.id)), '[]'::jsonb);
end $$;

create or replace function public.kiosk_request_manual(p_user uuid, p_event text, p_reason text, p_photo text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_n int; v_ref text; v_id uuid; v_name text;
begin
  if not public._is_kiosk() then raise exception 'not a kiosk device' using errcode='42501'; end if;
  select full_name into v_name from public.profiles where id = p_user and active and role <> 'customer'
    and not exists (select 1 from public.kiosk_devices k where k.user_id = p_user);
  if v_name is null then raise exception 'unknown employee'; end if;
  if p_event not in ('time_in','break_out','break_in','time_out') then raise exception 'invalid attendance event'; end if;
  if char_length(btrim(coalesce(p_reason,''))) < 3 then raise exception 'a reason is required'; end if;
  if p_photo is null or left(p_photo,23) <> 'data:image/jpeg;base64,' or length(p_photo) > 80000 then raise exception 'a photo is required'; end if;
  if exists (select 1 from public.attendance_corrections where user_id = p_user and event_type = p_event and status = 'pending') then raise exception 'A request for this is already waiting for a Manager'; end if;
  perform pg_advisory_xact_lock(70012);
  select count(*) + 1 into v_n from public.attendance_corrections where (created_at at time zone 'Asia/Manila')::date = (now() at time zone 'Asia/Manila')::date;
  v_ref := 'MYFU-ATT-' || to_char(now() at time zone 'Asia/Manila','YYYYMMDD') || '-' || lpad(v_n::text,4,'0');
  insert into public.attendance_corrections (ref_no, user_id, requested_by, event_type, proposed_at, reason)
    values (v_ref, p_user, (select auth.uid()), p_event, now(), 'Kiosk, face not recognised: ' || left(btrim(p_reason), 240)) returning id into v_id;
  insert into public.face_attempts (kind, kiosk_user, claimed_user, correction_id, image) values ('manual_request', (select auth.uid()), p_user, v_id, p_photo);
  perform public.log_event('ATTENDANCE_KIOSK_MANUAL_REQUEST', v_ref);
  perform public.notify(array['owner','manager'], 'attendance_correction', 'Kiosk manual punch ' || v_ref, v_name || ': ' || left(btrim(p_reason),100), '#/staff/attendance');
  return v_ref;
end $$;

-- Manager view of the kiosk: punches with photos, unrecognised attempts, manual requests
create or replace function public.kiosk_log(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(public.app_role(),'') not in ('owner','admin','manager') then raise exception 'not allowed' using errcode='42501'; end if;
  return jsonb_build_object(
    'punches', coalesce((select jsonb_agg(x order by x.at desc) from (
      select e.id, pr.full_name as name, e.event_type as event, e.occurred_at as at, ph.match_distance as distance, ph.image
      from public.attendance_events e join public.attendance_photos ph on ph.event_id = e.id join public.profiles pr on pr.id = e.user_id
      where e.business_date between p_from and p_to order by e.occurred_at desc limit 100) x), '[]'::jsonb),
    'attempts', coalesce((select jsonb_agg(y order by y.at desc) from (
      select a.id, a.kind, a.created_at as at, a.best_distance as distance, a.image, pr.full_name as claimed, c.ref_no, c.status, c.event_type as event
      from public.face_attempts a left join public.profiles pr on pr.id = a.claimed_user left join public.attendance_corrections c on c.id = a.correction_id
      where (a.created_at at time zone 'Asia/Manila')::date between p_from and p_to order by a.created_at desc limit 100) y), '[]'::jsonb));
end $$;

-- execute rights: signed-in users only (the functions check the role / kiosk flag themselves)
do $$
declare f text;
begin
  foreach f in array array[
    'enroll_face(uuid,jsonb,text)','remove_face(uuid)','face_roster()','set_kiosk_device(uuid,boolean)','set_face_retention(integer)',
    'kiosk_identify(jsonb,text)','kiosk_punch(jsonb,text,text)','kiosk_roster()','kiosk_request_manual(uuid,text,text,text)','kiosk_log(date,date)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array['_face_vec(jsonb)','_is_kiosk()','_face_match(jsonb)','_next_events(uuid)','_face_purge()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;
