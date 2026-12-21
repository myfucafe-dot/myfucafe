import Link from "next/link";
import NotAllowed from "@/components/NotAllowed";
import { requireArea } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";
import StaffRow, { type StaffMember } from "@/app/admin/staff/StaffRow";
import CreateStaffForm from "./CreateStaffForm";
import ResetPassword from "./ResetPassword";

export const metadata = { title: "Staff accounts · MYFU Café" };

export default async function OwnerStaffPage() {
  const { ctx, role, allowed } = await requireArea("owner", "/owner/staff");
  if (!allowed || !role) return <NotAllowed who="the owner" />;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles").select("id, full_name, username, role, active").order("created_at", { ascending: true });
  const members = (data ?? []) as StaffMember[];

  return (
    <div className="max-w-2xl">
      <Link href="/owner" className="text-sm font-semibold text-brown underline">← Owner settings</Link>
      <h1 className="mt-2 font-serif text-3xl font-bold text-esp">Staff accounts</h1>
      <p className="mt-1 text-sm text-mute">Public sign-up only creates Customers. Staff are registered here by the owner.</p>

      <details className="mt-5 rounded-2xl border border-line bg-card p-4">
        <summary className="cursor-pointer font-semibold">+ Register a staff member</summary>
        <CreateStaffForm />
      </details>

      {error && <p role="alert" className="mt-3 text-sm text-bad">Could not load accounts.</p>}
      <ul className="mt-5 space-y-3">
        {members.map((m) => (
          <StaffRow key={m.id} m={m} me={m.id === ctx.user.id} viewer={role}>
            {m.id !== ctx.user.id && <ResetPassword userId={m.id} />}
          </StaffRow>
        ))}
      </ul>
    </div>
  );
}
