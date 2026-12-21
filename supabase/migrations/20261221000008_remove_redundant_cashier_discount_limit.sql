-- Removes the settings.max_cashier_discount_pct check from complete_sale; discount_policies + manager PIN is the control.
do $$
declare d text;
begin
  select pg_get_functiondef('public.complete_sale(jsonb,numeric,text,numeric,text,text,text)'::regprocedure) into d;
  d := replace(d, E'  if v_role = ''cashier'' and v_pct > (select max_cashier_discount_pct from public.settings where id = 1) then\n    raise exception ''discount is above your limit; ask a manager'' using errcode = ''42501'';\n  end if;\n', '');
  execute d;
end $$;
