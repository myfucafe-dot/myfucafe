import NotAllowed from "@/components/NotAllowed";
import Placeholder from "@/components/Placeholder";
import { requireArea } from "@/lib/access";

export const metadata = { title: "Kitchen · MYFU Café" };

export default async function KitchenPage() {
  const { allowed } = await requireArea("kitchen", "/kitchen");
  if (!allowed) return <NotAllowed who="kitchen staff, managers, admins and the owner" />;
  return (
    <Placeholder
      title="Kitchen"
      who="kitchen staff, manager, admin, owner"
      items={["Live order queue (no prices or costs shown)", "Mark orders preparing / ready", "Time in / out"]}
    />
  );
}
