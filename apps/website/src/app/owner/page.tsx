import NotAllowed from "@/components/NotAllowed";
import Placeholder from "@/components/Placeholder";
import { requireArea } from "@/lib/access";

export const metadata = { title: "Owner · MYFU Café" };

export default async function OwnerPage() {
  const { allowed } = await requireArea("owner", "/owner");
  if (!allowed) return <NotAllowed who="the owner" />;
  return (
    <Placeholder
      title="Owner"
      who="owner only"
      items={["Profit and cost reports (costs are visible to the owner only)", "Full audit log", "Grant or remove admin and owner roles", "Backups and exports"]}
    />
  );
}
