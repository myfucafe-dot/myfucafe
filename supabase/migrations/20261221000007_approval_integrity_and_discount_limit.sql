-- Approval integrity (self-approval block, validation, reference numbers, decision notes)
-- and a server-enforced cashier discount limit. Additive; no data is dropped.

alter table public.approval_requests add column if not exists ref_no text unique;
alter table public.approval_requests add column if not exists decision_note text not null default '';
create unique index if not exists approval_one_pending on public.approval_requests (sale_id, type) where status = 'pending';

alter table public.settings add column if not exists max_cashier_discount_pct numeric(5,2) not null default 20
  check (max_cashier_discount_pct between 0 and 100);

create or replace function public.request_approval(p_type text, p_sale_id uuid, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_role text := public.app_role(); v_uid uuid := (select auth.uid()); v_sale public.sales%rowtype; v_id uuid; v_n int; v_ref text;
begin
  if coalesce(v_role,'') not in ('owner','admin','manager','cashier') then raise exception 'not allowed' using errcode='42501'; end if;
  if p_type not in ('void','refund','discount') then raise exception 'invalid request type'; end if;
  if char_length(btrim(coalesce(p_reason,''))) < 3 then raise exception 'a reason is required'; end if;
  select * into v_sale from public.sales where id = p_sale_id;
  if not found then raise exception 'sale not found'; end if;
  if v_role = 'cashier' and v_sale.cashier_id <> v_uid then raise exception 'you can only request for your own sales' using errcode='42501'; end if;
  if v_sale.status = 'voided' then raise exception 'sale already voided'; end if;
  if exists (select 1 from public.approval_requests where sale_id = p_sale_id and type = p_type and status = 'pending') then
    raise exception 'a request for this sale is already waiting for approval';
  end if;
  perform pg_advisory_xact_lock(70011);
  select count(*) + 1 into v_n from public.approval_requests where (created_at at time zone 'Asia/Manila')::date = (now() at time zone 'Asia/Manila')::date;
  v_ref := 'MYFU-APR-' || to_char(now() at time zone 'Asia/Manila', 'YYYYMMDD') || '-' || lpad(v_n::text, 4, '0');
  insert into public.approval_requests (type, sale_id, reason, requested_by, ref_no)
  values (p_type, p_sale_id, btrim(p_reason), v_uid, v_ref) returning id into v_id;
  perform public.log_event('APPROVAL_REQUEST', v_ref || ' ' || p_type || ' ' || v_sale.receipt_no);
  return v_id;
end $$;

drop function if exists public.decide_approval(uuid, boolean);
create or replace function public.decide_approval(p_id uuid, p_approve boolean, p_note text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare v public.approval_requests%rowtype; v_role text := public.app_role(); v_uid uuid := (select auth.uid());
begin
  if coalesce(v_role,'') not in ('owner','admin','manager') then raise exception 'not allowed' using errcode='42501'; end if;
  select * into v from public.approval_requests where id = p_id and status = 'pending' for update;
  if not found then raise exception 'request not found or already decided'; end if;
  if v.requested_by = v_uid and v_role <> 'owner' then raise exception 'you cannot approve your own request' using errcode='42501'; end if;
  if not p_approve and char_length(btrim(coalesce(p_note,''))) < 3 then raise exception 'a reason is required to reject'; end if;
  if p_approve and v.type = 'void' and v.sale_id is not null then perform public.void_sale(v.sale_id); end if;
  update public.approval_requests set status = case when p_approve then 'approved' else 'rejected' end,
    decided_by = v_uid, decided_at = now(), decision_note = left(btrim(coalesce(p_note,'')), 300) where id = p_id;
  perform public.log_event('APPROVAL_' || case when p_approve then 'APPROVED' else 'REJECTED' end,
    coalesce(v.ref_no, v.id::text) || ' ' || v.type || coalesce(' - ' || nullif(btrim(p_note),''), ''));
end $$;
revoke execute on function public.decide_approval(uuid, boolean, text) from public, anon;
grant execute on function public.decide_approval(uuid, boolean, text) to authenticated;

-- NOTE: a cashier discount limit was applied here first, then removed (20261221000008)
-- because the manager-PIN discount authorization (discount_policies) replaces it.
