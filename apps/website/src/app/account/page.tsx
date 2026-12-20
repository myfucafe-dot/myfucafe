import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/supabase/server";

export const metadata = { title: "My account · MYFU Café" };

export default async function AccountPage() {
  const ctx = await getCurrentProfile();
  if (!ctx) redirect("/login?next=/account");

  const { user, profile } = ctx;
  const role = profile?.role ?? "customer";
  const staff = profile?.active && (role === "owner" || role === "cashier");

  return (
    <div className="max-w-xl">
      <h1 className="font-serif text-3xl font-bold text-esp">My account</h1>
      <dl className="mt-4 divide-y divide-line rounded-2xl border border-line bg-card">
        <Row label="Name" value={profile?.full_name || "—"} />
        <Row label="Email" value={user.email ?? "—"} />
        <Row label="Role" value={role} />
        {profile && !profile.active && <Row label="Status" value="Disabled. Please contact the owner." />}
      </dl>
      {staff && (
        <Link
          href="/pos"
          className="mt-6 inline-block rounded-xl bg-brown px-5 py-3 font-semibold text-white hover:bg-esp"
        >
          Open the POS
        </Link>
      )}
      {role === "customer" && (
        <p className="mt-6 text-sm text-mute">Order history and tracking will appear here once online ordering is ready.</p>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3">
      <dt className="text-sm text-mute">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
