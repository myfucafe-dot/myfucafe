import Link from "next/link";
import NotAllowed from "@/components/NotAllowed";
import { requireArea } from "@/lib/access";

export const metadata = { title: "Owner settings · MYFU Café" };

const tiles = [
  { href: "/owner/products", title: "Products and prices", text: "Add products, change prices, photos, stock, turn items on or off." },
  { href: "/owner/staff", title: "Staff accounts", text: "Register staff, set roles, reset passwords, disable accounts." },
  { href: "/owner/store", title: "Store details", text: "Store name, address and receipt message." },
  { href: "/account/password", title: "My password", text: "Change your own password." },
];

export default async function OwnerPage() {
  const { allowed } = await requireArea("owner", "/owner");
  if (!allowed) return <NotAllowed who="the owner" />;
  return (
    <div className="max-w-2xl">
      <h1 className="font-serif text-3xl font-bold text-esp">Owner settings</h1>
      <p className="mt-1 text-sm text-mute">Everything that changes how the system works is managed here.</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {tiles.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="block h-full rounded-2xl border border-line bg-card p-4 hover:border-brown">
              <p className="font-semibold">{t.title}</p>
              <p className="mt-1 text-sm text-mute">{t.text}</p>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-mute">
        Not built yet: profit and cost reports, audit log viewer, backups and exports.
      </p>
    </div>
  );
}
