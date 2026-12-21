"use client";

import { useActionState } from "react";
import { resetPassword } from "./actions";
import Status from "@/components/Status";
import { btn2Cls } from "@/components/ui";

export default function ResetPassword({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(resetPassword, {});
  return (
    <div className="mt-3">
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="user_id" value={userId} />
        <input name="password" type="password" autoComplete="new-password" minLength={8} required placeholder="New password" aria-label="New password" className="rounded-lg border border-line bg-white px-2 py-1.5 text-sm" />
        <button disabled={pending} className={`${btn2Cls} !py-1.5 text-sm`}>Reset password</button>
      </form>
      <Status state={state} />
    </div>
  );
}
