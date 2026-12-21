"use client";

import { useActionState } from "react";
import { changeActive, changeRole } from "./actions";
import { ROLE_LABEL, type Role } from "@/lib/roles";

export type StaffMember = { id: string; full_name: string; username: string | null; role: Role; active: boolean };

export default function StaffRow({ m, me, viewer, children }: { m: StaffMember; me: boolean; viewer: Role; children?: React.ReactNode }) {
  const [rs, roleAction, rp] = useActionState(changeRole, {});
  const [as, activeAction, ap] = useActionState(changeActive, {});
  // Admins cannot touch admin/owner accounts. The database enforces this too.
  const locked = me || (viewer === "admin" && (m.role === "admin" || m.role === "owner"));
  const options: Role[] =
    viewer === "owner"
      ? ["customer", "cashier", "kitchen", "manager", "admin", "owner"]
      : ["customer", "cashier", "kitchen", "manager"];

  return (
    <li className="rounded-2xl border border-line bg-card p-4">
      <p className="font-semibold">
        {m.full_name || "(no name)"} {me && <span className="text-xs text-mute">(you)</span>}
      </p>
      <p className="break-all text-xs text-mute">{m.id}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <form action={roleAction} className="flex items-center gap-2">
          <input type="hidden" name="user_id" value={m.id} />
          <select name="role" defaultValue={m.role} disabled={locked || rp} className="rounded-lg border border-line bg-white px-2 py-1.5 text-sm">
            {options.includes(m.role) ? null : <option value={m.role}>{ROLE_LABEL[m.role]}</option>}
            {options.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
          <button disabled={locked || rp} className="rounded-lg bg-brown px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40">
            Save role
          </button>
        </form>
        <form action={activeAction}>
          <input type="hidden" name="user_id" value={m.id} />
          <input type="hidden" name="active" value={String(!m.active)} />
          <button disabled={locked || ap} className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold disabled:opacity-40">
            {m.active ? "Disable account" : "Enable account"}
          </button>
        </form>
        {!m.active && <span className="text-xs font-semibold text-bad">Disabled</span>}
      </div>
      {(rs.error || as.error) && (
        <p role="alert" className="mt-2 text-sm text-bad">
          {rs.error || as.error}
        </p>
      )}
      {children}
    </li>
  );
}
