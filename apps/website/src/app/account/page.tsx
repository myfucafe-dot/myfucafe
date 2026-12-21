import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/supabase/server";
import { AREA_LABEL, ROLE_LABEL, areasFor } from "@/lib/roles";

export const metadata = { title: "My account · MYFU Café" };

export default async function AccountPage() {
  const ctx = await getCurrentProfile();
  if (!ctx) redirect("/login?next=/account");

  const { user, profile } = ctx;
  const role = profile?.role ?? "customer";
  const areas = profile?.active ? areasFor(role) : [];

  return (
    <div className="max-w-xl">
      <h1 className="font-serif text-3xl font-bold text-esp">My account</h1>
      <dl className="mt-4 divide-y divide-line rounded-2xl border border-line bg-card">
        <Row label="Name" value={profile?.full_name || "—"} />
        <Row label="Email" value={user.email ?? "—"} />
        <Row label="Role" value={ROLE_LABEL[role]} />
        {profile && !profile.active && <Row label="Status" value="Disabled. Please contact the owner." />}
      </dl>
      <Link href="/account/password" className="mt-4 inline-block text-sm font-semibold text-brown underline">
        Change my password
      </Link>
      {areas.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-3">
          {areas.map((a) => (
            <Link key={a} href={`/${a}`} className="rounded-xl bg-brown px-5 py-3 font-semibold text-white hover:bg-esp">
              {AREA_LABEL[a]}
            </Link>
          ))}
        </div>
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
