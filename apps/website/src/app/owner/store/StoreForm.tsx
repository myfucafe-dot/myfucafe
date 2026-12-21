"use client";

import { useActionState } from "react";
import { saveStore } from "./actions";
import Status from "@/components/Status";
import { btnCls, inputCls, labelCls } from "@/components/ui";

export default function StoreForm({ s }: { s: { store_name: string; address: string; receipt_footer: string } }) {
  const [state, action, pending] = useActionState(saveStore, {});
  return (
    <form action={action} className="max-w-lg rounded-2xl border border-line bg-card p-6">
      <label className={labelCls} htmlFor="store_name">Store name</label>
      <input id="store_name" name="store_name" defaultValue={s.store_name} required className={inputCls} />
      <label className={labelCls} htmlFor="address">Address</label>
      <input id="address" name="address" defaultValue={s.address} className={inputCls} />
      <label className={labelCls} htmlFor="receipt_footer">Receipt message</label>
      <input id="receipt_footer" name="receipt_footer" defaultValue={s.receipt_footer} className={inputCls} />
      <button disabled={pending} className={`${btnCls} mt-5`}>{pending ? "Saving…" : "Save"}</button>
      <Status state={state} />
    </form>
  );
}
