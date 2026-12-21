import NotAllowed from "@/components/NotAllowed";
import Placeholder from "@/components/Placeholder";
import { requireArea } from "@/lib/access";

export const metadata = { title: "Manager · MYFU Café" };

export default async function ManagerPage() {
  const { allowed } = await requireArea("manager", "/manager");
  if (!allowed) return <NotAllowed who="managers, admins and the owner" />;
  return (
    <Placeholder
      title="Manager"
      who="manager, admin, owner"
      items={["Daily sales and shift reports", "Void a sale (with reason)", "Stock count and adjustments", "Cash in / out", "Staff time records"]}
    />
  );
}
