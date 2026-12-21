"use client";

import { useActionState } from "react";
import { changePassword } from "./actions";
import Status from "@/components/Status";
import { btnCls, inputCls, labelCls } from "@/components/ui";

export default function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, {});
  return (
    <form action={action} className="max-w-sm rounded-2xl border border-line bg-card p-6">
      <label className={labelCls} htmlFor="password">New password</label>
      <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className={inputCls} />
      <label className={labelCls} htmlFor="again">Type it again</label>
      <input id="again" name="again" type="password" autoComplete="new-password" minLength={8} required className={inputCls} />
      <button disabled={pending} className={`${btnCls} mt-5 w-full`}>{pending ? "Saving…" : "Change password"}</button>
      <Status state={state} />
    </form>
  );
}
