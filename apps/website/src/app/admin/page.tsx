import Link from "next/link";
import NotAllowed from "@/components/NotAllowed";
import { requireArea } from "@/lib/access";

export const metadata = { title: "Admin · MYFU Café" };

export default async function AdminPage() {
  const { allowed } = await requireArea("admin", "/admin");
  if (!allowed) return <NotAllowed who="admins and the owner" />;
  return (
    <div className="max-w-xl">
      <h1 className="font-serif text-3xl font-bold text-esp">Admin</h1>
      <p className="mt-1 text-sm text-mute">Access: admin, owner</p>
      <Link href="/admin/staff" className="mt-5 block rounded-2xl border border-line bg-card p-4 hover:border-brown">
        <p className="font-semibold">Staff and roles</p>
        <p className="text-sm text-mute">Change roles and enable or disable accounts.</p>
      </Link>
      <div className="mt-3 rounded-2xl border border-line bg-card p-4 text-sm text-mute">
        Not built yet: menu and price editor, store settings.
      </div>
    </div>
  );
}
