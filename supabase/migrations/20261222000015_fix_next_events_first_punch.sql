-- Bug found by test: a person with no attendance record yet could never do a first Time In (NULL compared with WHEN NULL).
create or replace function public._next_events(p_user uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select case coalesce((select event_type from public.attendance_events where user_id = p_user order by occurred_at desc, created_at desc limit 1), 'none')
    when 'none' then array['time_in'] when 'time_out' then array['time_in']
    when 'time_in' then array['break_out','time_out'] when 'break_in' then array['break_out','time_out']
    when 'break_out' then array['break_in'] end
$$;
revoke all on function public._next_events(uuid) from public, anon, authenticated;
