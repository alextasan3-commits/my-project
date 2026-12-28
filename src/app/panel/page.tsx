import { getDb } from "@/db";
import { requirePageSession } from "@/lib/auth";
import { listWorkOrders } from "@/lib/services";
import { WorkOrdersBoard } from "@/components/WorkOrdersBoard";

export const dynamic = "force-dynamic";

export default async function PanelPage() {
  const session = await requirePageSession();
  const db = await getDb();
  const items = await listWorkOrders(db, session.workshopId, {
    includeArchived: false,
  });

  return <WorkOrdersBoard initialItems={items} />;
}
