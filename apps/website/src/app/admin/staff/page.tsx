import NotAllowed from "@/components/NotAllowed";
import { requireArea } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";
import StaffRow, { type StaffMember } from "./StaffRow";

export const metadata = { title: "Staff and roles · MYFU Café" };

export default async function StaffPage() {
  const { ctx, role, allowed } = await requireArea("admin", "/admin/staff");
  if (!allowed || !role) return <NotAllowed who="admins and the owner" />;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, username, role, active")
    .order("created_at", { ascending: true });
  const members = (data ?? []) as StaffMember[];

  return (
    <div className="max-w-2xl">
      <h1 className="font-serif text-3xl font-bold text-esp">Staff and roles</h1>
      <p className="mt-1 text-sm text-mute">
        New sign-ups are always Customers. {role === "admin" ? "Admins can set Customer, Cashier, Kitchen and Manager. Only the owner can manage admins and owners." : "You can set any role."}
      </p>
      {error && <p role="alert" className="mt-3 text-sm text-bad">Could not load accounts.</p>}
      <ul className="mt-4 space-y-3">
        {members.map((m) => (
          <StaffRow key={m.id} m={m} me={m.id === ctx.user.id} viewer={role} />
        ))}
      </ul>
    </div>
  );
}
