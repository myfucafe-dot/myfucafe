"use client";

import { useActionState } from "react";
import { createStaff } from "./actions";
import Status from "@/components/Status";
import { btnCls, inputCls, labelCls } from "@/components/ui";

export default function CreateStaffForm() {
  const [state, action, pending] = useActionState(createStaff, {});
  return (
    <form action={action} className="grid gap-x-3 sm:grid-cols-2">
      <div>
        <label className={labelCls} htmlFor="sf_name">Full name</label>
        <input id="sf_name" name="full_name" required className={inputCls} />
      </div>
      <div>
        <label className={labelCls} htmlFor="sf_email">Email</label>
        <input id="sf_email" name="email" type="email" required className={inputCls} />
      </div>
      <div>
        <label className={labelCls} htmlFor="sf_pw">Starting password</label>
        <input id="sf_pw" name="password" type="password" autoComplete="new-password" minLength={8} required className={inputCls} />
      </div>
      <div>
        <label className={labelCls} htmlFor="sf_role">Role</label>
        <select id="sf_role" name="role" defaultValue="cashier" className={inputCls}>
          <option value="cashier">Cashier</option>
          <option value="kitchen">Kitchen staff</option>
          <option value="manager">Manager</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <div className="sm:col-span-2">
        <button disabled={pending} className={`${btnCls} mt-4`}>{pending ? "Registering…" : "Register staff"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}
