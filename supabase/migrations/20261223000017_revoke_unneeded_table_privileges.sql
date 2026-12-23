-- The browser roles never need TRUNCATE, TRIGGER or REFERENCES on any table.
do $$ declare t record; begin
  for t in select schemaname, tablename from pg_tables where schemaname='public' loop
    execute format('revoke truncate, trigger, references on table %I.%I from anon, authenticated', t.schemaname, t.tablename);
  end loop;
end $$;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;
