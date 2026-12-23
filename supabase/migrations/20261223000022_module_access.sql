-- Owner can switch OFF a screen for a role (admin, manager, cashier, kitchen). Narrowing only: never grants more than the built-in role rules.
-- Table module_access(role,module,allowed); read by staff; written only by set_module_access (owner only, audited; command/settings/alerts cannot be switched off).
create table public.module_access (
  role text not null, module text not null, allowed boolean not null default true,
  updated_by uuid references public.profiles(id), updated_at timestamptz not null default now(),
  primary key (role, module), check (role in ('admin','manager','cashier','kitchen')), check (module ~ '^[a-z]{2,20}$'));
alter table public.module_access enable row level security;
create policy module_access_read on public.module_access for select to authenticated using ((select public.app_role()) <> 'customer');
revoke all on public.module_access from anon, authenticated;
grant select on public.module_access to authenticated;
-- set_module_access(p_role,p_module,p_allowed): see the applied migration for the function body.
